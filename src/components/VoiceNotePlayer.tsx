import { useEffect, useRef, useState } from 'react'
import type { AudioNote } from '../types'
import { PauseIcon, PlayIcon } from './Icons'

function formatTime(value: number): string {
  const seconds = Math.max(0, Math.round(value))
  const minutes = Math.floor(seconds / 60)
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`
}

interface VoiceNotePlayerProps {
  note: AudioNote
  compact?: boolean
}

export function VoiceNotePlayer({ note, compact = false }: VoiceNotePlayerProps) {
  const elementRef = useRef<HTMLAudioElement | null>(null)
  const pendingSeek = useRef(0)
  const [partIndex, setPartIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [current, setCurrent] = useState(0)
  const [durations, setDurations] = useState<number[]>(() =>
    note.parts.map((part) => Math.max(0, part.duration || 0)),
  )

  const part = note.parts[Math.min(partIndex, note.parts.length - 1)]
  const total = durations.reduce((sum, value) => sum + value, 0)
  const offset = durations.slice(0, partIndex).reduce((sum, value) => sum + value, 0)

  useEffect(() => {
    setPartIndex(0)
    setPlaying(false)
    setCurrent(0)
    setDurations(note.parts.map((item) => Math.max(0, item.duration || 0)))
    pendingSeek.current = 0
  }, [note.id, note.parts])

  useEffect(() => {
    const onOtherPlay = (event: Event) => {
      const detail = (event as CustomEvent<HTMLAudioElement>).detail
      if (detail && detail !== elementRef.current) {
        elementRef.current?.pause()
      }
    }
    window.addEventListener('codecombine:voice-play', onOtherPlay)
    return () => window.removeEventListener('codecombine:voice-play', onOtherPlay)
  }, [])

  useEffect(() => {
    const element = elementRef.current
    if (!element || !playing) return
    const start = () => {
      element.currentTime = pendingSeek.current || 0
      pendingSeek.current = 0
      void element.play().catch(() => setPlaying(false))
    }
    if (element.readyState >= 1) start()
    else element.addEventListener('loadedmetadata', start, { once: true })
    return () => element.removeEventListener('loadedmetadata', start)
  }, [partIndex, playing])

  const toggle = () => {
    const element = elementRef.current
    if (!element) return
    if (element.paused) {
      window.dispatchEvent(new CustomEvent('codecombine:voice-play', { detail: element }))
      void element.play().catch(() => setPlaying(false))
    } else {
      element.pause()
    }
  }

  const seek = (value: number) => {
    let target = 0
    let acc = 0
    for (let index = 0; index < durations.length; index += 1) {
      const span = durations[index]
      if (value <= acc + span || index === durations.length - 1) {
        target = index
        break
      }
      acc += span
    }
    const local = Math.max(0, value - acc)
    if (target !== partIndex) {
      pendingSeek.current = local
      setPartIndex(target)
      setCurrent(value)
    } else {
      setCurrent(value)
      if (elementRef.current) elementRef.current.currentTime = local
    }
  }

  const advance = () => {
    if (partIndex + 1 < note.parts.length) {
      pendingSeek.current = 0
      setPartIndex(partIndex + 1)
      setCurrent(offset + (durations[partIndex] || 0))
    } else {
      setPlaying(false)
      setCurrent(0)
      setPartIndex(0)
    }
  }

  return (
    <div
      className={`voice-note nodrag nopan nowheel ${compact ? 'is-compact' : ''}`}
      onPointerDown={(event) => event.stopPropagation()}
    >
      <audio
        ref={elementRef}
        src={part?.data}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={advance}
        onTimeUpdate={(event) => setCurrent(offset + event.currentTarget.currentTime)}
        onLoadedMetadata={(event) => {
          const value = event.currentTarget.duration
          if (!Number.isFinite(value)) return
          setDurations((previous) => {
            if (Math.abs((previous[partIndex] || 0) - value) < 0.3) return previous
            const next = [...previous]
            next[partIndex] = value
            return next
          })
        }}
      />
      <button
        type="button"
        className="voice-play"
        onClick={toggle}
        aria-label={playing ? 'Пауза' : 'Воспроизвести заметку'}
        title={playing ? 'Пауза' : 'Прослушать'}
      >
        {playing ? <PauseIcon size={13} /> : <PlayIcon size={13} />}
      </button>
      {compact ? null : (
        <>
          <input
            className="voice-progress"
            type="range"
            min={0}
            max={Math.max(total, 0.1)}
            step={0.1}
            value={Math.min(current, total || 0)}
            onChange={(event) => seek(Number(event.target.value))}
            aria-label="Позиция записи"
          />
          <span className="voice-time">
            {formatTime(current)} / {formatTime(total)}
          </span>
        </>
      )}
    </div>
  )
}
