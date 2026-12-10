import type { AppEdge, AppNode, Board, EdgeData, NodeData } from '../types'

const KEY = 'codecombine.boards.v1'

export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export function createBoard(name = 'Новый дашборд'): Board {
  const now = Date.now()
  return {
    id: uid(),
    name,
    createdAt: now,
    updatedAt: now,
    nodes: [],
    edges: [],
  }
}

export function loadBoards(): Board[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.map(normalizeBoard).filter(Boolean) as Board[]
  } catch {
    return []
  }
}

export function saveBoards(boards: Board[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(boards))
  } catch (error) {
    console.warn('Не удалось сохранить доски', error)
  }
}

export function normalizeBoard(input: unknown): Board | null {
  if (!input || typeof input !== 'object') return null
  const value = input as Partial<Board>
  if (typeof value.name !== 'string') return null

  const now = Date.now()
  const nodes: AppNode[] = Array.isArray(value.nodes)
    ? value.nodes
        .filter((node): node is AppNode => Boolean(node && typeof node === 'object' && typeof node.id === 'string'))
        .map((node) => {
          const data = (node.data ?? {}) as NodeData
          return {
            ...node,
            type: node.type === 'group' ? 'group' : 'block',
            selected: false,
            data: {
              title: typeof data.title === 'string' ? data.title : 'Без названия',
              text: typeof data.text === 'string' ? data.text : '',
              shape: data.shape ?? 'rectangle',
              tone: data.tone ?? 'dark',
              fontSize: data.fontSize ?? 14,
              fontFamily: data.fontFamily ?? 'sans',
              highlighted: Boolean(data.highlighted),
            },
          } as AppNode
        })
    : []

  const nodeIds = new Set(nodes.map((node) => node.id))
  const edges: AppEdge[] = Array.isArray(value.edges)
    ? value.edges
        .filter(
          (edge): edge is AppEdge =>
            Boolean(
              edge &&
                typeof edge === 'object' &&
                typeof edge.id === 'string' &&
                typeof edge.source === 'string' &&
                typeof edge.target === 'string' &&
                nodeIds.has(edge.source) &&
                nodeIds.has(edge.target),
            ),
        )
        .map((edge) => ({
          ...edge,
          data: (edge.data ?? {}) as EdgeData,
          selected: false,
        }))
    : []

  return {
    id: typeof value.id === 'string' ? value.id : uid(),
    name: value.name,
    createdAt: typeof value.createdAt === 'number' ? value.createdAt : now,
    updatedAt: typeof value.updatedAt === 'number' ? value.updatedAt : now,
    nodes,
    edges,
  }
}

export function duplicateBoard(board: Board): Board {
  const now = Date.now()
  const idMap = new Map<string, string>()
  const nodes = board.nodes.map((node) => {
    const nextId = uid()
    idMap.set(node.id, nextId)
    return {
      ...node,
      id: nextId,
      selected: false,
      data: { ...node.data, title: node.data.title },
    }
  })
  const nodesWithParents = nodes.map((node, index) => {
    const original = board.nodes[index]
    const parentId = original.parentId ? idMap.get(original.parentId) : undefined
    return parentId ? { ...node, parentId } : node
  })
  return {
    id: uid(),
    name: `${board.name} копия`,
    createdAt: now,
    updatedAt: now,
    nodes: nodesWithParents,
    edges: board.edges.map((edge) => ({
      ...edge,
      id: uid(),
      source: idMap.get(edge.source) ?? edge.source,
      target: idMap.get(edge.target) ?? edge.target,
      selected: false,
    })),
  }
}
