import {
  EVENT_ICON_SIZES,
  getEventIconDefinition,
  getEventIconHalfSize,
  getEventIconPrimitives,
  getEventIconStrokeWidth,
  OUTLINE_COLOR,
  type EventIconSize,
} from '../constants/eventIcons'
import type { GameplayEventType } from '../constants/eventColors'

interface EventTypeIconProps {
  eventType: GameplayEventType | string
  size?: EventIconSize
  className?: string
}

export default function EventTypeIcon({
  eventType,
  size = 'md',
  className = '',
}: EventTypeIconProps) {
  const definition = getEventIconDefinition(eventType)
  const pixelSize = EVENT_ICON_SIZES[size]
  const halfSize = getEventIconHalfSize(size)
  const strokeWidth = getEventIconStrokeWidth(size)

  if (!definition) {
    return (
      <svg
        width={pixelSize}
        height={pixelSize}
        viewBox={`${-halfSize} ${-halfSize} ${halfSize * 2} ${halfSize * 2}`}
        aria-hidden="true"
        className={`shrink-0 ${className}`}
      >
        <circle r={halfSize - 1} fill="#94a3b8" />
      </svg>
    )
  }

  const { color, filled, strokeOutline } = definition
  const primitives = getEventIconPrimitives(definition, halfSize)

  return (
    <svg
      width={pixelSize}
      height={pixelSize}
      viewBox={`${-halfSize} ${-halfSize} ${halfSize * 2} ${halfSize * 2}`}
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {primitives.map((primitive, index) => {
        if (primitive.kind === 'line') {
          return (
            <line
              key={index}
              x1={primitive.x1}
              y1={primitive.y1}
              x2={primitive.x2}
              y2={primitive.y2}
              stroke={color}
              strokeWidth={strokeWidth}
            />
          )
        }

        if (primitive.kind === 'polygon') {
          const points = []
          for (let pointIndex = 0; pointIndex < primitive.points.length; pointIndex += 2) {
            points.push(
              `${primitive.points[pointIndex]},${primitive.points[pointIndex + 1]}`,
            )
          }

          return (
            <polygon
              key={index}
              points={points.join(' ')}
              fill={filled ? color : 'none'}
              stroke={strokeOutline ? OUTLINE_COLOR : color}
              strokeWidth={strokeOutline ? 1 : strokeWidth}
              opacity={filled ? 0.95 : 1}
            />
          )
        }

        return (
          <circle
            key={index}
            r={primitive.radius}
            fill={filled ? color : 'none'}
            stroke={strokeOutline ? OUTLINE_COLOR : color}
            strokeWidth={strokeOutline ? 1 : strokeWidth}
            opacity={filled ? 0.95 : 1}
          />
        )
      })}
    </svg>
  )
}
