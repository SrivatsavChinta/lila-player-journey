import type { MatchPlayer } from '../types/match'
import type { HeatmapScope, VisualizationMode } from '../types/explorer'

interface VisualizationControlsProps {
  mode: VisualizationMode
  onModeChange: (mode: VisualizationMode) => void
  heatmapScope: HeatmapScope
  onHeatmapScopeChange: (scope: HeatmapScope) => void
  players: MatchPlayer[]
  selectedPlayerId: string
  onSelectedPlayerChange: (playerId: string) => void
}

function ModeButton({
  label,
  active,
  onClick,
}: {
  label: string
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex-1 rounded-md border px-3 py-2 text-sm font-medium transition ${
        active
          ? 'border-blue-500 bg-blue-600 text-white'
          : 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
      }`}
    >
      {label}
    </button>
  )
}

export default function VisualizationControls({
  mode,
  onModeChange,
  heatmapScope,
  onHeatmapScopeChange,
  players,
  selectedPlayerId,
  onSelectedPlayerChange,
}: VisualizationControlsProps) {
  return (
    <div className="space-y-3">
      <h3 className="text-xs font-medium uppercase tracking-wide text-slate-500">
        Visualization
      </h3>

      <div className="flex gap-2">
        <ModeButton
          label="Replay"
          active={mode === 'replay'}
          onClick={() => onModeChange('replay')}
        />
        <ModeButton
          label="Heatmap"
          active={mode === 'heatmap'}
          onClick={() => onModeChange('heatmap')}
        />
      </div>

      {mode === 'heatmap' && (
        <div className="space-y-3 border-t border-slate-800 pt-3">
          <div className="space-y-2">
            <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Heatmap Scope
            </span>
            <div className="flex gap-2">
              <ModeButton
                label="All Players"
                active={heatmapScope === 'all'}
                onClick={() => onHeatmapScopeChange('all')}
              />
              <ModeButton
                label="Selected Player"
                active={heatmapScope === 'selected'}
                onClick={() => onHeatmapScopeChange('selected')}
              />
            </div>
          </div>

          {heatmapScope === 'selected' && (
            <label className="flex flex-col gap-1 text-sm text-slate-300">
              <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Player
              </span>
              <select
                value={selectedPlayerId}
                onChange={(event) => onSelectedPlayerChange(event.target.value)}
                className="rounded-md border border-slate-700 bg-slate-800 px-2 py-1 text-sm text-slate-100 focus:border-slate-500 focus:outline-none"
              >
                {players.map((player) => (
                  <option key={player.userId} value={player.userId}>
                    {player.userId} ({player.type})
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="inline-block h-3 w-8 rounded-sm bg-gradient-to-r from-blue-500/60 via-yellow-400/80 to-red-500/90" />
            <span>Low → High density</span>
          </div>
        </div>
      )}
    </div>
  )
}
