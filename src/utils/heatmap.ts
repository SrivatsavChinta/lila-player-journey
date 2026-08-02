import { MINIMAP_SIZE, type MapConfig } from '../constants/maps'
import type { MatchData } from '../types/match'
import { isInsideMinimap, worldToPixel } from './coordinateMapper'
import { getMatchTimelineBounds, isEventVisibleAtTime } from './matchTimeline'
import { getMovementEvents } from './playerJourney'

/** Fixed grid resolution for density aggregation (64×64 cells on the 1024px map). */
export const HEATMAP_GRID_SIZE = 64

/** Gaussian sigma in grid-cell units for density smoothing. */
export const HEATMAP_GAUSSIAN_SIGMA = 2.8

/** Kernel radius derived from sigma (9×9 kernel). */
export const HEATMAP_GAUSSIAN_RADIUS = 3

/** Peak alpha for the hottest normalized cell (map stays visible underneath). */
export const HEATMAP_MAX_OPACITY = 0.6

/** Perceptual gamma applied after linear normalization (sparse → blue, peaks → red). */
export const HEATMAP_GAMMA = 0.45

/** Cell splat radius as a fraction of cell size (feathers grid edges). */
export const HEATMAP_SPLAT_RADIUS_FACTOR = 0.78

export interface HeatmapPoint {
  pixelX: number
  pixelY: number
}

export interface HeatmapGrid {
  size: number
  counts: Uint32Array
  maxCount: number
}

interface ColorStop {
  t: number
  r: number
  g: number
  b: number
  a: number
}

/** Continuous transparent → deep blue → cyan → green → yellow → orange → red. */
const INTENSITY_COLOR_STOPS: ColorStop[] = [
  { t: 0, r: 0, g: 0, b: 0, a: 0 },
  { t: 0.08, r: 12, g: 28, b: 115, a: 0.1 },
  { t: 0.2, r: 18, g: 85, b: 195, a: 0.2 },
  { t: 0.32, r: 25, g: 165, b: 205, a: 0.3 },
  { t: 0.44, r: 35, g: 185, b: 85, a: 0.4 },
  { t: 0.56, r: 225, g: 215, b: 45, a: 0.5 },
  { t: 0.68, r: 255, g: 155, b: 25, a: 0.58 },
  { t: 0.82, r: 245, g: 75, b: 35, a: 0.66 },
  { t: 1, r: 220, g: 35, b: 35, a: HEATMAP_MAX_OPACITY },
]

/** Collect movement-event pixel coordinates for all or one player. */
export function collectHeatmapPoints(
  match: MatchData,
  mapConfig: MapConfig,
  playerId: string | null,
  playbackEndTime?: number,
): HeatmapPoint[] {
  const players =
    playerId === null
      ? match.players
      : match.players.filter((player) => player.userId === playerId)

  const timelineStartMs =
    playbackEndTime !== undefined
      ? getMatchTimelineBounds(match).startMs
      : undefined

  const points: HeatmapPoint[] = []

  for (const player of players) {
    for (const event of getMovementEvents(player)) {
      if (playbackEndTime !== undefined) {
        if (
          playbackEndTime <= 0 ||
          !isEventVisibleAtTime(
            event.timestamp,
            timelineStartMs!,
            playbackEndTime,
          )
        ) {
          continue
        }
      }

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

/** Map normalized density [0, 1] to RGBA via the heat gradient. */
export function intensityToRgba(normalized: number): [number, number, number, number] {
  if (normalized <= 0) {
    return [0, 0, 0, 0]
  }

  const t = Math.min(1, normalized)

  for (let index = 1; index < INTENSITY_COLOR_STOPS.length; index++) {
    const upper = INTENSITY_COLOR_STOPS[index]
    const lower = INTENSITY_COLOR_STOPS[index - 1]

    if (t <= upper.t) {
      const range = upper.t - lower.t
      const u = range === 0 ? 1 : (t - lower.t) / range
      return [
        Math.round(lower.r + (upper.r - lower.r) * u),
        Math.round(lower.g + (upper.g - lower.g) * u),
        Math.round(lower.b + (upper.b - lower.b) * u),
        Math.round((lower.a + (upper.a - lower.a) * u) * 255),
      ]
    }
  }

  const peak = INTENSITY_COLOR_STOPS[INTENSITY_COLOR_STOPS.length - 1]
  return [peak.r, peak.g, peak.b, Math.round(peak.a * 255)]
}

/** Build a normalized 1-D Gaussian kernel. */
export function createGaussianKernel1D(
  radius: number,
  sigma: number,
): Float64Array {
  const kernel = new Float64Array(radius * 2 + 1)
  const sigmaSq = sigma * sigma
  let sum = 0

  for (let index = -radius; index <= radius; index++) {
    const weight = Math.exp(-(index * index) / (2 * sigmaSq))
    kernel[index + radius] = weight
    sum += weight
  }

  for (let index = 0; index < kernel.length; index++) {
    kernel[index] /= sum
  }

  return kernel
}

/** Separable Gaussian convolution on the density grid (numeric, not canvas). */
export function gaussianSmoothGrid(
  counts: Uint32Array,
  gridSize: number,
  sigma: number = HEATMAP_GAUSSIAN_SIGMA,
  radius: number = HEATMAP_GAUSSIAN_RADIUS,
): Float64Array {
  const kernel = createGaussianKernel1D(radius, sigma)
  const source = Float64Array.from(counts)
  const temp = new Float64Array(gridSize * gridSize)
  const smoothed = new Float64Array(gridSize * gridSize)

  for (let row = 0; row < gridSize; row++) {
    for (let col = 0; col < gridSize; col++) {
      let sum = 0
      for (let offset = -radius; offset <= radius; offset++) {
        const sampleCol = Math.min(gridSize - 1, Math.max(0, col + offset))
        sum += source[row * gridSize + sampleCol] * kernel[offset + radius]
      }
      temp[row * gridSize + col] = sum
    }
  }

  for (let row = 0; row < gridSize; row++) {
    for (let col = 0; col < gridSize; col++) {
      let sum = 0
      for (let offset = -radius; offset <= radius; offset++) {
        const sampleRow = Math.min(gridSize - 1, Math.max(0, row + offset))
        sum += temp[sampleRow * gridSize + col] * kernel[offset + radius]
      }
      smoothed[row * gridSize + col] = sum
    }
  }

  return smoothed
}

function findGlobalMaxDensity(smoothed: Float64Array): number {
  let maxDensity = 0
  for (const value of smoothed) {
    if (value > maxDensity) {
      maxDensity = value
    }
  }
  return maxDensity
}

/** Apply perceptual gamma after linear density normalization. */
export function applyDisplayGamma(normalized: number): number {
  if (normalized <= 0) {
    return 0
  }
  return Math.pow(Math.min(1, normalized), HEATMAP_GAMMA)
}

function renderSmoothedCells(
  ctx: CanvasRenderingContext2D,
  smoothed: Float64Array,
  gridSize: number,
  globalMaxDensity: number,
  cellPixelSize: number,
): void {
  const splatRadius = cellPixelSize * HEATMAP_SPLAT_RADIUS_FACTOR

  for (let row = 0; row < gridSize; row++) {
    for (let col = 0; col < gridSize; col++) {
      const density = smoothed[row * gridSize + col]
      if (density <= 0) {
        continue
      }

      const linear = density / globalMaxDensity
      const display = applyDisplayGamma(linear)
      const [r, g, b, a] = intensityToRgba(display)
      if (a === 0) {
        continue
      }

      const centerX = (col + 0.5) * cellPixelSize
      const centerY = (row + 0.5) * cellPixelSize
      const alpha = a / 255
      const gradient = ctx.createRadialGradient(
        centerX,
        centerY,
        0,
        centerX,
        centerY,
        splatRadius,
      )
      gradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${alpha})`)
      gradient.addColorStop(0.3, `rgba(${r}, ${g}, ${b}, ${alpha * 0.75})`)
      gradient.addColorStop(0.6, `rgba(${r}, ${g}, ${b}, ${alpha * 0.35})`)
      gradient.addColorStop(0.85, `rgba(${r}, ${g}, ${b}, ${alpha * 0.1})`)
      gradient.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`)

      ctx.fillStyle = gradient
      ctx.beginPath()
      ctx.arc(centerX, centerY, splatRadius, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

/**
 * Render a density heatmap from grid counts:
 * grid counts → Gaussian smooth → global normalize → colored cell splats.
 */
export function renderHeatmapCanvas(
  grid: HeatmapGrid,
  mapSize: number = MINIMAP_SIZE,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = mapSize
  canvas.height = mapSize

  if (grid.maxCount === 0) {
    return canvas
  }

  const ctx = canvas.getContext('2d')
  if (!ctx) {
    return canvas
  }

  const smoothed = gaussianSmoothGrid(grid.counts, grid.size)
  const globalMaxDensity = findGlobalMaxDensity(smoothed)
  if (globalMaxDensity === 0) {
    return canvas
  }

  const cellPixelSize = mapSize / grid.size
  renderSmoothedCells(ctx, smoothed, grid.size, globalMaxDensity, cellPixelSize)

  return canvas
}
