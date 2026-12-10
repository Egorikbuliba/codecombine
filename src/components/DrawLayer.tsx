import { useRef, useState } from 'react'
import { useReactFlow, useViewport } from '@xyflow/react'
import type { BrushKind, Stroke, StrokePoint } from '../types'

export interface BrushSettings {
  kind: BrushKind
  color: string
  width: number
  opacity: number
  blur: number
}

interface DrawLayerProps {
  active: boolean
  strokes: Stroke[]
  brush: BrushSettings
  onCommit: (stroke: Stroke) => void
  onDrawStart?: () => void
}

function makeId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `stroke-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function pathFrom(points: StrokePoint[], x: number, y: number, zoom: number): string {
  if (points.length === 0) return ''
  const screen = (point: StrokePoint) => ({
    x: point.x * zoom + x,
    y: point.y * zoom + y,
  })
  const first = screen(points[0])
  if (points.length === 1) {
    return `M ${first.x.toFixed(2)} ${first.y.toFixed(2)} L ${(first.x + 0.01).toFixed(2)} ${(first.y + 0.01).toFixed(2)}`
  }

  let path = `M ${first.x.toFixed(2)} ${first.y.toFixed(2)}`
  for (let index = 1; index < points.length - 1; index += 1) {
    const point = screen(points[index])
    const next = screen(points[index + 1])
    path += ` Q ${point.x.toFixed(2)} ${point.y.toFixed(2)} ${((point.x + next.x) / 2).toFixed(2)} ${((point.y + next.y) / 2).toFixed(2)}`
  }
  const last = screen(points[points.length - 1])
  path += ` L ${last.x.toFixed(2)} ${last.y.toFixed(2)}`
  return path
}

function widthFactor(brush: BrushKind): number {
  if (brush === 'pencil') return 0.65
  if (brush === 'marker') return 1.7
  if (brush === 'brush') return 2.3
  return 1
}

function opacityFactor(brush: BrushKind): number {
  if (brush === 'pencil') return 0.68
  if (brush === 'marker') return 0.62
  if (brush === 'brush') return 0.82
  return 1
}

export function DrawLayer({ active, strokes, brush, onCommit, onDrawStart }: DrawLayerProps) {
  const { x, y, zoom } = useViewport()
  const { screenToFlowPosition } = useReactFlow()
  const [draft, setDraft] = useState<StrokePoint[] | null>(null)
  const draftRef = useRef<StrokePoint[]>([])
  const drawingRef = useRef(false)

  const pointFromEvent = (event: React.PointerEvent<SVGSVGElement>): StrokePoint =>
    screenToFlowPosition({ x: event.clientX, y: event.clientY })

  const begin = (event: React.PointerEvent<SVGSVGElement>) => {
    if (!active || event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // synthetic pointer events may not register an active pointer
    }
    drawingRef.current = true
    const point = pointFromEvent(event)
    draftRef.current = [point]
    setDraft([point])
    onDrawStart?.()
  }

  const move = (event: React.PointerEvent<SVGSVGElement>) => {
    if (!drawingRef.current) return
    event.preventDefault()
    const point = pointFromEvent(event)
    const previous = draftRef.current[draftRef.current.length - 1]
    if (previous && Math.hypot(point.x - previous.x, point.y - previous.y) < 1.2) return
    draftRef.current = [...draftRef.current, point].slice(-1600)
    setDraft(draftRef.current)
  }

  const finish = (event: React.PointerEvent<SVGSVGElement>) => {
    if (!drawingRef.current) return
    drawingRef.current = false
    try {
      event.currentTarget.releasePointerCapture(event.pointerId)
    } catch {
      // pointer capture may already be released
    }
    const points = draftRef.current
    draftRef.current = []
    setDraft(null)
    if (points.length < 1) return
    onCommit({
      id: makeId(),
      points,
      color: brush.color,
      width: brush.width,
      opacity: brush.opacity,
      blur: brush.blur,
      brush: brush.kind,
    })
  }

  const cancel = () => {
    drawingRef.current = false
    draftRef.current = []
    setDraft(null)
  }

  const renderStroke = (stroke: Stroke, index: number) => {
    const path = pathFrom(stroke.points, x, y, zoom)
    if (!path) return null
    const width = Math.max(0.5, stroke.width * widthFactor(stroke.brush) * zoom)
    return (
      <path
        key={stroke.id || index}
        d={path}
        fill="none"
        stroke={stroke.color}
        strokeWidth={width}
        strokeLinecap={stroke.brush === 'marker' ? 'square' : 'round'}
        strokeLinejoin="round"
        opacity={stroke.opacity * opacityFactor(stroke.brush)}
        style={
          stroke.blur > 0
            ? { filter: `blur(${(stroke.blur * Math.max(zoom, 0.35)).toFixed(2)}px)` }
            : undefined
        }
      />
    )
  }

  return (
    <svg
      className={`draw-layer ${active ? 'is-active' : ''}`}
      onPointerDown={begin}
      onPointerMove={move}
      onPointerUp={finish}
      onPointerCancel={cancel}
      onPointerLeave={(event) => {
        if (drawingRef.current && event.buttons === 0) finish(event)
      }}
      onContextMenu={(event) => {
        if (active) event.preventDefault()
      }}
    >
      {strokes.map(renderStroke)}
      {draft
        ? renderStroke(
            {
              id: 'draft',
              points: draft,
              color: brush.color,
              width: brush.width,
              opacity: brush.opacity,
              blur: brush.blur,
              brush: brush.kind,
            },
            -1,
          )
        : null}
    </svg>
  )
}
