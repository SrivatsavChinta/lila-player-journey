import { getEventDisplayLabel } from '../constants/eventLabels'
import EventTypeIcon from './EventTypeIcon'

interface EventTimelineMarkersProps {
  events: Array<{ id: string; eventType: string; playbackTimeMs: number }>
  duration: number
  selectedEventId: string | null
  onEventClick: (eventId: string) => void
}

export default function EventTimelineMarkers({
  events,
  duration,
  selectedEventId,
  onEventClick,
}: EventTimelineMarkersProps) {
  if (duration <= 0 || events.length === 0) {
    return null
  }

  return (
    <div className="relative h-4 w-full" aria-hidden={events.length === 0}>
      {events.map((event) => {
        const leftPercent = Math.min(
          100,
          Math.max(0, (event.playbackTimeMs / duration) * 100),
        )
        const isSelected = event.id === selectedEventId

        return (
          <button
            key={event.id}
            type="button"
            title={getEventDisplayLabel(event.eventType)}
            onClick={() => onEventClick(event.id)}
            className={`absolute bottom-0 flex -translate-x-1/2 items-center justify-center transition-transform focus:outline-none focus-visible:ring-1 focus-visible:ring-blue-400 ${
              isSelected ? 'scale-125' : 'hover:scale-110'
            }`}
            style={{ left: `${leftPercent}%` }}
          >
            <EventTypeIcon eventType={event.eventType} size="sm" />
          </button>
        )
      })}
    </div>
  )
}
