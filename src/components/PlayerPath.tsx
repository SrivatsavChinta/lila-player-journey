import { Circle, Line, Rect } from 'react-konva'
import type { PixelCoordinate } from '../utils/coordinateMapper'

export type JourneyMarkerShape = 'circle' | 'square'

interface PlayerPathProps {
  points: PixelCoordinate[]
  pathColor: string
  startColor: string
  endColor: string
  showPath: boolean
  showStartMarker: boolean
  showEndMarker: boolean
  markerShape?: JourneyMarkerShape
}

const MARKER_RADIUS = 5
const MARKER_SIZE = MARKER_RADIUS * 2

function JourneyMarker({
  shape,
  x,
  y,
  fill,
}: {
  shape: JourneyMarkerShape
  x: number
  y: number
  fill: string
}) {
  if (shape === 'square') {
    return (
      <Rect
        x={x - MARKER_RADIUS}
        y={y - MARKER_RADIUS}
        width={MARKER_SIZE}
        height={MARKER_SIZE}
        fill={fill}
        stroke="#0f172a"
        strokeWidth={1}
      />
    )
  }

  return (
    <Circle
      x={x}
      y={y}
      radius={MARKER_RADIUS}
      fill={fill}
      stroke="#0f172a"
      strokeWidth={1}
    />
  )
}

export default function PlayerPath({
  points,
  pathColor,
  startColor,
  endColor,
  showPath,
  showStartMarker,
  showEndMarker,
  markerShape = 'circle',
}: PlayerPathProps) {
  if (points.length === 0) {
    return null
  }

  const linePoints = points.flatMap((point) => [point.pixelX, point.pixelY])
  const start = points[0]
  const end = points[points.length - 1]

  return (
    <>
      {showPath && points.length >= 2 && (
        <Line
          points={linePoints}
          stroke={pathColor}
          strokeWidth={2}
          lineJoin="round"
          lineCap="round"
          opacity={0.85}
        />
      )}
      {showStartMarker && (
        <JourneyMarker
          shape={markerShape}
          x={start.pixelX}
          y={start.pixelY}
          fill={startColor}
        />
      )}
      {showEndMarker && points.length >= 2 && (
        <JourneyMarker
          shape={markerShape}
          x={end.pixelX}
          y={end.pixelY}
          fill={endColor}
        />
      )}
    </>
  )
}
