import { EVENT_ICON_DEFINITIONS } from './eventIcons'

export const EVENT_COLORS = Object.fromEntries(
  Object.entries(EVENT_ICON_DEFINITIONS).map(([eventType, definition]) => [
    eventType,
    definition.color,
  ]),
) as {
  readonly Kill: '#ef4444'
  readonly Killed: '#ef4444'
  readonly BotKill: '#f97316'
  readonly BotKilled: '#f97316'
  readonly Loot: '#eab308'
  readonly KilledByStorm: '#a855f7'
}

export type GameplayEventType = keyof typeof EVENT_COLORS

export const GAMEPLAY_EVENT_TYPES = Object.keys(
  EVENT_COLORS,
) as GameplayEventType[]
