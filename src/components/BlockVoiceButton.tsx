import type { AudioNote } from '../types'
import { uid } from '../lib/storage'
import { useVoiceRecorder } from '../lib/useVoiceRecorder'
import { MicIcon, StopIcon } from './Icons'

interface BlockVoiceButtonProps {
  notes: AudioNote[]
  onChange: (notes: AudioNote[]) => void
}

export function BlockVoiceButton({ notes, onChange }: BlockVoiceButtonProps) {
  const recorder = useVoiceRecorder((part) => {
    onChange([...notes, { id: uid(), createdAt: Date.now(), parts: [part] }])
  })

  const label = recorder.recording
    ? `Остановить запись, ${recorder.seconds} с`
    : notes.length > 0
      ? 'Записать ещё одну заметку'
      : 'Записать голосовую заметку'

  return (
    <button
      type="button"
      className={`block-tool nodrag nopan ${recorder.recording ? 'is-recording' : ''} ${recorder.error ? 'is-error' : ''}`}
      title={recorder.error ?? label}
      aria-label={label}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => {
        event.stopPropagation()
        if (recorder.recording) recorder.stop()
        else void recorder.start()
      }}
    >
      {recorder.recording ? (
        <span className="block-tool-timer">
          {recorder.seconds}
          <StopIcon size={9} />
        </span>
      ) : (
        <MicIcon size={12} />
      )}
    </button>
  )
}
