import { MINIMAP_SIZE, type MapConfig } from '../constants/maps'

export interface PixelCoordinate {
  pixelX: number
  pixelY: number
}

/**
 * Convert world (x, z) coordinates to minimap pixel coordinates.
 *
 * Formula from player_data/README.md:
 *   u = (x - origin_x) / scale
 *   v = (z - origin_z) / scale
 *   pixel_x = u * 1024
 *   pixel_y = (1 - v) * 1024
 */
export function worldToPixel(
  x: number,
  z: number,
  map: MapConfig,
): PixelCoordinate {
  const u = (x - map.originX) / map.scale
  const v = (z - map.originZ) / map.scale

  return {
    pixelX: u * MINIMAP_SIZE,
    pixelY: (1 - v) * MINIMAP_SIZE,
  }
}

export function isInsideMinimap(pixelX: number, pixelY: number): boolean {
  return (
    pixelX >= 0 &&
    pixelX <= MINIMAP_SIZE &&
    pixelY >= 0 &&
    pixelY <= MINIMAP_SIZE
  )
}
