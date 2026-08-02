import type { LayerVisibility } from '../types/explorer'

interface LayerControlsProps {
  layers: LayerVisibility
  onChange: (layers: LayerVisibility) => void
}

interface LayerToggleProps {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
}

function LayerToggle({ label, checked, onChange }: LayerToggleProps) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-300">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-4 w-4 rounded border-slate-600 bg-slate-800 text-blue-500 focus:ring-blue-500 focus:ring-offset-slate-900"
      />
      {label}
    </label>
  )
}

export default function LayerControls({ layers, onChange }: LayerControlsProps) {
  const update = (key: keyof LayerVisibility, value: boolean) => {
    onChange({ ...layers, [key]: value })
  }

  return (
    <div className="space-y-3">
      <h3 className="text-xs font-medium uppercase tracking-wide text-slate-500">
        Replay Layers
      </h3>

      <div className="space-y-2">
        <p className="text-xs text-slate-500">Human</p>
        <LayerToggle
          label="Human Paths"
          checked={layers.showHumanPaths}
          onChange={(value) => update('showHumanPaths', value)}
        />
        <LayerToggle
          label="Human Start"
          checked={layers.showHumanStartMarkers}
          onChange={(value) => update('showHumanStartMarkers', value)}
        />
        <LayerToggle
          label="Human End"
          checked={layers.showHumanEndMarkers}
          onChange={(value) => update('showHumanEndMarkers', value)}
        />
      </div>

      <div className="space-y-2">
        <p className="text-xs text-slate-500">Bot</p>
        <LayerToggle
          label="Bot Paths"
          checked={layers.showBotPaths}
          onChange={(value) => update('showBotPaths', value)}
        />
        <LayerToggle
          label="Bot Start"
          checked={layers.showBotStartMarkers}
          onChange={(value) => update('showBotStartMarkers', value)}
        />
        <LayerToggle
          label="Bot End"
          checked={layers.showBotEndMarkers}
          onChange={(value) => update('showBotEndMarkers', value)}
        />
      </div>

      <div className="space-y-2 border-t border-slate-800 pt-3">
        <LayerToggle
          label="Gameplay Events"
          checked={layers.showGameplayEvents}
          onChange={(value) => update('showGameplayEvents', value)}
        />
      </div>
    </div>
  )
}
