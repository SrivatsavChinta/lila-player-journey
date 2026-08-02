import { MINIMAP_SIZE, type MapConfig } from '../constants/maps'
import type { HeatmapType } from '../types/explorer'
import type { MatchData } from '../types/match'
import { isInsideMinimap, worldToPixel } from './coordinateMapper'
import { getMatchTimelineBounds, isEventVisibleAtTime } from './matchTimeline'
import { getMovementEvents } from './playerJourney'

const KILL_ZONE_EVENT_TYPES = new Set(['Kill', 'BotKill'])
const DEATH_ZONE_EVENT_TYPES = new Set(['Killed', 'BotKilled', 'KilledByStorm'])

/** Fixed grid resolution for density aggregation (64×64 cells on the 1024px map). */
export const HEATMAP_GRID_SIZE = 64

/** Gaussian sigma in grid-cell units for density smoothing. */
export const HEATMAP_GAUSSIAN_SIGMA = 2.6

/** Kernel radius derived from sigma (9×9 kernel). */
export const HEATMAP_GAUSSIAN_RADIUS = 1

/** Peak alpha for the hottest normalized cell (map stays visible underneath). */
export const HEATMAP_MAX_OPACITY = 0.6

/** Perceptual gamma applied after linear normalization (sparse → blue, peaks → red). */
export const HEATMAP_GAMMA = 0.45

/** Cell splat radius as a fraction of cell size (legacy export; rendering uses field upsampling). */
export const HEATMAP_SPLAT_RADIUS_FACTOR = 0.78

/** Full-resolution blur radius applied after upsampling (rendering only). */
export const HEATMAP_RENDER_BLUR_PX = 6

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
  { t: 0.04, r: 8, g: 18, b: 80, a: 0.03 },
  { t: 0.08, r: 12, g: 28, b: 115, a: 0.08 },
  { t: 0.14, r: 15, g: 55, b: 160, a: 0.12 },
  { t: 0.2, r: 18, g: 85, b: 195, a: 0.18 },
  { t: 0.26, r: 22, g: 130, b: 200, a: 0.24 },
  { t: 0.32, r: 25, g: 165, b: 205, a: 0.3 },
  { t: 0.38, r: 30, g: 178, b: 145, a: 0.35 },
  { t: 0.44, r: 35, g: 185, b: 85, a: 0.4 },
  { t: 0.5, r: 120, g: 200, b: 60, a: 0.44 },
  { t: 0.56, r: 225, g: 215, b: 45, a: 0.48 },
  { t: 0.62, r: 240, g: 185, b: 35, a: 0.52 },
  { t: 0.68, r: 255, g: 155, b: 25, a: 0.55 },
  { t: 0.75, r: 250, g: 115, b: 30, a: 0.58 },
  { t: 0.82, r: 245, g: 75, b: 35, a: 0.62 },
  { t: 0.91, r: 232, g: 52, b: 34, a: 0.64 },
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

function collectGameplayHeatmapPoints(
  match: MatchData,
  mapConfig: MapConfig,
  playerId: string | null,
  eventTypes: Set<string>,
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
    for (const event of player.events) {
      if (!eventTypes.has(event.event)) {
        continue
      }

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

/** Collect heatmap points for the selected analysis type. */
export function collectHeatmapPointsByType(
  match: MatchData,
  mapConfig: MapConfig,
  playerId: string | null,
  heatmapType: HeatmapType,
  playbackEndTime?: number,
): HeatmapPoint[] {
  switch (heatmapType) {
    case 'traffic':
      return collectHeatmapPoints(match, mapConfig, playerId, playbackEndTime)
    case 'killZones':
      return collectGameplayHeatmapPoints(
        match,
        mapConfig,
        playerId,
        KILL_ZONE_EVENT_TYPES,
        playbackEndTime,
      )
    case 'deathZones':
      return collectGameplayHeatmapPoints(
        match,
        mapConfig,
        playerId,
        DEATH_ZONE_EVENT_TYPES,
        playbackEndTime,
      )
  }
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

function sampleSmoothedBilinear(
  smoothed: Float64Array,
  gridSize: number,
  gridX: number,
  gridY: number,
): number {
  const x0 = Math.floor(gridX)
  const y0 = Math.floor(gridY)
  const x1 = Math.min(gridSize - 1, x0 + 1)
  const y1 = Math.min(gridSize - 1, y0 + 1)
  const tx = gridX - x0
  const ty = gridY - y0

  const v00 = smoothed[y0 * gridSize + x0]
  const v10 = smoothed[y0 * gridSize + x1]
  const v01 = smoothed[y1 * gridSize + x0]
  const v11 = smoothed[y1 * gridSize + x1]

  return (
    (1 - tx) * (1 - ty) * v00 +
    tx * (1 - ty) * v10 +
    (1 - tx) * ty * v01 +
    tx * ty * v11
  )
}

/** Upsample the smoothed grid to map resolution with bilinear interpolation. */
function upsampleDensityField(
  smoothed: Float64Array,
  gridSize: number,
  mapSize: number,
): Float32Array {
  const field = new Float32Array(mapSize * mapSize)
  const gridSpan = gridSize - 1

  for (let pixelY = 0; pixelY < mapSize; pixelY++) {
    const gridY = (pixelY / (mapSize - 1)) * gridSpan
    for (let pixelX = 0; pixelX < mapSize; pixelX++) {
      const gridX = (pixelX / (mapSize - 1)) * gridSpan
      field[pixelY * mapSize + pixelX] = sampleSmoothedBilinear(
        smoothed,
        gridSize,
        gridX,
        gridY,
      )
    }
  }

  return field
}

function writeGrayscaleDensityCanvas(
  canvas: HTMLCanvasElement,
  field: Float32Array,
  mapSize: number,
  globalMaxDensity: number,
): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    return
  }

  const imageData = ctx.createImageData(mapSize, mapSize)
  const pixels = imageData.data

  for (let index = 0; index < field.length; index++) {
    const linear = field[index] / globalMaxDensity
    const byte = linear <= 0 ? 0 : Math.min(255, Math.round(linear * 255))
    const offset = index * 4
    pixels[offset] = byte
    pixels[offset + 1] = byte
    pixels[offset + 2] = byte
    pixels[offset + 3] = 255
  }

  ctx.putImageData(imageData, 0, 0)
}

function applyBlurredGrayscale(
  source: HTMLCanvasElement,
  mapSize: number,
): HTMLCanvasElement {
  const blurred = document.createElement('canvas')
  blurred.width = mapSize
  blurred.height = mapSize

  const ctx = blurred.getContext('2d')
  if (!ctx) {
    return source
  }

  ctx.filter = `blur(${HEATMAP_RENDER_BLUR_PX}px)`
  ctx.drawImage(source, 0, 0)
  ctx.filter = 'none'

  return blurred
}

function colorizeDensityField(
  ctx: CanvasRenderingContext2D,
  blurredGrayscale: HTMLCanvasElement,
  mapSize: number,
): void {
  const blurCtx = blurredGrayscale.getContext('2d')
  if (!blurCtx) {
    return
  }

  const source = blurCtx.getImageData(0, 0, mapSize, mapSize)
  const output = ctx.createImageData(mapSize, mapSize)
  const src = source.data
  const dst = output.data

  for (let index = 0; index < mapSize * mapSize; index++) {
    const linear = src[index * 4] / 255
    const offset = index * 4

    if (linear <= 0) {
      dst[offset + 3] = 0
      continue
    }

    const display = applyDisplayGamma(linear)
    const [r, g, b, a] = intensityToRgba(display)
    dst[offset] = r
    dst[offset + 1] = g
    dst[offset + 2] = b
    dst[offset + 3] = a
  }

  ctx.putImageData(output, 0, 0)
}

/**
 * Render a density heatmap from grid counts:
 * grid counts → Gaussian smooth → upsample → blur → colorize.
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

  const densityField = upsampleDensityField(smoothed, grid.size, mapSize)

  const grayscaleCanvas = document.createElement('canvas')
  grayscaleCanvas.width = mapSize
  grayscaleCanvas.height = mapSize
  writeGrayscaleDensityCanvas(
    grayscaleCanvas,
    densityField,
    mapSize,
    globalMaxDensity,
  )

  const blurredGrayscale = applyBlurredGrayscale(grayscaleCanvas, mapSize)
  colorizeDensityField(ctx, blurredGrayscale, mapSize)

  return canvas
}
