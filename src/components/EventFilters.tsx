import { getEventDisplayLabel } from '../constants/eventLabels'
import EventTypeIcon from './EventTypeIcon'

interface EventFiltersProps {
  eventTypes: string[]
  filters: Record<string, boolean>
  onChange: (filters: Record<string, boolean>) => void
}

export default function EventFilters({
  eventTypes,
  filters,
  onChange,
}: EventFiltersProps) {
  if (eventTypes.length === 0) {
    return null
  }

  const toggle = (eventType: string, enabled: boolean) => {
    onChange({ ...filters, [eventType]: enabled })
  }

  return (
    <section className="rounded-lg border border-slate-800 bg-slate-900 p-4">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-400">
        Event Filters
      </h2>
      <div className="space-y-2">
        {eventTypes.map((eventType) => (
          <label
            key={eventType}
            className="flex cursor-pointer items-center gap-2 text-sm text-slate-300"
          >
            <input
              type="checkbox"
              checked={filters[eventType] !== false}
              onChange={(event) => toggle(eventType, event.target.checked)}
              className="h-4 w-4 rounded border-slate-600 bg-slate-800 text-blue-500 focus:ring-blue-500 focus:ring-offset-slate-900"
            />
            <EventTypeIcon eventType={eventType} size="md" />
            {getEventDisplayLabel(eventType)}
          </label>
        ))}
      </div>
    </section>
  )
}
