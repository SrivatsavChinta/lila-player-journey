import type { MatchPlayer } from '../types/match'

/** Movement event type for each player category. */
const MOVEMENT_EVENT = {
  human: 'Position',
  bot: 'BotPosition',
} as const

/**
 * Extract movement events for journey rendering.
 * Humans use Position; bots use BotPosition (with Position fallback).
 */
export function getMovementEvents(player: MatchPlayer) {
  const eventType = MOVEMENT_EVENT[player.type]
  const events = player.events.filter((event) => event.event === eventType)

  if (events.length === 0 && player.type === 'bot') {
    return player.events.filter((event) => event.event === 'Position')
  }

  return events
}
