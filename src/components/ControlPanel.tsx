import DateSelector from './DateSelector'
import LayerControls from './LayerControls'
import MapSelector from './MapSelector'
import MatchSelector from './MatchSelector'
import VisualizationControls from './VisualizationControls'
import type { HeatmapScope, HeatmapType, LayerVisibility, VisualizationMode } from '../types/explorer'
import type { MatchPlayer } from '../types/match'

interface ControlPanelProps {
  maps: string[]
  selectedMap: string
  onMapChange: (mapId: string) => void
  dates: string[]
  selectedDate: string
  onDateChange: (date: string) => void
  matches: string[]
  selectedMatchId: string
  onMatchChange: (matchId: string) => void
  layers: LayerVisibility
  onLayersChange: (layers: LayerVisibility) => void
  showBotLayers?: boolean
  visualizationMode: VisualizationMode
  onVisualizationModeChange: (mode: VisualizationMode) => void
  heatmapScope: HeatmapScope
  onHeatmapScopeChange: (scope: HeatmapScope) => void
  heatmapType: HeatmapType
  onHeatmapTypeChange: (type: HeatmapType) => void
  players: MatchPlayer[]
  selectedHeatmapPlayerId: string
  onSelectedHeatmapPlayerChange: (playerId: string) => void
}

export default function ControlPanel({
  maps,
  selectedMap,
  onMapChange,
  dates,
  selectedDate,
  onDateChange,
  matches,
  selectedMatchId,
  onMatchChange,
  layers,
  onLayersChange,
  showBotLayers = true,
  visualizationMode,
  onVisualizationModeChange,
  heatmapScope,
  onHeatmapScopeChange,
  heatmapType,
  onHeatmapTypeChange,
  players,
  selectedHeatmapPlayerId,
  onSelectedHeatmapPlayerChange,
}: ControlPanelProps) {
  return (
    <section className="rounded-lg border border-slate-800 bg-slate-900 p-4">
      <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-400">
        Controls
      </h2>
      <div className="space-y-4">
        <MapSelector
          maps={maps}
          selectedMap={selectedMap}
          onMapChange={onMapChange}
        />
        <DateSelector
          dates={dates}
          selectedDate={selectedDate}
          onDateChange={onDateChange}
        />
        <MatchSelector
          matches={matches}
          selectedMatchId={selectedMatchId}
          onMatchChange={onMatchChange}
        />
        <VisualizationControls
          mode={visualizationMode}
          onModeChange={onVisualizationModeChange}
          heatmapScope={heatmapScope}
          onHeatmapScopeChange={onHeatmapScopeChange}
          heatmapType={heatmapType}
          onHeatmapTypeChange={onHeatmapTypeChange}
          players={players}
          selectedPlayerId={selectedHeatmapPlayerId}
          onSelectedPlayerChange={onSelectedHeatmapPlayerChange}
        />
        {visualizationMode === 'replay' && (
          <LayerControls
            layers={layers}
            onChange={onLayersChange}
            showBotLayers={showBotLayers}
          />
        )}
      </div>
    </section>
  )
}
