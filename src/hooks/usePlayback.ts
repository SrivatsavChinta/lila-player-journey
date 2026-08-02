import { useCallback, useEffect, useRef, useState } from 'react'

const PLAYBACK_SPEEDS = [0.5, 1, 2, 4] as const

export type PlaybackSpeed = (typeof PLAYBACK_SPEEDS)[number]

export { PLAYBACK_SPEEDS }

export function usePlayback(durationMs: number) {
  const [currentTimeMs, setCurrentTimeMs] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [playbackSpeed, setPlaybackSpeedState] = useState<PlaybackSpeed>(1)

  const lastFrameRef = useRef<number | null>(null)
  const rafRef = useRef<number | null>(null)
  const currentTimeRef = useRef(0)
  const durationRef = useRef(durationMs)

  useEffect(() => {
    durationRef.current = durationMs
  }, [durationMs])

  useEffect(() => {
    currentTimeRef.current = currentTimeMs
  }, [currentTimeMs])

  const pause = useCallback(() => {
    setPlaying(false)
    lastFrameRef.current = null
  }, [])

  const reset = useCallback(() => {
    setPlaying(false)
    lastFrameRef.current = null
    setCurrentTimeMs(0)
    currentTimeRef.current = 0
  }, [])

  const play = useCallback(() => {
    if (durationRef.current <= 0) {
      return
    }

    if (currentTimeRef.current >= durationRef.current) {
      setCurrentTimeMs(0)
      currentTimeRef.current = 0
    }

    setPlaying(true)
  }, [])

  const toggle = useCallback(() => {
    if (playing) {
      pause()
    } else {
      play()
    }
  }, [playing, pause, play])

  const seek = useCallback(
    (timeMs: number) => {
      const clamped = Math.max(0, Math.min(timeMs, durationRef.current))
      setCurrentTimeMs(clamped)
      currentTimeRef.current = clamped
      if (clamped >= durationRef.current) {
        pause()
      }
    },
    [pause],
  )

  const setSpeed = useCallback((speed: PlaybackSpeed) => {
    setPlaybackSpeedState(speed)
  }, [])

  useEffect(() => {
    if (!playing || durationMs <= 0) {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
      lastFrameRef.current = null
      return
    }

    const tick = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now
      }

      const elapsedMs = now - lastFrameRef.current
      lastFrameRef.current = now

      const deltaMs = elapsedMs * playbackSpeed
      const next = Math.min(
        currentTimeRef.current + deltaMs,
        durationRef.current,
      )

      setCurrentTimeMs(next)
      currentTimeRef.current = next

      if (next >= durationRef.current) {
        pause()
        return
      }

      rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
      lastFrameRef.current = null
    }
  }, [playing, durationMs, playbackSpeed, pause])

  useEffect(() => {
    setCurrentTimeMs((time) => {
      const clamped = Math.min(time, durationMs)
      currentTimeRef.current = clamped
      return clamped
    })
  }, [durationMs])

  return {
    currentTime: currentTimeMs,
    duration: durationMs,
    playing,
    playbackSpeed,
    play,
    pause,
    toggle,
    seek,
    setSpeed,
    reset,
  }
}
