import type { AppNode } from '../types'

export function sizeOf(value: unknown, fallback: number): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string') {
    const parsed = Number.parseFloat(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return fallback
}

export function nodeWidth(node: AppNode): number {
  return node.measured?.width ?? node.width ?? sizeOf(node.style?.width, 240)
}

export function nodeHeight(node: AppNode): number {
  return node.measured?.height ?? node.height ?? sizeOf(node.style?.height, 140)
}

export function absolutePosition(node: AppNode, nodes: AppNode[]): { x: number; y: number } {
  if (!node.parentId) return { ...node.position }
  const parent = nodes.find((item) => item.id === node.parentId)
  if (!parent) return { ...node.position }
  const parentPosition = absolutePosition(parent, nodes)
  return {
    x: parentPosition.x + node.position.x,
    y: parentPosition.y + node.position.y,
  }
}

export function boundsOf(nodes: AppNode[]): { x: number; y: number; width: number; height: number } {
  const blocks = nodes.filter((node) => node.type !== 'group')
  if (blocks.length === 0) {
    return { x: 0, y: 0, width: 0, height: 0 }
  }
  const rects = blocks.map((node) => {
    const position = absolutePosition(node, nodes)
    return {
      x: position.x,
      y: position.y,
      width: nodeWidth(node),
      height: nodeHeight(node),
    }
  })
  const minX = Math.min(...rects.map((rect) => rect.x))
  const minY = Math.min(...rects.map((rect) => rect.y))
  const maxX = Math.max(...rects.map((rect) => rect.x + rect.width))
  const maxY = Math.max(...rects.map((rect) => rect.y + rect.height))
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY }
}

function overlaps(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
  gap: number,
): boolean {
  return (
    a.x < b.x + b.width + gap &&
    a.x + a.width + gap > b.x &&
    a.y < b.y + b.height + gap &&
    a.y + a.height + gap > b.y
  )
}

export function resolveCollisions(
  nodes: AppNode[],
  gap = 18,
  override?: { id: string; width: number; height: number },
  anchorId?: string,
): AppNode[] {
  const next = nodes.map((node) => ({ ...node, position: { ...node.position } }))
  const anchor = anchorId ?? override?.id
  const measure = (node: AppNode) =>
    override && node.id === override.id
      ? { width: override.width, height: override.height }
      : { width: nodeWidth(node), height: nodeHeight(node) }

  const groups = next.filter((node) => node.type === 'group')
  const blocks = next.filter((node) => node.type !== 'group')
  const spaceOf = (node: AppNode) => node.parentId ?? 'root'

  // A group frame is solid for free blocks: they slide out of it instead of
  // landing on top of the blocks inside.
  const obstacles = groups.map((group) => ({
    groupId: group.id,
    x: group.position.x,
    y: group.position.y,
    width: nodeWidth(group),
    height: nodeHeight(group),
  }))

  const spaces = ['root', ...groups.map((group) => group.id)]
  for (const space of spaces) {
    const members = blocks
      .filter((node) => spaceOf(node) === space)
      .sort((a, b) => {
        if (a.id === anchor) return -1
        if (b.id === anchor) return 1
        return a.position.y - b.position.y || a.position.x - b.position.x
      })
    const placed: Array<{ x: number; y: number; width: number; height: number }> = []
    const localObstacles = space === 'root' ? obstacles : []

    for (const node of members) {
      const size = measure(node)
      const rect = {
        x: node.position.x,
        y: node.position.y,
        width: size.width,
        height: size.height,
      }

      // Place one block at a time against everything already placed. Moving a
      // block to the nearer vertical side cannot bounce it back and forth the
      // way pairwise shifts do when a third block is in the way.
      for (let guard = 0; guard < 60; guard += 1) {
        let hit: { x: number; y: number; width: number; height: number } | null = null
        for (const other of placed) {
          if (overlaps(rect, other, gap)) {
            hit = other
            break
          }
        }
        if (!hit) {
          for (const obstacle of localObstacles) {
            if (obstacle.groupId === node.parentId) continue
            if (overlaps(rect, obstacle, gap)) {
              hit = obstacle
              break
            }
          }
        }
        if (!hit) break

        const overlapX =
          Math.min(rect.x + rect.width, hit.x + hit.width) - Math.max(rect.x, hit.x)
        const overlapY =
          Math.min(rect.y + rect.height, hit.y + hit.height) - Math.max(rect.y, hit.y)
        if (overlapX < overlapY) {
          const toLeft = rect.x + rect.width / 2 < hit.x + hit.width / 2
          rect.x = toLeft ? hit.x - gap - rect.width : hit.x + hit.width + gap
        } else {
          // Vertical pushes only go down. That keeps a block that is squeezed
          // between two others from bouncing up and down between them.
          rect.y = hit.y + hit.height + gap
        }
      }

      placed.push(rect)
      node.position.x = rect.x
      node.position.y = rect.y
    }
  }

  return next
}

export function adoptIntoGroup(nodes: AppNode[], nodeId: string): AppNode[] {
  const node = nodes.find((item) => item.id === nodeId)
  if (!node || node.type === 'group' || node.parentId) return nodes

  const absolute = absolutePosition(node, nodes)
  const width = nodeWidth(node)
  const height = nodeHeight(node)
  const centerX = absolute.x + width / 2
  const centerY = absolute.y + height / 2
  const group = nodes.find(
    (item) =>
      item.type === 'group' &&
      centerX > item.position.x &&
      centerX < item.position.x + nodeWidth(item) &&
      centerY > item.position.y &&
      centerY < item.position.y + nodeHeight(item),
  )
  if (!group) return nodes

  return nodes.map((item) =>
    item.id === nodeId
      ? {
          ...item,
          parentId: group.id,
          extent: 'parent' as const,
          position: { x: absolute.x - group.position.x, y: absolute.y - group.position.y },
          zIndex: 1,
        }
      : item,
  )
}

export function fitGroups(nodes: AppNode[], padding = 30, top = 48): AppNode[] {
  const next = nodes.map((node) => ({ ...node, position: { ...node.position } }))
  for (const group of next.filter((node) => node.type === 'group')) {
    const children = next.filter((node) => node.parentId === group.id)
    if (children.length === 0) continue

    let minX = Number.POSITIVE_INFINITY
    let minY = Number.POSITIVE_INFINITY
    let maxX = Number.NEGATIVE_INFINITY
    let maxY = Number.NEGATIVE_INFINITY
    for (const child of children) {
      minX = Math.min(minX, child.position.x)
      minY = Math.min(minY, child.position.y)
      maxX = Math.max(maxX, child.position.x + nodeWidth(child))
      maxY = Math.max(maxY, child.position.y + nodeHeight(child))
    }

    const shiftX = Math.min(0, minX - padding)
    const shiftY = Math.min(0, minY - top)
    if (shiftX !== 0 || shiftY !== 0) {
      group.position.x += shiftX
      group.position.y += shiftY
      for (const child of children) {
        child.position.x -= shiftX
        child.position.y -= shiftY
      }
      maxX -= shiftX
      maxY -= shiftY
    }

    const width = Math.max(nodeWidth(group), maxX + padding)
    const height = Math.max(nodeHeight(group), maxY + padding)
    group.width = width
    group.height = height
    group.style = { ...group.style, width, height }
  }
  return next
}

export function findFreeSpot(
  nodes: AppNode[],
  desired: { x: number; y: number },
  size: { width: number; height: number },
  parentId?: string,
  gap = 18,
): { x: number; y: number } {
  const siblings = nodes.filter(
    (node) => node.type !== 'group' && (node.parentId ?? null) === (parentId ?? null),
  )
  let position = { ...desired }
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const candidate = {
      x: position.x,
      y: position.y,
      width: size.width,
      height: size.height,
    }
    const clash = siblings.some((node) =>
      overlaps(
        candidate,
        {
          x: node.position.x,
          y: node.position.y,
          width: nodeWidth(node),
          height: nodeHeight(node),
        },
        gap,
      ),
    )
    if (!clash) return position
    position = { x: position.x + 28, y: position.y + 28 }
  }
  return position
}

export function orderedBlocks(nodes: AppNode[]): AppNode[] {
  return nodes
    .filter((node) => node.type !== 'group')
    .slice()
    .sort((a, b) => {
      const positionA = absolutePosition(a, nodes)
      const positionB = absolutePosition(b, nodes)
      if (Math.abs(positionA.y - positionB.y) > 40) return positionA.y - positionB.y
      return positionA.x - positionB.x
    })
}

export function shortText(text: string, limit = 90): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= limit) return clean
  return `${clean.slice(0, limit - 1)}…`
}
