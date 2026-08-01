import type { GameplayEventType } from '../constants/eventColors'
import { GAMEPLAY_EVENT_TYPES } from '../constants/eventColors'
import type { MatchEvent, MatchPlayer } from '../types/match'

export function isGameplayEvent(eventName: string): eventName is GameplayEventType {
  return GAMEPLAY_EVENT_TYPES.includes(eventName as GameplayEventType)
}

export function getGameplayEvents(player: MatchPlayer): MatchEvent[] {
  return player.events.filter((event) => isGameplayEvent(event.event))
}

export interface GameplayEventCounts {
  total: number
  Kill: number
  Killed: number
  BotKill: number
  BotKilled: number
  Loot: number
  KilledByStorm: number
}

export function countGameplayEvents(events: MatchEvent[]): GameplayEventCounts {
  const counts: GameplayEventCounts = {
    total: 0,
    Kill: 0,
    Killed: 0,
    BotKill: 0,
    BotKilled: 0,
    Loot: 0,
    KilledByStorm: 0,
  }

  for (const event of events) {
    if (!isGameplayEvent(event.event)) {
      continue
    }
    counts.total += 1
    counts[event.event] += 1
  }

  return counts
}
