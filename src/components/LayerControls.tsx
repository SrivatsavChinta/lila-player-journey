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
    <div className="space-y-2">
      <h3 className="text-xs font-medium uppercase tracking-wide text-slate-500">
        Layers
      </h3>
      <LayerToggle
        label="Show Human Paths"
        checked={layers.showHumanPaths}
        onChange={(value) => update('showHumanPaths', value)}
      />
      <LayerToggle
        label="Show Bot Paths"
        checked={layers.showBotPaths}
        onChange={(value) => update('showBotPaths', value)}
      />
      <LayerToggle
        label="Show Start Markers"
        checked={layers.showStartMarkers}
        onChange={(value) => update('showStartMarkers', value)}
      />
      <LayerToggle
        label="Show End Markers"
        checked={layers.showEndMarkers}
        onChange={(value) => update('showEndMarkers', value)}
      />
      <LayerToggle
        label="Show Gameplay Events"
        checked={layers.showGameplayEvents}
        onChange={(value) => update('showGameplayEvents', value)}
      />
    </div>
  )
}
