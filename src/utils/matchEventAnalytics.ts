import type { MapConfig } from '../constants/maps'
import type { GameplayEventType } from '../constants/eventColors'
import type { MatchData } from '../types/match'
import type {
  MatchGameplayEvent,
  MatchSummaryData,
} from '../types/eventAnalytics'
import { worldToPixel } from './coordinateMapper'
import { getGameplayEvents, isGameplayEvent } from './gameplayEvents'
import { getMatchTimelineBounds, parseEventTimestamp } from './matchTimeline'
import { getMovementEvents } from './playerJourney'

/** Collect all gameplay events for a match with map and timeline metadata. */
export function collectMatchGameplayEvents(
  match: MatchData,
  mapConfig: MapConfig,
  startMs: number,
): MatchGameplayEvent[] {
  const events: MatchGameplayEvent[] = []

  for (const player of match.players) {
    getGameplayEvents(player).forEach((event, eventIndex) => {
      const eventMs = parseEventTimestamp(event.timestamp)
      if (Number.isNaN(eventMs)) {
        return
      }

      const pixel = worldToPixel(event.x, event.z, mapConfig)

      events.push({
        id: `${player.userId}-${event.timestamp}-${eventIndex}-${event.event}`,
        eventType: event.event as GameplayEventType,
        timestamp: event.timestamp,
        playbackTimeMs: eventMs - startMs,
        playerId: player.userId,
        playerType: player.type,
        x: event.x,
        y: event.y,
        z: event.z,
        pixelX: pixel.pixelX,
        pixelY: pixel.pixelY,
      })
    })
  }

  return events.sort(
    (left, right) => left.playbackTimeMs - right.playbackTimeMs,
  )
}

/** Return gameplay event types present in a match, sorted alphabetically. */
export function getEventTypesInMatch(events: MatchGameplayEvent[]): string[] {
  return [...new Set(events.map((event) => event.eventType))].sort()
}

/** Build default filters with every present type enabled. */
export function createDefaultEventTypeFilters(
  eventTypes: string[],
): Record<string, boolean> {
  return Object.fromEntries(eventTypes.map((type) => [type, true]))
}

/** Count gameplay events by type from raw match data. */
export function getEventCountsByType(match: MatchData): Record<string, number> {
  const counts: Record<string, number> = {}

  for (const player of match.players) {
    for (const event of getGameplayEvents(player)) {
      counts[event.event] = (counts[event.event] ?? 0) + 1
    }
  }

  return counts
}

/** Build match summary statistics from processed JSON. */
export function buildMatchSummary(match: MatchData): MatchSummaryData {
  const { duration } = getMatchTimelineBounds(match)
  const movementEventCount = match.players.reduce(
    (total, player) => total + getMovementEvents(player).length,
    0,
  )
  const eventCountsByType = getEventCountsByType(match)
  const gameplayEventCount = Object.values(eventCountsByType).reduce(
    (total, count) => total + count,
    0,
  )

  return {
    playerCount: match.players.length,
    humanCount: match.players.filter((player) => player.type === 'human').length,
    botCount: match.players.filter((player) => player.type === 'bot').length,
    durationMs: duration,
    movementEventCount,
    gameplayEventCount,
    eventCountsByType,
  }
}

export function isEventTypeEnabled(
  eventType: string,
  filters: Record<string, boolean>,
): boolean {
  return filters[eventType] !== false
}

export function filterEventsByType<T extends { eventType: string }>(
  events: T[],
  filters: Record<string, boolean>,
): T[] {
  return events.filter((event) => isEventTypeEnabled(event.eventType, filters))
}

export function isGameplayEventType(
  eventName: string,
): eventName is GameplayEventType {
  return isGameplayEvent(eventName)
}
