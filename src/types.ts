import type { Edge, Node } from '@xyflow/react'

export type Tone = 'dark' | 'light' | 'outline'
export type Shape = 'rectangle' | 'square' | 'circle' | 'diamond' | 'triangle'
export type FontFamily = 'sans' | 'mono' | 'serif'

export interface NodeData extends Record<string, unknown> {
  title: string
  text: string
  shape?: Shape
  tone?: Tone
  fontSize?: number
  fontFamily?: FontFamily
  highlighted?: boolean
}

export interface EdgeData extends Record<string, unknown> {
  color?: string
  label?: string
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
  { value: 'sans', label: 'Sans' },
  { value: 'mono', label: 'Mono' },
  { value: 'serif', label: 'Serif' },
]

export const EDGE_COLORS = ['#f5f5f2', '#a3a3a3', '#686868', '#2e2e2e']
