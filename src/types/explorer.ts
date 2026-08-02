export interface Metadata {
  totalDays: number
  totalFiles: number
  totalMatches: number
  totalPlayers: number
  humanPlayers: number
  botPlayers: number
  maps: string[]
  uniqueEventTypes: string[]
  generatedAt: string
}

export interface MapStats {
  mapId: string
  totalMatches: number
  totalPlayerFiles: number
  totalEvents: number
}

export type MatchIndex = Record<string, string[]>

export type VisualizationMode = 'replay' | 'heatmap'

export type HeatmapScope = 'all' | 'selected'

export interface LayerVisibility {
  showHumanPaths: boolean
  showBotPaths: boolean
  showStartMarkers: boolean
  showEndMarkers: boolean
  showGameplayEvents: boolean
}

export const DEFAULT_LAYER_VISIBILITY: LayerVisibility = {
  showHumanPaths: true,
  showBotPaths: true,
  showStartMarkers: true,
  showEndMarkers: true,
  showGameplayEvents: true,
}
