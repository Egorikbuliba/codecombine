import { useEffect, useRef, useState } from 'react'
import type { AudioNote } from '../types'
import { PauseIcon, PlayIcon, TrashIcon } from './Icons'

function formatTime(value: number): string {
  const seconds = Math.max(0, Math.round(value))
  const minutes = Math.floor(seconds / 60)
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`
}

interface VoiceNotePlayerProps {
  audio: AudioNote
  onDelete?: () => void
}

export function VoiceNotePlayer({ audio, onDelete }: VoiceNotePlayerProps) {
  const elementRef = useRef<HTMLAudioElement | null>(null)
  const [playing, setPlaying] = useState(false)
  const [current, setCurrent] = useState(0)
  const [duration, setDuration] = useState(audio.duration || 0)

  useEffect(() => {
    setPlaying(false)
    setCurrent(0)
    setDuration(audio.duration || 0)
  }, [audio])

  useEffect(() => {
    return () => {
      elementRef.current?.pause()
    }
  }, [])

  const toggle = () => {
    const element = elementRef.current
    if (!element) return
    if (element.paused) {
      void element.play()
    } else {
      element.pause()
    }
  }

  return (
    <div className="voice-note nodrag nopan" onPointerDown={(event) => event.stopPropagation()}>
      <audio
        ref={elementRef}
        src={audio.data}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false)
          setCurrent(0)
        }}
        onTimeUpdate={(event) => setCurrent(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) => {
          const value = event.currentTarget.duration
          if (Number.isFinite(value)) setDuration(value)
        }}
      />
      <button
        type="button"
        className="voice-play"
        onClick={toggle}
        aria-label={playing ? 'Пауза' : 'Воспроизвести заметку'}
      >
        {playing ? <PauseIcon size={13} /> : <PlayIcon size={13} />}
      </button>
      <input
        className="voice-progress"
        type="range"
        min={0}
        max={Math.max(duration, 0.1)}
        step={0.1}
        value={Math.min(current, duration || 0)}
        onChange={(event) => {
          const value = Number(event.target.value)
          setCurrent(value)
          if (elementRef.current) elementRef.current.currentTime = value
        }}
        aria-label="Позиция записи"
      />
      <span className="voice-time">
        {formatTime(current)} / {formatTime(duration)}
      </span>
      {onDelete ? (
        <button
          type="button"
          className="voice-delete"
          onClick={onDelete}
          aria-label="Удалить голосовую заметку"
          title="Удалить запись"
        >
          <TrashIcon size={13} />
        </button>
      ) : null}
    </div>
  )
}
