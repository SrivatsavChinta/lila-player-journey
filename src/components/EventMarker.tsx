import { Circle, Group, Line } from 'react-konva'
import type { GameplayEventType } from '../constants/eventColors'
import {
  EVENT_ICON_STROKE_WIDTH,
  getEventIconDefinition,
  getEventIconPrimitives,
  MAP_EVENT_ICON_HALF_SIZE,
  OUTLINE_COLOR,
} from '../constants/eventIcons'

interface EventMarkerProps {
  eventType: GameplayEventType
  x: number
  y: number
  selected?: boolean
  onClick?: () => void
}

const HIT_RADIUS = 10

function renderMapIcon(eventType: GameplayEventType, halfSize: number) {
  const definition = getEventIconDefinition(eventType)
  if (!definition) {
    return null
  }

  const { color, filled, strokeOutline } = definition
  const strokeWidth = EVENT_ICON_STROKE_WIDTH
  const primitives = getEventIconPrimitives(definition, halfSize)

  return primitives.map((primitive, index) => {
    if (primitive.kind === 'line') {
      return (
        <Line
          key={index}
          points={[primitive.x1, primitive.y1, primitive.x2, primitive.y2]}
          stroke={color}
          strokeWidth={strokeWidth}
        />
      )
    }

    if (primitive.kind === 'polygon') {
      return (
        <Line
          key={index}
          points={primitive.points}
          closed
          fill={filled ? color : undefined}
          stroke={strokeOutline ? OUTLINE_COLOR : color}
          strokeWidth={strokeOutline ? 1 : strokeWidth}
          opacity={filled ? 0.95 : 1}
        />
      )
    }

    return (
      <Circle
        key={index}
        radius={primitive.radius}
        fill={filled ? color : undefined}
        stroke={strokeOutline ? OUTLINE_COLOR : color}
        strokeWidth={strokeOutline ? 1 : strokeWidth}
        opacity={filled ? 0.95 : 1}
      />
    )
  })
}

export default function EventMarker({
  eventType,
  x,
  y,
  selected = false,
  onClick,
}: EventMarkerProps) {
  const size = MAP_EVENT_ICON_HALF_SIZE

  return (
    <Group x={x} y={y} onClick={onClick} onTap={onClick}>
      <Circle radius={HIT_RADIUS} fill="transparent" />

      <Circle radius={size + 1.5} fill="#0f172a" opacity={0.55} />

      {selected && (
        <Circle
          radius={size + 4}
          stroke="#ffffff"
          strokeWidth={1.5}
          dash={[3, 2]}
        />
      )}

      {renderMapIcon(eventType, size)}
    </Group>
  )
}
