import { Circle, Group, Line } from 'react-konva'
import {
  EVENT_COLORS,
  type GameplayEventType,
} from '../constants/eventColors'

interface EventMarkerProps {
  eventType: GameplayEventType
  x: number
  y: number
}

const STROKE_WIDTH = 2
const SIZE = 6

export default function EventMarker({ eventType, x, y }: EventMarkerProps) {
  const color = EVENT_COLORS[eventType]

  return (
    <Group x={x} y={y}>
      {eventType === 'Kill' && (
        <>
          <Line
            points={[-SIZE, 0, SIZE, 0]}
            stroke={color}
            strokeWidth={STROKE_WIDTH}
          />
          <Line
            points={[0, -SIZE, 0, SIZE]}
            stroke={color}
            strokeWidth={STROKE_WIDTH}
          />
        </>
      )}

      {eventType === 'Killed' && (
        <>
          <Line
            points={[-SIZE, -SIZE, SIZE, SIZE]}
            stroke={color}
            strokeWidth={STROKE_WIDTH}
          />
          <Line
            points={[-SIZE, SIZE, SIZE, -SIZE]}
            stroke={color}
            strokeWidth={STROKE_WIDTH}
          />
        </>
      )}

      {eventType === 'BotKill' && (
        <>
          <Line
            points={[-SIZE, 0, SIZE, 0]}
            stroke={color}
            strokeWidth={STROKE_WIDTH}
          />
          <Line
            points={[0, -SIZE, 0, SIZE]}
            stroke={color}
            strokeWidth={STROKE_WIDTH}
          />
        </>
      )}

      {eventType === 'BotKilled' && (
        <>
          <Line
            points={[-SIZE, -SIZE, SIZE, SIZE]}
            stroke={color}
            strokeWidth={STROKE_WIDTH}
          />
          <Line
            points={[-SIZE, SIZE, SIZE, -SIZE]}
            stroke={color}
            strokeWidth={STROKE_WIDTH}
          />
        </>
      )}

      {eventType === 'Loot' && (
        <Line
          points={[0, -SIZE, SIZE, 0, 0, SIZE, -SIZE, 0]}
          closed
          fill={color}
          stroke={color}
          strokeWidth={1}
        />
      )}

      {eventType === 'KilledByStorm' && (
        <Circle radius={SIZE - 1} fill={color} opacity={0.9} />
      )}
    </Group>
  )
}
