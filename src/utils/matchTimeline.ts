import type { MatchData } from '../types/match'

export interface MatchTimelineBounds {
  startMs: number
  endMs: number
  duration: number
}

/**
 * Parse processed JSON timestamps into epoch milliseconds.
 * Normalizes microsecond precision for reliable cross-browser parsing.
 */
export function parseEventTimestamp(timestamp: string): number {
  const normalized = timestamp.replace(
    /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})\.(\d{3})\d*/,
    '$1.$2',
  )

  const parsed = Date.parse(normalized)
  if (!Number.isNaN(parsed)) {
    return parsed
  }

  const match = timestamp.match(
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d+))?$/,
  )
  if (!match) {
    return NaN
  }

  const [, year, month, day, hour, minute, second, fraction = '0'] = match
  const millisecond = Number(fraction.padEnd(3, '0').slice(0, 3))

  return Date.UTC(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hour),
    Number(minute),
    Number(second),
    millisecond,
  )
}

/** Compute match timeline from the earliest and latest event timestamps. */
export function getMatchTimelineBounds(match: MatchData): MatchTimelineBounds {
  let startMs = Infinity
  let endMs = -Infinity

  for (const player of match.players) {
    for (const event of player.events) {
      const timestampMs = parseEventTimestamp(event.timestamp)
      if (Number.isNaN(timestampMs)) {
        continue
      }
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
  currentTimeMs: number,
): boolean {
  const eventMs = parseEventTimestamp(eventTimestamp)
  if (Number.isNaN(eventMs)) {
    return false
  }
  return eventMs - startMs <= currentTimeMs
}

/**
 * Filter events for playback, always including the first event at time zero
 * so spawn markers appear when the timeline is at the start.
 */
export function filterEventsForPlayback<T extends { timestamp: string }>(
  events: T[],
  startMs: number,
  currentTimeMs: number,
): T[] {
  if (events.length === 0) {
    return []
  }

  const visible = events.filter((event) =>
    isEventVisibleAtTime(event.timestamp, startMs, currentTimeMs),
  )

  if (currentTimeMs <= 0) {
    const first = events[0]
    if (!visible.includes(first)) {
      return [first, ...visible]
    }
  }

  return visible
}

/** Format milliseconds as MM:SS (with fractional seconds when under one minute). */
export function formatPlaybackTime(ms: number): string {
  const safeMs = Math.max(0, ms)
  const totalSeconds = safeMs / 1000
  const minutes = Math.floor(totalSeconds / 60)
  const remainingSeconds = totalSeconds - minutes * 60

  if (minutes > 0) {
    return `${String(minutes).padStart(2, '0')}:${String(Math.floor(remainingSeconds)).padStart(2, '0')}`
  }

  return `00:${remainingSeconds.toFixed(1).padStart(4, '0')}`
}
