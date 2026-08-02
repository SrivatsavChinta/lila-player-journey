import type { GameplayEventType } from './eventColors'

/** User-facing labels for internal gameplay event types. */
export const EVENT_DISPLAY_LABELS: Record<GameplayEventType, string> = {
  Kill: 'Player Kill',
  Killed: 'Player Death',
  BotKill: 'Bot Kill',
  BotKilled: 'Killed by Bot',
  Loot: 'Loot',
  KilledByStorm: 'Storm Death',
}

export function getEventDisplayLabel(eventType: string): string {
  if (eventType in EVENT_DISPLAY_LABELS) {
    return EVENT_DISPLAY_LABELS[eventType as GameplayEventType]
  }

  return eventType
}

export function compareEventDisplayLabels(left: string, right: string): number {
  return getEventDisplayLabel(left).localeCompare(getEventDisplayLabel(right))
}
