import { getEventDisplayLabel } from '../constants/eventLabels'
import type { MatchGameplayEvent } from '../types/eventAnalytics'
import { formatPlaybackTime } from '../utils/matchTimeline'

interface EventDetailsPanelProps {
  event: MatchGameplayEvent | null
  onClose: () => void
}

export default function EventDetailsPanel({
  event,
  onClose,
}: EventDetailsPanelProps) {
  if (!event) {
    return null
  }

  return (
    <section className="rounded-lg border border-slate-800 bg-slate-900 p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
          Event Details
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="text-xs text-slate-500 transition hover:text-slate-300"
        >
          Close
        </button>
      </div>
      <dl className="space-y-2 text-sm">
        <div>
          <dt className="text-slate-500">Event Type</dt>
          <dd>{getEventDisplayLabel(event.eventType)}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Timestamp</dt>
          <dd className="font-mono text-xs">{event.timestamp}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Playback Time</dt>
          <dd>{formatPlaybackTime(event.playbackTimeMs)}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Player</dt>
          <dd>
            <span className="font-mono text-xs">{event.playerId}</span>
            <span className="ml-2 text-slate-500">({event.playerType})</span>
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Coordinates</dt>
          <dd className="font-mono text-xs">
            x: {event.x.toFixed(2)}, y: {event.y.toFixed(2)}, z:{' '}
            {event.z.toFixed(2)}
          </dd>
        </div>
      </dl>
    </section>
  )
}
