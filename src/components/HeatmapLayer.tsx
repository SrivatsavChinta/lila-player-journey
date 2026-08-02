import { useMemo } from 'react'
import { Image } from 'react-konva'
import { MINIMAP_SIZE } from '../constants/maps'
import { renderHeatmapCanvas, type HeatmapGrid } from '../utils/heatmap'

interface HeatmapLayerProps {
  grid: HeatmapGrid
}

export default function HeatmapLayer({ grid }: HeatmapLayerProps) {
  const canvas = useMemo(() => renderHeatmapCanvas(grid), [grid])

  if (grid.maxCount === 0) {
    return null
  }

  return (
    <Image
      image={canvas}
      width={MINIMAP_SIZE}
      height={MINIMAP_SIZE}
      listening={false}
    />
  )
}
