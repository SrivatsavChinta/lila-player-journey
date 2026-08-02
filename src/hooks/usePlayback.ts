import { useCallback, useEffect, useRef, useState } from 'react'

const PLAYBACK_SPEEDS = [0.5, 1, 2, 4] as const

export type PlaybackSpeed = (typeof PLAYBACK_SPEEDS)[number]

export { PLAYBACK_SPEEDS }

export function usePlayback(duration: number) {
  const [currentTime, setCurrentTime] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [playbackSpeed, setPlaybackSpeedState] = useState<PlaybackSpeed>(1)

  const lastFrameRef = useRef<number | null>(null)
  const rafRef = useRef<number | null>(null)
  const currentTimeRef = useRef(0)

  useEffect(() => {
    currentTimeRef.current = currentTime
  }, [currentTime])

  const pause = useCallback(() => {
    setPlaying(false)
    lastFrameRef.current = null
  }, [])

  const reset = useCallback(() => {
    setPlaying(false)
    lastFrameRef.current = null
    setCurrentTime(0)
    currentTimeRef.current = 0
  }, [])

  const play = useCallback(() => {
    if (duration <= 0) {
      return
    }

    if (currentTimeRef.current >= duration) {
      setCurrentTime(0)
      currentTimeRef.current = 0
    }

    setPlaying(true)
  }, [duration])

  const toggle = useCallback(() => {
    if (playing) {
      pause()
    } else {
      play()
    }
  }, [playing, pause, play])

  const seek = useCallback(
    (time: number) => {
      const clamped = Math.max(0, Math.min(time, duration))
      setCurrentTime(clamped)
      currentTimeRef.current = clamped
      if (clamped >= duration) {
        pause()
      }
    },
    [duration, pause],
  )

  const setSpeed = useCallback((speed: PlaybackSpeed) => {
    setPlaybackSpeedState(speed)
  }, [])

  useEffect(() => {
    if (!playing || duration <= 0) {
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

      const deltaMs = (now - lastFrameRef.current) * playbackSpeed
      lastFrameRef.current = now

      const next = Math.min(currentTimeRef.current + deltaMs, duration)
      setCurrentTime(next)
      currentTimeRef.current = next

      if (next >= duration) {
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
  }, [playing, duration, playbackSpeed, pause])

  useEffect(() => {
    setCurrentTime((time) => {
      const clamped = Math.min(time, duration)
      currentTimeRef.current = clamped
      return clamped
    })
  }, [duration])

  return {
    currentTime,
    duration,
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
