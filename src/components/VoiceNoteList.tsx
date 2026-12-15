import type { AudioNote } from '../types'
import { MicIcon, TrashIcon } from './Icons'
import { VoiceNotePlayer } from './VoiceNotePlayer'

function formatDate(value: number): string {
  try {
    return new Date(value).toLocaleString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return 'заметка'
  }
}

function formatDuration(value: number): string {
  const seconds = Math.max(1, Math.round(value))
  return `${seconds} с`
}

interface VoiceNoteListProps {
  notes: AudioNote[]
  onChange?: (notes: AudioNote[]) => void
  onAppend?: (noteId: string) => void
  recording?: boolean
  compact?: boolean
}

export function VoiceNoteList({
  notes,
  onChange,
  onAppend,
  recording = false,
  compact = false,
}: VoiceNoteListProps) {
  if (notes.length === 0) return null

  if (compact) {
    return (
      <div className="voice-list is-compact">
        {notes.map((note) => {
          const total = note.parts.reduce((sum, part) => sum + (part.duration || 0), 0)
          return (
            <div key={note.id} className="voice-row">
              <span className="voice-row-meta">
                {formatDate(note.createdAt)}
                <span className="dot-sep">·</span>
                {note.parts.length > 1 ? `${note.parts.length} части` : formatDuration(total)}
              </span>
              <VoiceNotePlayer note={note} compact />
            </div>
          )
        })}
      </div>
    )
  }

  return (
    <div className="voice-list">
      {notes.map((note) => {
        const total = note.parts.reduce((sum, part) => sum + (part.duration || 0), 0)
        return (
          <div key={note.id} className="voice-entry">
            <div className="voice-entry-head">
              <span className="voice-date">{formatDate(note.createdAt)}</span>
              <span className="voice-parts">
                {note.parts.length > 1 ? `${note.parts.length} части` : formatDuration(total)}
              </span>
            </div>
            <VoiceNotePlayer note={note} />
            {onChange ? (
              <div className="voice-entry-actions">
                {onAppend ? (
                  <button
                    type="button"
                    className="voice-action"
                    onClick={() => onAppend(note.id)}
                    disabled={recording}
                    title="Записать продолжение"
                  >
                    <MicIcon size={10} />
                    Дополнить
                  </button>
                ) : null}
                <button
                  type="button"
                  className="voice-action is-danger"
                  onClick={() => onChange(notes.filter((item) => item.id !== note.id))}
                  disabled={recording}
                  title="Удалить эту заметку"
                >
                  <TrashIcon size={10} />
                  Удалить
                </button>
              </div>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}
