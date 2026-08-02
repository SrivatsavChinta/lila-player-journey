import {
  HEATMAP_TYPE_OPTIONS,
  type HeatmapType,
} from '../types/explorer'

interface HeatmapScalePanelProps {
  heatmapType: HeatmapType
}

const HEATMAP_GRADIENT =
  'linear-gradient(to right, #0c1c73 0%, #1260c3 18%, #19a5cd 32%, #23b955 44%, #78c83c 52%, #e1d72d 62%, #ff9b19 78%, #f54b23 90%, #dc2323 100%)'

export default function HeatmapScalePanel({
  heatmapType,
}: HeatmapScalePanelProps) {
  const title =
    HEATMAP_TYPE_OPTIONS.find((option) => option.value === heatmapType)
      ?.scaleTitle ?? '🔥 High Traffic'

  return (
    <section className="rounded-lg border border-slate-800 bg-slate-900 p-4">
      <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
        {title}
      </h2>
      <div className="flex items-center gap-2">
        <span className="shrink-0 text-xs text-slate-500">Low</span>
        <div
          className="h-2 min-w-0 flex-1 rounded-full"
          style={{ background: HEATMAP_GRADIENT }}
          aria-hidden="true"
        />
        <span className="shrink-0 text-xs text-slate-500">High</span>
      </div>
    </section>
  )
}
