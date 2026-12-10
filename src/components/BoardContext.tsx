import { createContext, useContext } from 'react'
import type { NodeData } from '../types'

export interface BoardContextValue {
  updateNodeData: (id: string, patch: Partial<NodeData>) => void
  editingNodeId: string | null
  setEditingNodeId: (id: string | null) => void
  connectFrom: string | null
  startConnect: (id: string) => void
  branchConnect: (source: string, target: string) => void
  openNodeMenu: (event: React.MouseEvent, id: string) => void
  openEdgeMenu: (event: React.MouseEvent, id: string) => void
}

export const BoardContext = createContext<BoardContextValue | null>(null)

export function useBoardContext(): BoardContextValue {
  const value = useContext(BoardContext)
  if (!value) {
    throw new Error('BoardContext is missing')
  }
  return value
}
