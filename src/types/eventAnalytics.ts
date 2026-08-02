import type { GameplayEventType } from '../constants/eventColors'

export interface MatchGameplayEvent {
  id: string
  eventType: GameplayEventType
  timestamp: string
  playbackTimeMs: number
  playerId: string
  playerType: 'human' | 'bot'
  x: number
  y: number
  z: number
  pixelX: number
  pixelY: number
}

export interface MatchSummaryData {
  playerCount: number
  humanCount: number
  botCount: number
  durationMs: number
  movementEventCount: number
  gameplayEventCount: number
  eventCountsByType: Record<string, number>
}

export type EventTypeFilters = Record<string, boolean>
