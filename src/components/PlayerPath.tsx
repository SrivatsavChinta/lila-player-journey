import { Circle, Line } from 'react-konva'
import type { PixelCoordinate } from '../utils/coordinateMapper'

interface PlayerPathProps {
  points: PixelCoordinate[]
  pathColor: string
  startColor: string
  endColor: string
}

export default function PlayerPath({
  points,
  pathColor,
  startColor,
  endColor,
}: PlayerPathProps) {
  if (points.length === 0) {
    return null
  }

  const linePoints = points.flatMap((point) => [point.pixelX, point.pixelY])
  const start = points[0]
  const end = points[points.length - 1]

  return (
    <>
      <Line
        points={linePoints}
        stroke={pathColor}
        strokeWidth={2}
        lineJoin="round"
        lineCap="round"
        opacity={0.85}
      />
      <Circle
        x={start.pixelX}
        y={start.pixelY}
        radius={5}
        fill={startColor}
        stroke="#0f172a"
        strokeWidth={1}
      />
      <Circle
        x={end.pixelX}
        y={end.pixelY}
        radius={5}
        fill={endColor}
        stroke="#0f172a"
        strokeWidth={1}
      />
    </>
  )
}
