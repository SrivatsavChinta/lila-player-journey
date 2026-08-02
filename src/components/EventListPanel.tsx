import { useEffect, useRef, useState } from 'react'
import { getEventDisplayLabel } from '../constants/eventLabels'
import type { MatchGameplayEvent } from '../types/eventAnalytics'
import { formatPlaybackTime } from '../utils/matchTimeline'
import EventTypeIcon from './EventTypeIcon'

interface EventListPanelProps {
  events: MatchGameplayEvent[]
  currentTime: number
  selectedEventId: string | null
  onEventSelect: (event: MatchGameplayEvent) => void
}

export default function EventListPanel({
  events,
  currentTime,
  selectedEventId,
  onEventSelect,
}: EventListPanelProps) {
  const [expanded, setExpanded] = useState(false)
  const selectedItemRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    if (!expanded || !selectedEventId) {
      return
    }

    selectedItemRef.current?.scrollIntoView({
      block: 'nearest',
      behavior: 'smooth',
    })
  }, [expanded, selectedEventId, currentTime])

  const toggle = () => setExpanded((value) => !value)

  const handleHeaderKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      toggle()
    }
  }

  return (
    <section className="rounded-lg border border-slate-800 bg-slate-900">
      <button
        type="button"
        onClick={toggle}
        onKeyDown={handleHeaderKeyDown}
        aria-expanded={expanded}
        className="flex w-full items-center gap-2 px-4 py-3 text-left text-sm font-medium text-slate-200 transition hover:bg-slate-800/50 focus:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-blue-400"
      >
        <span className="text-slate-500">{expanded ? '▼' : '▶'}</span>
        <span>Event List ({events.length})</span>
      </button>

      <div
        className={`overflow-hidden transition-[max-height,opacity] duration-300 ease-in-out ${
          expanded ? 'max-h-60 opacity-100' : 'max-h-0 opacity-0'
        }`}
      >
        <div className="max-h-60 overflow-y-auto border-t border-slate-800 px-2 py-2">
          {events.length === 0 ? (
            <p className="px-2 py-3 text-sm text-slate-500">
              No events match the current filters.
            </p>
          ) : (
            <ul className="space-y-0.5">
              {events.map((event) => {
                const isSelected = event.id === selectedEventId
                const isPast = event.playbackTimeMs <= currentTime

                return (
                  <li key={event.id}>
                    <button
                      ref={isSelected ? selectedItemRef : undefined}
                      type="button"
                      onClick={() => onEventSelect(event)}
                      className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition ${
                        isSelected
                          ? 'bg-slate-800 ring-1 ring-blue-500'
                          : 'hover:bg-slate-800/60'
                      } ${isPast ? 'text-slate-200' : 'text-slate-500'}`}
                    >
                      <span className="shrink-0 font-mono text-xs text-slate-400">
                        {formatPlaybackTime(event.playbackTimeMs)}
                      </span>
                      <EventTypeIcon eventType={event.eventType} size="sm" />
                      <span className="truncate">
                        {getEventDisplayLabel(event.eventType)}
                      </span>
                      <span className="ml-auto truncate font-mono text-xs text-slate-500">
                        {event.playerId}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}
