import type {
  AppEdge,
  AppNode,
  AudioNote,
  AudioPart,
  Board,
  CanvasAppearance,
  CanvasTheme,
  EdgeData,
  FontFamily,
  NodeData,
  Stroke,
} from '../types'
import { readSnapshot, writeSnapshot } from './localDb'

const KEY = 'codecombine.boards.v1'

const FONT_VALUES: FontFamily[] = ['sans', 'grotesk', 'mono', 'serif', 'pixel', 'display']
const COLOR_PATTERN = /^(#[0-9a-f]{3,8}|rgba?\([^)]*\)|transparent)$/i

function colorOrUndefined(value: unknown): string | undefined {
  return typeof value === 'string' && COLOR_PATTERN.test(value.trim()) ? value.trim() : undefined
}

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

export function loadBoards(key: string = KEY): Board[] {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.map(normalizeBoard).filter(Boolean) as Board[]
  } catch {
    return []
  }
}

export function saveBoards(boards: Board[], key: string = KEY): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(boards))
    return true
  } catch (error) {
    console.warn('Не удалось сохранить доски в localStorage', error)
    return false
  }
}

export async function loadBoardsFromDb(key: string = KEY): Promise<Board[]> {
  const raw = await readSnapshot<unknown>(key)
  if (!Array.isArray(raw)) return []
  return raw.map(normalizeBoard).filter(Boolean) as Board[]
}

export async function saveBoardsToDb(boards: Board[], key: string = KEY): Promise<boolean> {
  return writeSnapshot(key, boards)
}

export function cacheKeyFor(userId: string): string {
  return `${KEY}.${userId}`
}

const CANVAS_THEMES: CanvasTheme[] = ['graphite', 'dark-grid', 'light-grid', 'paper']

function normalizeAppearance(input: unknown): CanvasAppearance | undefined {
  if (!input || typeof input !== 'object') return undefined
  const value = input as Partial<CanvasAppearance>
  const theme = CANVAS_THEMES.includes(value.theme as CanvasTheme)
    ? (value.theme as CanvasTheme)
    : 'graphite'
  const customBackground =
    typeof value.customBackground === 'string' && value.customBackground.startsWith('data:image/')
      ? value.customBackground
      : undefined
  return { theme, customBackground }
}

function normalizeAudioPart(input: unknown): AudioPart | null {
  if (!input || typeof input !== 'object') return null
  const value = input as Partial<AudioPart>
  if (typeof value.data !== 'string' || !value.data.startsWith('data:audio/')) return null
  return {
    data: value.data,
    mime: typeof value.mime === 'string' ? value.mime : 'audio/webm',
    duration: typeof value.duration === 'number' ? value.duration : 0,
  }
}

function normalizeAudioNotes(data: Record<string, unknown>): AudioNote[] {
  const notes: AudioNote[] = []
  if (Array.isArray(data.audioNotes)) {
    for (const item of data.audioNotes) {
      if (!item || typeof item !== 'object') continue
      const value = item as Partial<AudioNote>
      const parts = Array.isArray(value.parts)
        ? value.parts.map(normalizeAudioPart).filter((part): part is AudioPart => Boolean(part))
        : []
      if (parts.length === 0) continue
      notes.push({
        id: typeof value.id === 'string' ? value.id : uid(),
        createdAt: typeof value.createdAt === 'number' ? value.createdAt : Date.now(),
        parts,
      })
    }
  }
  const legacy = normalizeAudioPart(data.audio)
  if (legacy && notes.length === 0) {
    notes.push({ id: uid(), createdAt: Date.now(), parts: [legacy] })
  }
  return notes
}

function normalizeStrokes(input: unknown): Stroke[] {  if (!Array.isArray(input)) return []
  return input
    .filter((stroke): stroke is Stroke => Boolean(stroke && typeof stroke === 'object'))
    .map((stroke) => ({
      id: typeof stroke.id === 'string' ? stroke.id : uid(),
      points: Array.isArray(stroke.points)
        ? stroke.points
            .filter(
              (point): point is { x: number; y: number } =>
                Boolean(point && typeof point.x === 'number' && typeof point.y === 'number'),
            )
            .map((point) => ({ x: point.x, y: point.y }))
        : [],
      color: typeof stroke.color === 'string' ? stroke.color : '#f5f5f2',
      width: typeof stroke.width === 'number' ? stroke.width : 3,
      opacity: typeof stroke.opacity === 'number' ? stroke.opacity : 1,
      blur: typeof stroke.blur === 'number' ? stroke.blur : 0,
      brush: (stroke.brush === 'pencil' || stroke.brush === 'marker' || stroke.brush === 'brush'
        ? stroke.brush
        : 'pen') as Stroke['brush'],
    }))
    .filter((stroke) => stroke.points.length > 0)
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
              fontFamily: FONT_VALUES.includes(data.fontFamily as FontFamily)
                ? (data.fontFamily as FontFamily)
                : 'sans',
              highlighted: Boolean(data.highlighted),
              bold: Boolean(data.bold),
              background: colorOrUndefined(data.background),
              borderColor: colorOrUndefined(data.borderColor),
              radius:
                typeof data.radius === 'number'
                  ? Math.min(999, Math.max(0, Math.round(data.radius)))
                  : undefined,
              hideTitle: Boolean(data.hideTitle),
              excludeFromExport: Boolean(data.excludeFromExport),
              kind: data.kind === 'heading' ? 'heading' : 'block',
              audioNotes: normalizeAudioNotes(data as Record<string, unknown>),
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
    appearance: normalizeAppearance(value.appearance),
    strokes: normalizeStrokes(value.strokes),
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
      data: {
        ...node.data,
        title: node.data.title,
        audioNotes: node.data.audioNotes?.map((note) => ({
          ...note,
          parts: note.parts.map((part) => ({ ...part })),
        })),
      },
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
    appearance: board.appearance
      ? {
          ...board.appearance,
          customBackground: board.appearance.customBackground,
        }
      : undefined,
    strokes: board.strokes?.map((stroke) => ({
      ...stroke,
      id: uid(),
      points: stroke.points.map((point) => ({ ...point })),
    })),
  }
}
