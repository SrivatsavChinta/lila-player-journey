import type { MatchData } from '../types/match'

export interface MatchTimelineBounds {
  startMs: number
  endMs: number
  duration: number
}

/** Compute match timeline from the earliest and latest event timestamps. */
export function getMatchTimelineBounds(match: MatchData): MatchTimelineBounds {
  let startMs = Infinity
  let endMs = -Infinity

  for (const player of match.players) {
    for (const event of player.events) {
      const timestampMs = Date.parse(event.timestamp)
      startMs = Math.min(startMs, timestampMs)
      endMs = Math.max(endMs, timestampMs)
    }
  }

  if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) {
    return { startMs: 0, endMs: 0, duration: 0 }
  }

  return {
    startMs,
    endMs,
    duration: endMs - startMs,
  }
}

/** Return true when an event should be visible at the current playback time. */
export function isEventVisibleAtTime(
  eventTimestamp: string,
  startMs: number,
  currentTime: number,
): boolean {
  return Date.parse(eventTimestamp) - startMs <= currentTime
}

/** Format milliseconds as MM:SS for timeline display. */
export function formatPlaybackTime(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}
