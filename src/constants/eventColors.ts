export const EVENT_COLORS = {
  Kill: '#ef4444',
  Killed: '#ef4444',
  BotKill: '#f97316',
  BotKilled: '#f97316',
  Loot: '#eab308',
  KilledByStorm: '#a855f7',
} as const

export type GameplayEventType = keyof typeof EVENT_COLORS

export const GAMEPLAY_EVENT_TYPES = Object.keys(
  EVENT_COLORS,
) as GameplayEventType[]
