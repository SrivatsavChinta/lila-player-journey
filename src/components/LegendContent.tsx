import { JOURNEY_COLORS } from '../constants/colors'
import type { GameplayEventType } from '../constants/eventColors'
import { getEventDisplayLabel } from '../constants/eventLabels'
import EventTypeIcon from './EventTypeIcon'

export interface LegendContentProps {
  eventTypes?: string[]
  showHumanPath?: boolean
  showBotPath?: boolean
  compact?: boolean
}

interface LegendItemProps {
  color: string
  label: string
  variant?: 'line' | 'circle'
  compact?: boolean
}

function LegendItem({
  color,
  label,
  variant = 'line',
  compact = false,
}: LegendItemProps) {
  const textClass = compact ? 'text-[11px] text-slate-200' : 'text-sm text-slate-300'

  return (
    <div className={`flex items-center ${compact ? 'gap-1.5' : 'gap-2'}`}>
      {variant === 'line' ? (
        <span
          className={`rounded ${compact ? 'h-0.5 w-4' : 'h-0.5 w-6'}`}
          style={{ backgroundColor: color }}
        />
      ) : (
        <span
          className={`rounded-full ${compact ? 'h-2 w-2' : 'h-3 w-3'}`}
          style={{ backgroundColor: color }}
        />
      )}
      <span className={textClass}>{label}</span>
    </div>
  )
}

export function LegendContent({
  eventTypes = [],
  showHumanPath = true,
  showBotPath = true,
  compact = false,
}: LegendContentProps) {
  const showJourneyLegend = showHumanPath || showBotPath
  const itemSpacing = compact ? 'space-y-1.5' : 'space-y-3'
  const eventSpacing = compact ? 'space-y-1.5' : 'space-y-2'

  return (
    <div className={itemSpacing}>
      {showJourneyLegend && (
        <>
          {showHumanPath && (
            <LegendItem
              color={JOURNEY_COLORS.humanPath}
              label="Human Path"
              compact={compact}
            />
          )}
          {showBotPath && (
            <LegendItem
              color={JOURNEY_COLORS.botPath}
              label="Bot Path"
              compact={compact}
            />
          )}
          <LegendItem
            color={JOURNEY_COLORS.startMarker}
            label="Start"
            variant="circle"
            compact={compact}
          />
          <LegendItem
            color={JOURNEY_COLORS.endMarker}
            label="End"
            variant="circle"
            compact={compact}
          />
        </>
      )}

      {eventTypes.length > 0 && (
        <div
          className={`${showJourneyLegend ? 'border-t border-white/10 pt-2' : ''} ${eventSpacing}`}
        >
          {eventTypes.map((eventType) => (
            <div
              key={eventType}
              className={`flex items-center ${compact ? 'gap-1.5' : 'gap-2'}`}
            >
              <EventTypeIcon
                eventType={eventType as GameplayEventType}
                size={compact ? 'sm' : 'md'}
              />
              <span className={compact ? 'text-[11px] text-slate-200' : 'text-sm text-slate-300'}>
                {getEventDisplayLabel(eventType)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
