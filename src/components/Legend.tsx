import { JOURNEY_COLORS } from '../constants/colors'

interface LegendItemProps {
  color: string
  label: string
  variant?: 'line' | 'circle'
}

function LegendItem({ color, label, variant = 'line' }: LegendItemProps) {
  return (
    <div className="flex items-center gap-2">
      {variant === 'line' ? (
        <span className="h-0.5 w-6 rounded" style={{ backgroundColor: color }} />
      ) : (
        <span
          className="h-3 w-3 rounded-full"
          style={{ backgroundColor: color }}
        />
      )}
      <span className="text-sm text-slate-300">{label}</span>
    </div>
  )
}

export default function Legend() {
  return (
    <aside className="w-full shrink-0 rounded-lg border border-slate-800 bg-slate-900 p-4 lg:w-48">
      <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-400">
        Legend
      </h2>
      <div className="space-y-3">
        <LegendItem color={JOURNEY_COLORS.humanPath} label="Human Path" />
        <LegendItem color={JOURNEY_COLORS.botPath} label="Bot Path" />
        <LegendItem
          color={JOURNEY_COLORS.startMarker}
          label="Start"
          variant="circle"
        />
        <LegendItem
          color={JOURNEY_COLORS.endMarker}
          label="End"
          variant="circle"
        />
      </div>
    </aside>
  )
}
