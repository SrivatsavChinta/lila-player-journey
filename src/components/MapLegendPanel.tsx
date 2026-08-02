import { LegendContent, type LegendContentProps } from './LegendContent'

export default function MapLegendPanel(props: LegendContentProps) {
  return (
    <section className="rounded-lg border border-slate-800 bg-slate-900 p-4">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-400">
        Legend
      </h2>
      <LegendContent {...props} />
    </section>
  )
}
