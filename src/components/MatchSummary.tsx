import { compareEventDisplayLabels, getEventDisplayLabel } from '../constants/eventLabels'
import type { MatchSummaryData } from '../types/eventAnalytics'
import { formatPlaybackTime } from '../utils/matchTimeline'

interface MatchSummaryProps {
  summary: MatchSummaryData
}

export default function MatchSummary({ summary }: MatchSummaryProps) {
  const sortedEventTypes = Object.entries(summary.eventCountsByType).sort(
    ([left], [right]) => compareEventDisplayLabels(left, right),
  )

  const hasBotInteractionEvents =
    (summary.eventCountsByType.BotKill ?? 0) > 0 ||
    (summary.eventCountsByType.BotKilled ?? 0) > 0

  const showBotInteractionNote =
    summary.botCount === 0 && hasBotInteractionEvents

  return (
    <section className="rounded-lg border border-slate-800 bg-slate-900 p-4">
      <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-400">
        Match Summary
      </h2>
      <dl className="space-y-3 text-sm">
        <div>
          <dt className="text-slate-500">Players</dt>
          <dd>
            {summary.playerCount}{' '}
            <span className="text-slate-500">
              ({summary.humanCount} Human, {summary.botCount} Bots)
            </span>
          </dd>
          {showBotInteractionNote && (
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
              Bot interactions detected.
              <br />
              Bots are represented as gameplay events.
              <br />
              No bot movement is available.
            </p>
          )}
        </div>
        <div>
          <dt className="text-slate-500">Match Duration</dt>
          <dd>{formatPlaybackTime(summary.durationMs)}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Movement Events</dt>
          <dd>{summary.movementEventCount}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Gameplay Events</dt>
          <dd>{summary.gameplayEventCount}</dd>
        </div>
        {sortedEventTypes.length > 0 && (
          <div>
            <dt className="mb-1 text-slate-500">Events by Type</dt>
            <dd>
              <ul className="space-y-1">
                {sortedEventTypes.map(([eventType, count]) => (
                  <li
                    key={eventType}
                    className="flex justify-between text-slate-300"
                  >
                    <span>{getEventDisplayLabel(eventType)}</span>
                    <span className="font-mono text-slate-400">{count}</span>
                  </li>
                ))}
              </ul>
            </dd>
          </div>
        )}
      </dl>
    </section>
  )
}
