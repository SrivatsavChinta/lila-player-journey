/**
 * Map configuration — single source of truth.
 * Values from player_data/README.md (Maps & Minimaps section).
 */

export const MINIMAP_SIZE = 1024

export interface MapConfig {
  mapId: string
  minimapPath: string
  originX: number
  originZ: number
  scale: number
}

export const MAPS: Record<string, MapConfig> = {
  AmbroseValley: {
    mapId: 'AmbroseValley',
    minimapPath: '/minimaps/AmbroseValley_Minimap.png',
    originX: -370,
    originZ: -473,
    scale: 900,
  },
  GrandRift: {
    mapId: 'GrandRift',
    minimapPath: '/minimaps/GrandRift_Minimap.png',
    originX: -290,
    originZ: -290,
    scale: 581,
  },
  Lockdown: {
    mapId: 'Lockdown',
    minimapPath: '/minimaps/Lockdown_Minimap.jpg',
    originX: -500,
    originZ: -500,
    scale: 1000,
  },
}

export function getMapConfig(mapId: string): MapConfig {
  const config = MAPS[mapId]
  if (!config) {
    throw new Error(`Unknown map: ${mapId}`)
  }
  return config
}
