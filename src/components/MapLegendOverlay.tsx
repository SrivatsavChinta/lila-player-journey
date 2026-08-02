import { useEffect, useState } from 'react'
import { LegendContent, type LegendContentProps } from './LegendContent'

function InfoIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </svg>
  )
}

export default function MapLegendOverlay(props: LegendContentProps) {
  const [expanded, setExpanded] = useState(false)

  useEffect(() => {
    if (!expanded) {
      return
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setExpanded(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [expanded])

  const toggle = () => setExpanded((value) => !value)

  return (
    <div className="pointer-events-none absolute top-4 right-4 z-10">
      <div className="pointer-events-auto">
        {expanded ? (
          <div className="w-[170px] rounded-xl border border-white/10 bg-slate-950/80 p-2.5 shadow-lg backdrop-blur-md">
            <button
              type="button"
              onClick={toggle}
              aria-expanded="true"
              className="mb-2 flex w-full items-center gap-1.5 rounded-md px-1 py-0.5 text-left text-xs font-medium text-slate-100 transition hover:bg-white/5 focus:outline-none focus-visible:ring-1 focus-visible:ring-blue-400"
            >
              <InfoIcon />
              Legend
            </button>
            <LegendContent {...props} compact />
          </div>
        ) : (
          <button
            type="button"
            onClick={toggle}
            aria-expanded="false"
            className="flex items-center gap-1.5 rounded-full border border-white/10 bg-slate-950/75 px-2.5 py-1 text-[11px] font-medium text-slate-100 shadow-md backdrop-blur-md transition hover:bg-slate-950/90 focus:outline-none focus-visible:ring-1 focus-visible:ring-blue-400"
          >
            <InfoIcon />
            Legend
          </button>
        )}
      </div>
    </div>
  )
}
