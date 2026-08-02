import {
  formatPlaybackTime,
} from '../utils/matchTimeline'
import {
  PLAYBACK_SPEEDS,
  type PlaybackSpeed,
} from '../hooks/usePlayback'
import EventTimelineMarkers from './EventTimelineMarkers'

interface TimelineEventMarker {
  id: string
  eventType: string
  playbackTimeMs: number
}

interface TimelineControlsProps {
  currentTime: number
  duration: number
  playing: boolean
  playbackSpeed: PlaybackSpeed
  onToggle: () => void
  onSeek: (time: number) => void
  onSpeedChange: (speed: PlaybackSpeed) => void
  timelineEvents?: TimelineEventMarker[]
  selectedEventId?: string | null
  onTimelineEventClick?: (eventId: string) => void
}

export default function TimelineControls({
  currentTime,
  duration,
  playing,
  playbackSpeed,
  onToggle,
  onSeek,
  onSpeedChange,
  timelineEvents = [],
  selectedEventId = null,
  onTimelineEventClick,
}: TimelineControlsProps) {
  return (
    <section className="rounded-lg border border-slate-800 bg-slate-900 p-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={onToggle}
          disabled={duration <= 0}
          className="rounded-md border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-100 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {playing ? 'Pause' : 'Play'}
        </button>

        <div className="flex flex-1 flex-col gap-2">
          <EventTimelineMarkers
            events={timelineEvents}
            duration={duration}
            selectedEventId={selectedEventId}
            onEventClick={(eventId) => onTimelineEventClick?.(eventId)}
          />
          <input
            type="range"
            min={0}
            max={duration}
            step="any"
            value={currentTime}
            disabled={duration <= 0}
            onChange={(event) => onSeek(Number(event.target.value))}
            className="w-full accent-blue-500"
          />
          <div className="text-center text-sm text-slate-400">
            {formatPlaybackTime(currentTime)} / {formatPlaybackTime(duration)}
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm text-slate-300">
          <span className="text-slate-500">Speed</span>
          <select
            value={playbackSpeed}
            disabled={duration <= 0}
            onChange={(event) =>
              onSpeedChange(Number(event.target.value) as PlaybackSpeed)
            }
            className="rounded-md border border-slate-700 bg-slate-800 px-2 py-1 text-sm text-slate-100 focus:border-slate-500 focus:outline-none"
          >
            {PLAYBACK_SPEEDS.map((speed) => (
              <option key={speed} value={speed}>
                {speed}×
              </option>
            ))}
          </select>
        </label>
      </div>
    </section>
  )
}
