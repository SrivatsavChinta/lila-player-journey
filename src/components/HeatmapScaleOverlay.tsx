import {
  HEATMAP_TYPE_OPTIONS,
  type HeatmapType,
} from '../types/explorer'

interface HeatmapScaleOverlayProps {
  heatmapType: HeatmapType
}

export default function HeatmapScaleOverlay({
  heatmapType,
}: HeatmapScaleOverlayProps) {
  const title =
    HEATMAP_TYPE_OPTIONS.find((option) => option.value === heatmapType)
      ?.scaleTitle ?? '🔥 High Traffic'

  return (
    <div className="pointer-events-none absolute top-4 right-4 z-10">
      <div className="pointer-events-auto w-[200px] rounded-xl border border-white/10 bg-slate-950/80 p-2.5 shadow-lg backdrop-blur-md">
        <p className="mb-2 text-xs font-medium text-slate-100">{title}</p>
        <div className="space-y-1">
          <div className="flex justify-between text-[10px] text-slate-400">
            <span>Low</span>
            <span>High</span>
          </div>
          <div
            className="h-2 w-full rounded-full"
            style={{
              background:
                'linear-gradient(to right, #0c1c73 0%, #1260c3 18%, #19a5cd 32%, #23b955 44%, #78c83c 52%, #e1d72d 62%, #ff9b19 78%, #f54b23 90%, #dc2323 100%)',
            }}
            aria-hidden="true"
          />
        </div>
      </div>
    </div>
  )
}
