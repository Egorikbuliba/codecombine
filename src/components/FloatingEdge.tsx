import { useState } from 'react'
import {
  BaseEdge,
  EdgeLabelRenderer,
  Position,
  getBezierPath,
  useInternalNode,
  useReactFlow,
  type EdgeProps,
  type InternalNode,
} from '@xyflow/react'
import type { AppEdge, AppNode } from '../types'
import { useBoardContext } from './BoardContext'

const CURVATURE = 0.32

function sizeOfNode(node: InternalNode<AppNode>) {
  return {
    width: node.measured?.width ?? node.width ?? 240,
    height: node.measured?.height ?? node.height ?? 140,
  }
}

function sideFromCenter(dx: number, dy: number): Position {
  if (Math.abs(dx) >= Math.abs(dy)) return dx < 0 ? Position.Left : Position.Right
  return dy < 0 ? Position.Top : Position.Bottom
}

function controlPoint(
  position: Position,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  curvature: number,
) {
  const offset = (delta: number) =>
    delta >= 0 ? 0.5 * delta : 25 * curvature * Math.sqrt(-delta)

  if (position === Position.Left) return { x: x1 - offset(x1 - x2), y: y1 }
  if (position === Position.Right) return { x: x1 + offset(x2 - x1), y: y1 }
  if (position === Position.Top) return { x: x1, y: y1 - offset(y1 - y2) }
  return { x: x1, y: y1 + offset(y2 - y1) }
}

function pointOnCurve(
  from: { x: number; y: number },
  to: { x: number; y: number },
  fromSide: Position,
  toSide: Position,
  curvature: number,
  t: number,
) {
  const sourceControl = controlPoint(fromSide, from.x, from.y, to.x, to.y, curvature)
  const targetControl = controlPoint(toSide, to.x, to.y, from.x, from.y, curvature)
  const mt = 1 - t
  const a = mt * mt * mt
  const b = 3 * mt * mt * t
  const c = 3 * mt * t * t
  const d = t * t * t

  return {
    x: a * from.x + b * sourceControl.x + c * targetControl.x + d * to.x,
    y: a * from.y + b * sourceControl.y + c * targetControl.y + d * to.y,
  }
}

function triangleExit(
  halfWidth: number,
  halfHeight: number,
  width: number,
  height: number,
  dx: number,
  dy: number,
): number {
  const center = { x: halfWidth, y: halfHeight }
  const corners = [
    { x: width / 2, y: 0 },
    { x: width, y: height },
    { x: 0, y: height },
  ]
  let best = Number.POSITIVE_INFINITY

  for (let index = 0; index < corners.length; index += 1) {
    const point = corners[index]
    const next = corners[(index + 1) % corners.length]
    const edgeX = next.x - point.x
    const edgeY = next.y - point.y
    const det = dx * edgeY - dy * edgeX
    if (Math.abs(det) < 1e-6) continue

    const offsetX = point.x - center.x
    const offsetY = point.y - center.y
    const t = (offsetX * edgeY - offsetY * edgeX) / det
    const u = (dx * offsetY - dy * offsetX) / det
    if (t > 1e-6 && u >= -1e-6 && u <= 1 + 1e-6) {
      best = Math.min(best, t)
    }
  }

  return Number.isFinite(best) ? best : 1
}

function borderPoint(node: InternalNode<AppNode>, other: InternalNode<AppNode>) {
  const position = node.internals.positionAbsolute
  const size = sizeOfNode(node)
  const otherPosition = other.internals.positionAbsolute
  const otherSize = sizeOfNode(other)

  const halfWidth = size.width / 2
  const halfHeight = size.height / 2
  const centerX = position.x + halfWidth
  const centerY = position.y + halfHeight
  const targetX = otherPosition.x + otherSize.width / 2
  const targetY = otherPosition.y + otherSize.height / 2
  const dx = targetX - centerX
  const dy = targetY - centerY

  if (dx === 0 && dy === 0) {
    return { x: centerX, y: centerY, side: Position.Right }
  }

  const shape = node.data?.shape ?? 'rectangle'
  let scale = Math.min(
    dx === 0 ? Number.POSITIVE_INFINITY : halfWidth / Math.abs(dx),
    dy === 0 ? Number.POSITIVE_INFINITY : halfHeight / Math.abs(dy),
  )

  if (shape === 'circle') {
    scale =
      1 /
      Math.sqrt(
        (halfWidth === 0 ? 0 : dx / halfWidth) ** 2 +
          (halfHeight === 0 ? 0 : dy / halfHeight) ** 2,
      )
  } else if (shape === 'diamond') {
    const spread =
      (halfWidth === 0 ? Number.POSITIVE_INFINITY : Math.abs(dx) / halfWidth) +
      (halfHeight === 0 ? Number.POSITIVE_INFINITY : Math.abs(dy) / halfHeight)
    scale = Number.isFinite(spread) ? 1 / spread : 0
  } else if (shape === 'triangle') {
    scale = triangleExit(halfWidth, halfHeight, size.width, size.height, dx, dy)
  }

  if (!Number.isFinite(scale) || scale <= 0) scale = 0
  const x = centerX + dx * scale
  const y = centerY + dy * scale

  return { x, y, side: sideFromCenter(x - centerX, y - centerY) }
}

export function FloatingEdge({
  id,
  source,
  target,
  style,
  markerEnd,
  label,
  selected,
}: EdgeProps<AppEdge>) {
  const [hovered, setHovered] = useState(false)
  const [branchAt, setBranchAt] = useState<{ x: number; y: number } | null>(null)
  const { startConnect, branchConnect } = useBoardContext()
  const { screenToFlowPosition } = useReactFlow()
  const sourceNode = useInternalNode<AppNode>(source)
  const targetNode = useInternalNode<AppNode>(target)

  if (!sourceNode || !targetNode) return null

  const from = borderPoint(sourceNode, targetNode)
  const to = borderPoint(targetNode, sourceNode)

  const [path, labelX, labelY] = getBezierPath({
    sourceX: from.x,
    sourceY: from.y,
    targetX: to.x,
    targetY: to.y,
    sourcePosition: from.side,
    targetPosition: to.side,
    curvature: CURVATURE,
  })

  const grip = pointOnCurve(from, to, from.side, to.side, CURVATURE, 0.32)
  const gripX = grip.x
  const gripY = grip.y
  const showGrip = hovered || selected || branchAt !== null

  const beginBranch = (event: React.PointerEvent<HTMLButtonElement>) => {
    event.preventDefault()
    event.stopPropagation()
    startConnect(source)

    const startX = event.clientX
    const startY = event.clientY
    let moved = false

    const onMove = (moveEvent: PointerEvent) => {
      if (Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY) > 4) {
        moved = true
        setBranchAt(screenToFlowPosition({ x: moveEvent.clientX, y: moveEvent.clientY }))
      }
    }

    const finish = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', cancel)
      setBranchAt(null)
    }

    const cancel = () => finish()

    const onUp = (upEvent: PointerEvent) => {
      finish()
      if (!moved) return
      const element = document.elementFromPoint(upEvent.clientX, upEvent.clientY)
      const nodeElement = element instanceof Element ? element.closest('.react-flow__node') : null
      const targetId = nodeElement?.getAttribute('data-id')
      if (targetId && targetId !== source) branchConnect(source, targetId)
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', cancel)
  }

  return (
    <>
      <g
        className="floating-edge"
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
      >
        <BaseEdge
          id={id}
          path={path}
          style={style}
          markerEnd={markerEnd}
          interactionWidth={24}
        />
        {branchAt ? (
          <line
            className="edge-branch-line"
            x1={gripX}
            y1={gripY}
            x2={branchAt.x}
            y2={branchAt.y}
          />
        ) : null}
      </g>

      {label ? (
        <EdgeLabelRenderer>
          <div
            className="edge-label"
            style={{
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            }}
          >
            {label}
          </div>
        </EdgeLabelRenderer>
      ) : null}

      <EdgeLabelRenderer>
        <button
          type="button"
          className={`edge-branch ${showGrip ? 'is-visible' : ''}`}
          style={{ transform: `translate(-50%, -50%) translate(${gripX}px, ${gripY}px)` }}
          aria-label="Ответвить связь от блока"
          aria-hidden={!showGrip}
          tabIndex={showGrip ? 0 : -1}
          title="Потянуть новую связь от блока"
          onPointerEnter={() => setHovered(true)}
          onPointerLeave={() => setHovered(false)}
          onPointerDown={beginBranch}
        />
      </EdgeLabelRenderer>
    </>
  )
}
