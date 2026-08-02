import {
  HEATMAP_TYPE_OPTIONS,
  type HeatmapType,
} from '../types/explorer'

interface HeatmapScaleOverlayProps {
  heatmapType: HeatmapType
}

const HEATMAP_GRADIENT =
  'linear-gradient(to right, #0c1c73 0%, #1260c3 18%, #19a5cd 32%, #23b955 44%, #78c83c 52%, #e1d72d 62%, #ff9b19 78%, #f54b23 90%, #dc2323 100%)'

export default function HeatmapScaleOverlay({
  heatmapType,
}: HeatmapScaleOverlayProps) {
  const title =
    HEATMAP_TYPE_OPTIONS.find((option) => option.value === heatmapType)
      ?.scaleTitle ?? '🔥 High Traffic'

  return (
    <div className="pointer-events-none absolute top-3 right-3 z-10 xl:hidden">
      <div className="pointer-events-auto w-[130px] rounded-lg border border-white/10 bg-slate-950/85 px-2 py-1.5 shadow-md backdrop-blur-sm">
        <p className="mb-1 text-[9px] font-semibold uppercase tracking-wide text-slate-200">
          {title}
        </p>
        <div className="flex items-center gap-1">
          <span className="shrink-0 text-[8px] text-slate-500">Low</span>
          <div
            className="h-1.5 min-w-0 flex-1 rounded-full"
            style={{ background: HEATMAP_GRADIENT }}
            aria-hidden="true"
          />
          <span className="shrink-0 text-[8px] text-slate-500">High</span>
        </div>
      </div>
    </div>
  )
}
