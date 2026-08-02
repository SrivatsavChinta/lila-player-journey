import { LegendContent, type LegendContentProps } from './LegendContent'

export default function MapLegendOverlay(props: LegendContentProps) {
  return (
    <div className="pointer-events-none absolute top-4 right-4 z-10">
      <div className="pointer-events-auto w-[170px] rounded-xl border border-white/10 bg-slate-950/80 p-2.5 shadow-lg backdrop-blur-md">
        <p className="mb-2 px-1 py-0.5 text-xs font-medium text-slate-100">
          Legend
        </p>
        <LegendContent {...props} compact />
      </div>
    </div>
  )
}
