import type { GameplayEventType } from './eventColors'

export type EventIconShape = 'plus' | 'x' | 'diamond' | 'circle'

export interface EventIconDefinition {
  color: string
  shape: EventIconShape
  filled?: boolean
  strokeOutline?: boolean
}

/** Single source of truth: event type → icon shape + color. */
export const EVENT_ICON_DEFINITIONS: Record<
  GameplayEventType,
  EventIconDefinition
> = {
  Kill: { color: '#ef4444', shape: 'plus' },
  Killed: { color: '#ef4444', shape: 'x' },
  BotKill: { color: '#f97316', shape: 'plus' },
  BotKilled: { color: '#f97316', shape: 'x' },
  Loot: {
    color: '#eab308',
    shape: 'diamond',
    filled: true,
    strokeOutline: true,
  },
  KilledByStorm: {
    color: '#a855f7',
    shape: 'circle',
    filled: true,
    strokeOutline: true,
  },
}

export const EVENT_ICON_SIZES = {
  sm: 10,
  md: 14,
} as const

export type EventIconSize = keyof typeof EVENT_ICON_SIZES

/** Map marker half-extent in Konva units (1024px coordinate space). */
export const MAP_EVENT_ICON_HALF_SIZE = 7

/** Stroke width at map scale; SVG scales proportionally. */
export const EVENT_ICON_STROKE_WIDTH = 2

export const OUTLINE_COLOR = '#ffffff'

export interface IconLinePrimitive {
  kind: 'line'
  x1: number
  y1: number
  x2: number
  y2: number
}

export interface IconPolygonPrimitive {
  kind: 'polygon'
  points: number[]
}

export interface IconCirclePrimitive {
  kind: 'circle'
  radius: number
}

export type IconPrimitive =
  | IconLinePrimitive
  | IconPolygonPrimitive
  | IconCirclePrimitive

export function getEventIconDefinition(
  eventType: string,
): EventIconDefinition | null {
  if (eventType in EVENT_ICON_DEFINITIONS) {
    return EVENT_ICON_DEFINITIONS[eventType as GameplayEventType]
  }
  return null
}

export function getEventIconColor(eventType: string): string {
  return getEventIconDefinition(eventType)?.color ?? '#94a3b8'
}

/** Half-extent in SVG user units (viewBox ±halfSize). */
export function getEventIconHalfSize(size: EventIconSize): number {
  const scale = EVENT_ICON_SIZES[size] / EVENT_ICON_SIZES.md
  return 5 * scale
}

export function getEventIconStrokeWidth(size: EventIconSize): number {
  const scale = EVENT_ICON_SIZES[size] / EVENT_ICON_SIZES.md
  return EVENT_ICON_STROKE_WIDTH * scale
}

/** Shared geometry for every renderer (SVG, Konva). */
export function getEventIconPrimitives(
  definition: EventIconDefinition,
  halfSize: number,
): IconPrimitive[] {
  switch (definition.shape) {
    case 'plus':
      return [
        { kind: 'line', x1: -halfSize, y1: 0, x2: halfSize, y2: 0 },
        { kind: 'line', x1: 0, y1: -halfSize, x2: 0, y2: halfSize },
      ]

    case 'x': {
      const inset = halfSize * 0.8
      return [
        { kind: 'line', x1: -inset, y1: -inset, x2: inset, y2: inset },
        { kind: 'line', x1: -inset, y1: inset, x2: inset, y2: -inset },
      ]
    }

    case 'diamond':
      return [
        {
          kind: 'polygon',
          points: [0, -halfSize, halfSize, 0, 0, halfSize, -halfSize, 0],
        },
      ]

    case 'circle':
      return [{ kind: 'circle', radius: halfSize - 1 }]
  }
}
