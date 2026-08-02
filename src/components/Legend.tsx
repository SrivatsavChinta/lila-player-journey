import { LegendContent, type LegendContentProps } from './LegendContent'

export default function Legend(props: LegendContentProps) {
  return (
    <aside className="w-full shrink-0 rounded-lg border border-slate-800 bg-slate-900 p-4 lg:w-48">
      <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-400">
        Legend
      </h2>
      <LegendContent {...props} />
    </aside>
  )
}

export type { LegendContentProps }
