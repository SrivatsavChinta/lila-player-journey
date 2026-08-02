import { MINIMAP_SIZE, type MapConfig } from '../constants/maps'
import type { MatchData } from '../types/match'
import { isInsideMinimap, worldToPixel } from './coordinateMapper'
import { getMovementEvents } from './playerJourney'

/** Fixed grid resolution for density aggregation (64×64 cells on the 1024px map). */
export const HEATMAP_GRID_SIZE = 64

export interface HeatmapPoint {
  pixelX: number
  pixelY: number
}

export interface HeatmapGrid {
  size: number
  counts: Uint32Array
  maxCount: number
}

/** Collect movement-event pixel coordinates for all or one player. */
export function collectHeatmapPoints(
  match: MatchData,
  mapConfig: MapConfig,
  playerId: string | null,
): HeatmapPoint[] {
  const players =
    playerId === null
      ? match.players
      : match.players.filter((player) => player.userId === playerId)

  const points: HeatmapPoint[] = []

  for (const player of players) {
    for (const event of getMovementEvents(player)) {
      const { pixelX, pixelY } = worldToPixel(event.x, event.z, mapConfig)
      if (isInsideMinimap(pixelX, pixelY)) {
        points.push({ pixelX, pixelY })
      }
    }
  }

  return points
}

/** Aggregate pixel points into a fixed-size density grid. */
export function buildHeatmapGrid(
  points: HeatmapPoint[],
  gridSize: number = HEATMAP_GRID_SIZE,
  mapSize: number = MINIMAP_SIZE,
): HeatmapGrid {
  const counts = new Uint32Array(gridSize * gridSize)
  const cellSize = mapSize / gridSize

  for (const point of points) {
    const col = Math.min(gridSize - 1, Math.floor(point.pixelX / cellSize))
    const row = Math.min(gridSize - 1, Math.floor(point.pixelY / cellSize))
    counts[row * gridSize + col] += 1
  }

  let maxCount = 0
  for (const count of counts) {
    if (count > maxCount) {
      maxCount = count
    }
  }

  return { size: gridSize, counts, maxCount }
}

/** Map normalized density [0, 1] to an RGBA colour (low → high intensity). */
export function densityToRgba(t: number): [number, number, number, number] {
  if (t <= 0) {
    return [0, 0, 0, 0]
  }

  const clamped = Math.min(1, t)

  if (clamped < 0.5) {
    const u = clamped / 0.5
    return [
      Math.round(30 + u * 40),
      Math.round(80 + u * 120),
      Math.round(200 - u * 80),
      Math.round(60 + u * 80),
    ]
  }

  const u = (clamped - 0.5) / 0.5
  return [
    Math.round(70 + u * 185),
    Math.round(200 - u * 170),
    Math.round(120 - u * 120),
    Math.round(140 + u * 100),
  ]
}

/** Render a density grid onto a canvas sized to the minimap. */
export function renderHeatmapCanvas(
  grid: HeatmapGrid,
  mapSize: number = MINIMAP_SIZE,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = mapSize
  canvas.height = mapSize

  const ctx = canvas.getContext('2d')
  if (!ctx || grid.maxCount === 0) {
    return canvas
  }

  const cellPixelSize = mapSize / grid.size

  for (let row = 0; row < grid.size; row++) {
    for (let col = 0; col < grid.size; col++) {
      const count = grid.counts[row * grid.size + col]
      if (count === 0) {
        continue
      }

      const normalized = count / grid.maxCount
      const [r, g, b, a] = densityToRgba(normalized)
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${a / 255})`
      ctx.fillRect(
        col * cellPixelSize,
        row * cellPixelSize,
        cellPixelSize,
        cellPixelSize,
      )
    }
  }

  return canvas
}
