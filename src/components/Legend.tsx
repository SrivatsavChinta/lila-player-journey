import { JOURNEY_COLORS } from '../constants/colors'
import {
  EVENT_COLORS,
  GAMEPLAY_EVENT_TYPES,
  type GameplayEventType,
} from '../constants/eventColors'

interface LegendItemProps {
  color: string
  label: string
  variant?: 'line' | 'circle'
}

function LegendItem({ color, label, variant = 'line' }: LegendItemProps) {
  return (
    <div className="flex items-center gap-2">
      {variant === 'line' ? (
        <span className="h-0.5 w-6 rounded" style={{ backgroundColor: color }} />
      ) : (
        <span
          className="h-3 w-3 rounded-full"
          style={{ backgroundColor: color }}
        />
      )}
      <span className="text-sm text-slate-300">{label}</span>
    </div>
  )
}

function EventLegendIcon({ eventType }: { eventType: GameplayEventType }) {
  const color = EVENT_COLORS[eventType]

  return (
    <svg
      width="14"
      height="14"
      viewBox="-7 -7 14 14"
      aria-hidden="true"
      className="shrink-0"
    >
      {eventType === 'Kill' || eventType === 'BotKill' ? (
        <>
          <line x1="-5" y1="0" x2="5" y2="0" stroke={color} strokeWidth="2" />
          <line x1="0" y1="-5" x2="0" y2="5" stroke={color} strokeWidth="2" />
        </>
      ) : null}

      {eventType === 'Killed' || eventType === 'BotKilled' ? (
        <>
          <line x1="-4" y1="-4" x2="4" y2="4" stroke={color} strokeWidth="2" />
          <line x1="-4" y1="4" x2="4" y2="-4" stroke={color} strokeWidth="2" />
        </>
      ) : null}

      {eventType === 'Loot' ? (
        <polygon points="0,-5 5,0 0,5 -5,0" fill={color} />
      ) : null}

      {eventType === 'KilledByStorm' ? (
        <circle r="4" fill={color} />
      ) : null}
    </svg>
  )
}

const EVENT_LABELS: Record<GameplayEventType, string> = {
  Kill: 'Kill',
  Killed: 'Killed',
  BotKill: 'BotKill',
  BotKilled: 'BotKilled',
  Loot: 'Loot',
  KilledByStorm: 'KilledByStorm',
}

export default function Legend() {
  return (
    <aside className="w-full shrink-0 rounded-lg border border-slate-800 bg-slate-900 p-4 lg:w-48">
      <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-400">
        Legend
      </h2>
      <div className="space-y-3">
        <LegendItem color={JOURNEY_COLORS.humanPath} label="Human Path" />
        <LegendItem color={JOURNEY_COLORS.botPath} label="Bot Path" />
        <LegendItem
          color={JOURNEY_COLORS.startMarker}
          label="Start"
          variant="circle"
        />
        <LegendItem
          color={JOURNEY_COLORS.endMarker}
          label="End"
          variant="circle"
        />

        <div className="border-t border-slate-800 pt-3">
          {GAMEPLAY_EVENT_TYPES.map((eventType) => (
            <div key={eventType} className="mt-2 flex items-center gap-2 first:mt-0">
              <EventLegendIcon eventType={eventType} />
              <span className="text-sm text-slate-300">
                {EVENT_LABELS[eventType]}
              </span>
            </div>
          ))}
        </div>
      </div>
    </aside>
  )
}
