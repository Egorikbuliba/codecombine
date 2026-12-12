import { createContext, useContext } from 'react'
import type { NodeData } from '../types'

export type TextField = 'title' | 'text'

export interface BoardContextValue {
  updateNodeData: (id: string, patch: Partial<NodeData>) => void
  editingNodeId: string | null
  setEditingNodeId: (id: string | null) => void
  connectFrom: string | null
  startConnect: (id: string) => void
  branchConnect: (source: string, target: string) => void
  openNodeMenu: (event: React.MouseEvent, id: string) => void
  openEdgeMenu: (event: React.MouseEvent, id: string) => void
  openTextMenu: (
    event: React.MouseEvent,
    id: string,
    field: TextField,
    start: number,
    end: number,
    text: string,
  ) => void
}

export const BoardContext = createContext<BoardContextValue | null>(null)

export function useBoardContext(): BoardContextValue {
  const value = useContext(BoardContext)
  if (!value) {
    throw new Error('BoardContext is missing')
  }
  return value
}
