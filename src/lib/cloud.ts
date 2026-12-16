import type { Board } from '../types'
import { normalizeBoard } from './storage'
import { supabase } from './supabase'

interface BoardRow {
  payload: unknown
}

export async function fetchCloudBoards(userId: string): Promise<Board[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('boards')
    .select('payload')
    .eq('user_id', userId)
  if (error) throw error
  const rows = (data ?? []) as BoardRow[]
  return rows
    .map((row) => normalizeBoard(row.payload))
    .filter((board): board is Board => Boolean(board))
    .sort((a, b) => b.updatedAt - a.updatedAt)
}

export async function pushCloudBoards(
  userId: string,
  changed: Board[],
  removed: string[],
): Promise<void> {
  if (!supabase) return

  if (changed.length > 0) {
    const rows = changed.map((board) => ({
      user_id: userId,
      id: board.id,
      name: board.name,
      payload: board,
      updated_at: new Date(board.updatedAt).toISOString(),
    }))
    const { error } = await supabase.from('boards').upsert(rows, { onConflict: 'user_id,id' })
    if (error) throw error
  }

  if (removed.length > 0) {
    const { error } = await supabase
      .from('boards')
      .delete()
      .eq('user_id', userId)
      .in('id', removed)
    if (error) throw error
  }
}
