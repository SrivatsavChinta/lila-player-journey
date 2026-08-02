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

/** Calendar date (YYYY-MM-DD) keyed by match ID, from earliest event timestamp. */
export type MatchDates = Record<string, string>

export type VisualizationMode = 'replay' | 'heatmap'

export type HeatmapScope = 'all' | 'selected'

export type HeatmapType = 'traffic' | 'killZones' | 'deathZones'

export const DEFAULT_HEATMAP_TYPE: HeatmapType = 'traffic'

export const HEATMAP_TYPE_OPTIONS: Array<{
  value: HeatmapType
  label: string
  scaleTitle: string
}> = [
  { value: 'traffic', label: 'High Traffic', scaleTitle: '🔥 High Traffic' },
  { value: 'killZones', label: 'Kill Zones', scaleTitle: '⚔ Kill Zones' },
  { value: 'deathZones', label: 'Death Zones', scaleTitle: '☠ Death Zones' },
]

export interface LayerVisibility {
  showHumanPaths: boolean
  showHumanStartMarkers: boolean
  showHumanEndMarkers: boolean
  showBotPaths: boolean
  showBotStartMarkers: boolean
  showBotEndMarkers: boolean
}

export const DEFAULT_LAYER_VISIBILITY: LayerVisibility = {
  showHumanPaths: true,
  showHumanStartMarkers: true,
  showHumanEndMarkers: true,
  showBotPaths: true,
  showBotStartMarkers: true,
  showBotEndMarkers: true,
}
