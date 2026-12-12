import type { Edge, Node } from '@xyflow/react'

export type Tone = 'dark' | 'light' | 'outline'
export type Shape = 'rectangle' | 'square' | 'circle' | 'diamond' | 'triangle'
export type FontFamily = 'sans' | 'grotesk' | 'mono' | 'serif' | 'pixel' | 'display'
export type BlockKind = 'block' | 'heading'
export type CanvasTheme = 'graphite' | 'dark-grid' | 'light-grid' | 'paper'
export type BrushKind = 'pencil' | 'pen' | 'marker' | 'brush'

export interface AudioPart {
  data: string
  mime: string
  duration: number
}

export interface AudioNote {
  id: string
  createdAt: number
  parts: AudioPart[]
}

export interface NodeData extends Record<string, unknown> {
  title: string
  text: string
  shape?: Shape
  tone?: Tone
  fontSize?: number
  fontFamily?: FontFamily
  highlighted?: boolean
  bold?: boolean
  background?: string
  borderColor?: string
  radius?: number
  hideTitle?: boolean
  excludeFromExport?: boolean
  audioNotes?: AudioNote[]
  kind?: BlockKind
}

export interface EdgeData extends Record<string, unknown> {
  color?: string
  label?: string
}

export interface CanvasAppearance {
  theme: CanvasTheme
  customBackground?: string
}

export interface StrokePoint {
  x: number
  y: number
}

export interface Stroke {
  id: string
  points: StrokePoint[]
  color: string
  width: number
  opacity: number
  blur: number
  brush: BrushKind
}

export type AppNode = Node<NodeData, 'block' | 'group'>
export type AppEdge = Edge<EdgeData>

export interface Board {
  id: string
  name: string
  createdAt: number
  updatedAt: number
  nodes: AppNode[]
  edges: AppEdge[]
  appearance?: CanvasAppearance
  strokes?: Stroke[]
}

export interface Snapshot {
  nodes: AppNode[]
  edges: AppEdge[]
}

export const SHAPES: { value: Shape; label: string }[] = [
  { value: 'rectangle', label: 'Прямоугольник' },
  { value: 'square', label: 'Квадрат' },
  { value: 'circle', label: 'Круг' },
  { value: 'diamond', label: 'Ромб' },
  { value: 'triangle', label: 'Треугольник' },
]

export const TONES: { value: Tone; label: string }[] = [
  { value: 'dark', label: 'Тёмный' },
  { value: 'light', label: 'Светлый' },
  { value: 'outline', label: 'Контур' },
]

export const FONTS: { value: FontFamily; label: string }[] = [
  { value: 'sans', label: 'Inter' },
  { value: 'grotesk', label: 'Space Grotesk' },
  { value: 'mono', label: 'JetBrains Mono' },
  { value: 'serif', label: 'Serif' },
  { value: 'pixel', label: 'Handjet' },
  { value: 'display', label: 'Unbounded' },
]

export const FONT_STACKS: Record<FontFamily, string> = {
  sans: '"Inter", system-ui, sans-serif',
  grotesk: '"Space Grotesk", "Inter", sans-serif',
  mono: '"JetBrains Mono", Consolas, monospace',
  serif: 'Georgia, "Times New Roman", serif',
  pixel: '"Handjet", "Silkscreen", "JetBrains Mono", monospace',
  display: '"Unbounded", "Space Grotesk", sans-serif',
}

export const SHAPE_SIZES: Record<Shape, { width: number; height: number }> = {
  rectangle: { width: 240, height: 140 },
  square: { width: 180, height: 180 },
  circle: { width: 200, height: 200 },
  diamond: { width: 200, height: 200 },
  triangle: { width: 220, height: 190 },
}

export const EDGE_COLORS = ['#f5f5f2', '#a3a3a3', '#686868', '#2e2e2e']

export const CANVAS_THEMES: { value: CanvasTheme; label: string; note: string }[] = [
  { value: 'graphite', label: 'Графит', note: 'спокойная сетка' },
  { value: 'dark-grid', label: 'Тёмная', note: 'контрастная сетка' },
  { value: 'light-grid', label: 'Светлая', note: 'бумажная клетка' },
  { value: 'paper', label: 'Белая', note: 'чистый лист' },
]

export const BRUSHES: { value: BrushKind; label: string; note: string }[] = [
  { value: 'pencil', label: 'Карандаш', note: 'тонко и сухо' },
  { value: 'pen', label: 'Ручка', note: 'ровная линия' },
  { value: 'marker', label: 'Маркер', note: 'плотный след' },
  { value: 'brush', label: 'Кисть', note: 'мягкий мазок' },
]

export const STROKE_COLORS = ['#f5f5f2', '#ff5c5c', '#ffd166', '#7bd88f', '#6fb7ff', '#c792ff', '#111114']

export const BLOCK_COLORS = ['#0f0f13', '#1b1b22', '#f2f2ef', '#101a2b', '#1b2618', '#2a1719', '#251a2e', '#2a2415']

export const DEFAULT_APPEARANCE: CanvasAppearance = { theme: 'graphite' }
