import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'

export type SoundName = 'hover' | 'click' | 'create' | 'delete' | 'toggle' | 'draw' | 'record'

interface SoundContextValue {
  muted: boolean
  toggle: () => void
  setMuted: (value: boolean) => void
  play: (name: SoundName) => void
}

const STORAGE_KEY = 'codecombine.sound.v1'

const NOTES: Record<SoundName, { frequency: number; duration: number; type: OscillatorType; volume: number }[]> = {
  hover: [{ frequency: 1180, duration: 0.025, type: 'square', volume: 0.012 }],
  click: [
    { frequency: 620, duration: 0.03, type: 'square', volume: 0.02 },
    { frequency: 480, duration: 0.03, type: 'square', volume: 0.014 },
  ],
  create: [
    { frequency: 392, duration: 0.045, type: 'square', volume: 0.025 },
    { frequency: 587, duration: 0.06, type: 'square', volume: 0.02 },
  ],
  delete: [
    { frequency: 330, duration: 0.05, type: 'sawtooth', volume: 0.018 },
    { frequency: 196, duration: 0.08, type: 'sawtooth', volume: 0.012 },
  ],
  toggle: [
    { frequency: 740, duration: 0.03, type: 'square', volume: 0.018 },
    { frequency: 880, duration: 0.04, type: 'square', volume: 0.014 },
  ],
  draw: [{ frequency: 260, duration: 0.018, type: 'triangle', volume: 0.008 }],
  record: [
    { frequency: 880, duration: 0.06, type: 'square', volume: 0.02 },
    { frequency: 660, duration: 0.06, type: 'square', volume: 0.016 },
  ],
}

let sharedContext: AudioContext | null = null

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!sharedContext) {
    const AudioContextClass =
      window.AudioContext ??
      (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioContextClass) return null
    sharedContext = new AudioContextClass()
  }
  if (sharedContext.state === 'suspended') void sharedContext.resume()
  return sharedContext
}

function playNotes(name: SoundName): void {
  const context = getContext()
  if (!context) return
  const start = context.currentTime
  let cursor = 0

  for (const note of NOTES[name]) {
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = note.type
    oscillator.frequency.setValueAtTime(note.frequency, start + cursor)
    gain.gain.setValueAtTime(0.0001, start + cursor)
    gain.gain.exponentialRampToValueAtTime(note.volume, start + cursor + 0.006)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + cursor + note.duration)
    oscillator.connect(gain).connect(context.destination)
    oscillator.start(start + cursor)
    oscillator.stop(start + cursor + note.duration + 0.01)
    cursor += note.duration * 0.82
  }
}

const SoundContext = createContext<SoundContextValue | null>(null)

export function SoundProvider({ children }: { children: ReactNode }) {
  const [muted, setMutedState] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'off'
    } catch {
      return false
    }
  })
  const mutedRef = useRef(muted)
  mutedRef.current = muted

  const play = useCallback((name: SoundName) => {
    if (mutedRef.current) return
    playNotes(name)
  }, [])

  const setMuted = useCallback((value: boolean) => {
    setMutedState(value)
    try {
      localStorage.setItem(STORAGE_KEY, value ? 'off' : 'on')
    } catch {
      // ignore storage failures
    }
  }, [])

  const toggle = useCallback(() => {
    const next = !mutedRef.current
    setMutedState(next)
    try {
      localStorage.setItem(STORAGE_KEY, next ? 'off' : 'on')
    } catch {
      // ignore storage failures
    }
    if (!next) playNotes('toggle')
  }, [])

  useEffect(() => {
    let lastHover: Element | null = null

    const findInteractive = (target: EventTarget | null): Element | null => {
      if (!(target instanceof Element)) return null
      return target.closest('button, .block-node, .board-link, .tool-button, .shape-button')
    }

    const onPointerOver = (event: PointerEvent) => {
      const element = findInteractive(event.target)
      if (!element || element === lastHover) return
      lastHover = element
      if (element.matches(':disabled')) return
      play('hover')
    }

    const onPointerOut = (event: PointerEvent) => {
      const element = findInteractive(event.target)
      if (element && element === lastHover) lastHover = null
    }

    const onClick = (event: MouseEvent) => {
      const element = findInteractive(event.target)
      if (!element || element.matches(':disabled')) return
      if (element.closest('[data-sound="off"]')) return
      play('click')
    }

    document.addEventListener('pointerover', onPointerOver)
    document.addEventListener('pointerout', onPointerOut)
    document.addEventListener('click', onClick)
    return () => {
      document.removeEventListener('pointerover', onPointerOver)
      document.removeEventListener('pointerout', onPointerOut)
      document.removeEventListener('click', onClick)
    }
  }, [play])

  const value = useMemo(
    () => ({ muted, toggle, setMuted, play }),
    [muted, toggle, setMuted, play],
  )

  return <SoundContext.Provider value={value}>{children}</SoundContext.Provider>
}

export function useSound(): SoundContextValue {
  const value = useContext(SoundContext)
  if (!value) throw new Error('SoundProvider is missing')
  return value
}
