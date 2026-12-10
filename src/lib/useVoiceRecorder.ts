import { useCallback, useEffect, useRef, useState } from 'react'
import type { AudioNote } from '../types'

const MAX_SECONDS = 60

export function useVoiceRecorder(onRecorded: (note: AudioNote) => void) {
  const [recording, setRecording] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const startedAtRef = useRef(0)
  const tickRef = useRef<number | null>(null)
  const stopTimerRef = useRef<number | null>(null)
  const callbackRef = useRef(onRecorded)
  callbackRef.current = onRecorded

  const clearTimers = useCallback(() => {
    if (tickRef.current !== null) {
      window.clearInterval(tickRef.current)
      tickRef.current = null
    }
    if (stopTimerRef.current !== null) {
      window.clearTimeout(stopTimerRef.current)
      stopTimerRef.current = null
    }
  }, [])

  const stop = useCallback(() => {
    const recorder = recorderRef.current
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop()
    }
    clearTimers()
    setRecording(false)
  }, [clearTimers])

  const start = useCallback(async () => {
    setError(null)
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('Запись не поддерживается браузером')
      return
    }
    if (recording) return

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      chunksRef.current = []
      const preferred = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg']
      const mimeType = preferred.find((type) => MediaRecorder.isTypeSupported(type)) ?? ''
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined)
      recorderRef.current = recorder
      startedAtRef.current = Date.now()

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data)
      }

      recorder.onstop = () => {
        clearTimers()
        setRecording(false)
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' })
        chunksRef.current = []
        streamRef.current?.getTracks().forEach((track) => track.stop())
        streamRef.current = null
        if (blob.size === 0) {
          setError('Пустая запись')
          return
        }
        if (blob.size > 2_600_000) {
          setError('Слишком длинная запись для локального хранилища')
          return
        }
        const duration = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000))
        const reader = new FileReader()
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            callbackRef.current({
              data: reader.result,
              mime: blob.type || 'audio/webm',
              duration,
            })
          }
        }
        reader.readAsDataURL(blob)
      }

      recorder.start(250)
      setRecording(true)
      setSeconds(0)
      tickRef.current = window.setInterval(() => {
        setSeconds(Math.min(MAX_SECONDS, Math.round((Date.now() - startedAtRef.current) / 1000)))
      }, 250)
      stopTimerRef.current = window.setTimeout(() => {
        if (recorderRef.current?.state === 'recording') recorderRef.current.stop()
      }, MAX_SECONDS * 1000)
    } catch {
      setError('Нет доступа к микрофону')
      streamRef.current?.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
  }, [clearTimers, recording])

  useEffect(() => {
    return () => {
      clearTimers()
      if (recorderRef.current?.state === 'recording') recorderRef.current.stop()
      streamRef.current?.getTracks().forEach((track) => track.stop())
    }
  }, [clearTimers])

  return { recording, seconds, error, start, stop, maxSeconds: MAX_SECONDS }
}
