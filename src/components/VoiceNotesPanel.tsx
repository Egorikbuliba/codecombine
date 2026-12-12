import { useState } from 'react'
import type { AudioNote } from '../types'
import { uid } from '../lib/storage'
import { useVoiceRecorder } from '../lib/useVoiceRecorder'
import { MicIcon, StopIcon } from './Icons'
import { VoiceNoteList } from './VoiceNoteList'

interface VoiceNotesPanelProps {
  notes: AudioNote[]
  onChange: (notes: AudioNote[]) => void
}

export function VoiceNotesPanel({ notes, onChange }: VoiceNotesPanelProps) {
  const [target, setTarget] = useState<string | null>(null)
  const recorder = useVoiceRecorder((part) => {
    if (target) {
      onChange(
        notes.map((note) =>
          note.id === target ? { ...note, parts: [...note.parts, part] } : note,
        ),
      )
    } else {
      onChange([...notes, { id: uid(), createdAt: Date.now(), parts: [part] }])
    }
    setTarget(null)
  })

  const startNew = () => {
    setTarget(null)
    void recorder.start()
  }

  const startAppend = (noteId: string) => {
    setTarget(noteId)
    void recorder.start()
  }

  return (
    <div className="voice-panel nodrag nopan nowheel" onPointerDown={(event) => event.stopPropagation()}>
      <div className="voice-panel-head">
        <span className="voice-panel-title">
          <MicIcon size={10} />
          Голос
        </span>
        {recorder.recording ? (
          <button
            type="button"
            className="voice-record is-live"
            onClick={() => recorder.stop()}
            title="Остановить запись"
          >
            <span className="record-dot" aria-hidden="true" />
            {recorder.seconds} с
            <StopIcon size={11} />
          </button>
        ) : (
          <button type="button" className="voice-record" onClick={startNew} title="Записать заметку">
            <MicIcon size={11} />
            Записать
          </button>
        )}
      </div>

      {recorder.recording && target ? (
        <div className="voice-recording-note">продолжение заметки</div>
      ) : null}

      {recorder.error ? <div className="voice-error">{recorder.error}</div> : null}

      <VoiceNoteList
        notes={notes}
        onChange={onChange}
        onAppend={startAppend}
        recording={recorder.recording}
      />
    </div>
  )
}
