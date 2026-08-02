import LayerControls from './LayerControls'
import MapSelector from './MapSelector'
import MatchSelector from './MatchSelector'
import type { LayerVisibility } from '../types/explorer'

interface ControlPanelProps {
  maps: string[]
  selectedMap: string
  onMapChange: (mapId: string) => void
  matches: string[]
  selectedMatchId: string
  onMatchChange: (matchId: string) => void
  layers: LayerVisibility
  onLayersChange: (layers: LayerVisibility) => void
}

export default function ControlPanel({
  maps,
  selectedMap,
  onMapChange,
  matches,
  selectedMatchId,
  onMatchChange,
  layers,
  onLayersChange,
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
        <MatchSelector
          matches={matches}
          selectedMatchId={selectedMatchId}
          onMatchChange={onMatchChange}
        />
        <LayerControls layers={layers} onChange={onLayersChange} />
      </div>
    </section>
  )
}
