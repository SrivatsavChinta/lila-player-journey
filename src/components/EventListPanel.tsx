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
  if (events.length === 0) {
    return (
      <section className="rounded-lg border border-slate-800 bg-slate-900 p-4">
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-400">
          Event List
        </h2>
        <p className="text-sm text-slate-500">No gameplay events in this match.</p>
      </section>
    )
  }

  return (
    <section className="rounded-lg border border-slate-800 bg-slate-900 p-4">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-400">
        Event List
      </h2>
      <ul className="max-h-64 space-y-1 overflow-y-auto pr-1">
        {events.map((event) => {
          const isSelected = event.id === selectedEventId
          const isPast = event.playbackTimeMs <= currentTime

          return (
            <li key={event.id}>
              <button
                type="button"
                onClick={() => onEventSelect(event)}
                className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition ${
                  isSelected
                    ? 'bg-slate-800 ring-1 ring-blue-500'
                    : 'hover:bg-slate-800/60'
                } ${isPast ? 'text-slate-200' : 'text-slate-500'}`}
              >
                <EventTypeIcon eventType={event.eventType} size="md" />
                <span className="shrink-0 font-mono text-xs text-slate-400">
                  {formatPlaybackTime(event.playbackTimeMs)}
                </span>
                <span className="truncate">{getEventDisplayLabel(event.eventType)}</span>
                <span className="ml-auto truncate font-mono text-xs text-slate-500">
                  {event.playerId}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
