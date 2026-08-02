# Architecture

Technical documentation for the Lila Player Journey Explorer.

---

## System Overview

The application is a client-side analytics dashboard. All match data is preprocessed offline and served as static JSON. The browser fetches match files on demand, transforms world coordinates to minimap pixels, and renders visualization layers with React Konva.

```
Parquet (player_data/)
        ↓
Processed JSON (public/data/)
        ↓
Parser / Type Models (src/types/)
        ↓
Replay & Event Models (src/utils/)
        ↓
Coordinate Mapping (src/utils/coordinateMapper.ts)
        ↓
Rendering (Konva via src/components/)
        ↓
Explorer UI (src/pages/ExplorerPage.tsx)
```

There is no server-side runtime. Preprocessing runs once via Python; the deployed site reads JSON over HTTP.

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           player_data/ (Parquet)                        │
│   1,243 files · 796 matches · 339 players · 8 event types · 3 maps      │
└─────────────────────────────────┬───────────────────────────────────────┘
                                  │  scripts/process_dataset.py
                                  ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                         public/data/ (JSON)                             │
│   metadata.json · maps.json · match-index.json · matches/*.json         │
└─────────────────────────────────┬───────────────────────────────────────┘
                                  │  fetch()
                                  ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                          useExplorerData()                              │
│   Loads indexes; ExplorerPage fetches individual match JSON on select   │
└─────────────────────────────────┬───────────────────────────────────────┘
                                  │
          ┌───────────────────────┼───────────────────────┐
          ▼                       ▼                       ▼
┌──────────────────┐  ┌──────────────────┐  ┌──────────────────────────┐
│ matchTimeline.ts │  │ matchEvent       │  │ heatmap.ts               │
│ Timeline bounds  │  │ Analytics.ts     │  │ Point collection         │
│ Playback filter  │  │ Gameplay events  │  │ Grid + Gaussian smooth   │
└────────┬─────────┘  └────────┬─────────┘  └────────────┬─────────────┘
         │                     │                           │
         └──────────────┬──────┴───────────────────────────┘
                        │  worldToPixel() via coordinateMapper.ts
                        ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                            MapCanvas (Konva)                            │
│   Minimap Image · PlayerPath · EventMarkers · HeatmapLayer              │
└─────────────────────────────────┬───────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                         ExplorerPage UI                                 │
│   ControlPanel · TimelineControls · EventList · MatchSummary · Overlays │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## Data Model

### Match

A match is the unit of analysis. One JSON file per match:

```typescript
interface MatchData {
  matchId: string
  map: string
  players: MatchPlayer[]
}
```

Matches are reconstructed during preprocessing by grouping all parquet files that share the same `match_id`. Events within each player are sorted chronologically.

### Players

```typescript
interface MatchPlayer {
  userId: string
  type: 'human' | 'bot'
  events: MatchEvent[]
}
```

Player type is determined at preprocessing time: UUID `user_id` values are humans; numeric IDs are bots. Participant counts in the Match Summary are computed exclusively from `match.players.length` and type filters on that array.

### Movement Events

Movement events drive path rendering and traffic heatmaps:

| Player Type | Primary Event | Fallback |
|-------------|---------------|----------|
| Human | `Position` | — |
| Bot | `BotPosition` | `Position` |

Extracted by `getMovementEvents()` in `src/utils/playerJourney.ts`.

### Gameplay Events

Six event types are treated as gameplay events (excluding movement):

`Kill`, `Killed`, `BotKill`, `BotKilled`, `Loot`, `KilledByStorm`

Identified by `isGameplayEvent()` in `src/utils/gameplayEvents.ts`. Enriched into `MatchGameplayEvent` objects with playback time, pixel coordinates, and player metadata by `collectMatchGameplayEvents()`.

### Timeline

Timeline bounds are derived from the earliest and latest event timestamp across all players:

```typescript
interface MatchTimelineBounds {
  startMs: number   // epoch ms of first event
  endMs: number     // epoch ms of last event
  duration: number  // endMs - startMs
}
```

Playback time is relative: `playbackTimeMs = eventTimestampMs - startMs`. The `usePlayback` hook manages `currentTime` in this relative coordinate space (0 to `duration`).

### Heatmap

Heatmaps operate on collected pixel points, aggregated into a fixed grid:

```typescript
interface HeatmapGrid {
  size: number        // 64 (HEATMAP_GRID_SIZE)
  counts: Uint32Array // size × size density counts
  maxCount: number    // peak cell count before smoothing
}
```

Three heatmap types route to different event sources via `collectHeatmapPointsByType()`:

| Type | Source Events |
|------|---------------|
| `traffic` | Movement events (`Position`, `BotPosition`) |
| `killZones` | `Kill`, `BotKill` |
| `deathZones` | `Killed`, `BotKilled`, `KilledByStorm` |

---

## Coordinate Mapping

World coordinates from telemetry are converted to minimap pixel space using per-map calibration constants in `src/constants/maps.ts`:

```
u = (x - originX) / scale
v = (z - originZ) / scale
pixelX = u × 1024
pixelY = (1 - v) × 1024
```

The Y-axis is flipped because image coordinates originate at the top-left. The world `y` column (elevation) is not used for 2D plotting.

### Why calibration is required

Each map has a different world coordinate extent and alignment relative to its minimap image. Without per-map `origin` and `scale` values, plotted paths would not align with terrain features on the 1024×1024 minimap.

| Map | Scale | Origin X | Origin Z |
|-----|-------|----------|----------|
| AmbroseValley | 900 | -370 | -473 |
| GrandRift | 581 | -290 | -290 |
| Lockdown | 1000 | -500 | -500 |

### Validation tooling

`CoordinateValidationPage` (not wired in `App.tsx` by default) loads a fixed match, plots the first human player's `Position` events as red dots on the minimap, and reports how many points fall inside the 1024×1024 bounds. `PlayerJourneyPage` provides a similar debug view with coordinate range statistics.

Both pages use the same `worldToPixel()` and `isInsideMinimap()` functions as the Explorer.

---

## Replay Engine

Replay state is managed by `usePlayback(durationMs)`:

| State | Description |
|-------|-------------|
| `currentTime` | Relative playback position in milliseconds (0 → duration) |
| `playing` | Whether animation is active |
| `playbackSpeed` | Multiplier: 0.5, 1, 2, or 4 |

Animation uses `requestAnimationFrame`. Each frame advances `currentTime` by `elapsedMs × playbackSpeed`. Playback pauses automatically at the end of the timeline.

### Filtering

At each `currentTime`, visible data is computed in `ExplorerPage` via memoized selectors:

- **Movement paths** — `filterEventsForPlayback()` returns events with `eventMs - startMs ≤ currentTime`. The first event is always included at time zero so spawn markers appear immediately.
- **Gameplay markers** — `isEventVisibleAtTime()` applies the same cutoff.
- **Event list** — filtered by type (`filterEventsByType()`) and highlighted at the current playback time.

### Path rendering

`PlayerPath` renders Konva `Line` segments from accumulated pixel coordinates. Start markers (green circle/square) and end markers (red circle/square) are placed at the first and last visible points. Layer visibility toggles control human/bot paths and markers independently.

### Marker rendering

`EventMarkers` renders clickable Konva shapes for each visible gameplay event. Icons use shared geometry definitions from `src/constants/eventIcons.ts`. Clicking a marker selects the event and seeks the timeline to its playback time.

### Timeline synchronization

`TimelineControls` binds the seek slider to `currentTime`. `EventTimelineMarkers` renders event dots along the scrubber track. Clicking an event in the list, on the map, or on the timeline all call `seek(event.playbackTimeMs)` to keep views synchronized.

---

## Heatmap Engine

Heatmap generation is a multi-stage pipeline in `src/utils/heatmap.ts`.

### 1. Point collection

`collectHeatmapPointsByType()` gathers pixel coordinates:

- Filters by player scope (`null` = all players, or a specific `userId`)
- Filters by playback time when `currentTime` is provided (only events up to the current scrub position)
- Discards out-of-bounds points via `isInsideMinimap()`

### 2. Grid generation

`buildHeatmapGrid()` bins points into a 64×64 grid over the 1024×1024 map. Each point increments its cell counter.

### 3. Gaussian smoothing

`gaussianSmoothGrid()` applies separable convolution with σ = 2.6 (9×9 kernel). Smoothing operates on the numeric grid, not on canvas pixels, producing continuous density fields from sparse point data.

### 4. Density normalization

The smoothed grid is upsampled to 1024×1024 via bilinear interpolation (`upsampleDensityField()`). Each pixel value is divided by the global maximum density to produce a linear [0, 1] range.

### 5. Gamma correction

`applyDisplayGamma()` raises normalized values to the power of 0.45 (`HEATMAP_GAMMA`), expanding mid-range values so low-density areas remain visible while peaks saturate toward red.

### 6. Gradient mapping

`intensityToRgba()` maps gamma-corrected intensity through 17 color stops from transparent blue through cyan, green, yellow, orange, to red. Peak opacity is capped at 0.6 (`HEATMAP_MAX_OPACITY`) so the minimap remains visible underneath.

### 7. Canvas rendering

`renderHeatmapCanvas()` executes the full pipeline:

```
grid counts → Gaussian smooth → upsample → grayscale canvas → blur (6px) → colorize
```

The resulting canvas is displayed as a Konva `Image` by `HeatmapLayer`, memoized on grid changes.

### Scope and playback

- **All Players** — `playerId = null`; points collected from every player in the match
- **Selected Player** — `playerId` set to the chosen player's `userId`
- **Animated playback** — `currentTime` passed as `playbackEndTime`; only events up to the scrub position contribute to density

---

## Rendering Pipeline

```
Match JSON
    ↓
getMapConfig(map) → MapConfig
    ↓
worldToPixel(x, z, mapConfig) → pixel coordinates
    ↓
┌─────────────────────────────────┬──────────────────────────────────┐
│ Replay mode                     │ Heatmap mode                     │
│ filterEventsForPlayback()       │ collectHeatmapPointsByType()     │
│ collectMatchGameplayEvents()    │ buildHeatmapGrid()               │
│ PlayerPath + EventMarkers       │ renderHeatmapCanvas()            │
└─────────────────────────────────┴──────────────────────────────────┘
    ↓
MapCanvas (Konva Stage at 1024 logical pixels, scaled to container)
    ↓
UI overlays (MapLegendOverlay / HeatmapScaleOverlay)
```

`MapCanvas` maintains a 1024×1024 logical coordinate system. A `ResizeObserver` scales the Konva stage to fit the container while preserving a 1:1 aspect ratio. On desktop layouts, the map area is height-constrained so the timeline remains visible without scrolling.

---

## UI Architecture

### ExplorerPage

Central orchestrator. Manages selected map, match, visualization mode, layer visibility, heatmap settings, event filters, and selected event state. Computes memoized journey paths, gameplay markers, and heatmap grids from match data and playback state.

### ControlPanel

Composes `MapSelector`, `MatchSelector`, `VisualizationControls`, and `LayerControls`. Sidebar width is 370px on desktop.

### MapCanvas

Responsive Konva stage with minimap background image. Accepts child layers (paths, markers, heatmap).

### TimelineControls

Play/pause button, event timeline markers, seek slider, elapsed/total time display, and speed selector.

### HeatmapLayer

Memoized Konva `Image` from `renderHeatmapCanvas()`. Non-interactive (`listening={false}`).

### MapLegendOverlay / HeatmapScaleOverlay

Glass-style overlays in the top-right corner of the map. Replay mode shows path and event type legend (context-aware). Heatmap mode shows a compact gradient scale with a type-specific title.

### MatchSummary

Sidebar panel displaying participant counts, duration, movement/gameplay event totals, and per-type breakdown.

### EventListPanel / EventDetailsPanel

Chronological event list with selection highlighting and a detail view for the selected event. Replay mode only.

### EventFilters

Per-type checkbox filters for gameplay events. Replay mode only.

### CoordinateValidationPage / PlayerJourneyPage

Development pages for coordinate validation and static full-match visualization. Not mounted in `App.tsx`; swap the import manually to use them.

---

## Design Decisions

### Replay and heatmap share playback state

Both visualization modes use the same `usePlayback` hook and `currentTime` value. This allows heatmaps to animate over time using the same timeline controls as replay, and lets users scrub to a specific moment to inspect density or paths at that point in the match.

### Heatmaps are canvas-generated

Density aggregation, smoothing, and colorization produce a raster image via the Canvas 2D API. This avoids rendering thousands of individual Konva shapes for heatmap cells and keeps the rendering cost bounded regardless of event count.

### Gaussian smoothing is used

Raw point data produces sparse, blocky 64×64 grids. Separable Gaussian convolution spreads density across neighboring cells, producing continuous heat regions that better represent movement patterns and event clusters. Additional bilinear upsampling and a 6px canvas blur further soften the final output.

### Event markers remain vector-rendered

Individual gameplay events are discrete, clickable objects. Konva vector shapes (plus, X, diamond, circle) provide sharp rendering at any zoom level and support click handlers for event selection and timeline seeking.

### Player filtering happens before aggregation

Heatmap point collection accepts an optional `playerId` and filters the player list before iterating events. This keeps aggregation logic simple and avoids collecting points that would immediately be discarded.

---

## Dataset Assumptions

Analysis of the raw data revealed two distinct patterns for bot representation:

1. **Bot participants** — Some matches include bot players in `match.players` with `type: 'bot'` and `BotPosition` movement events. These bots have full path data.
2. **Bot events without participants** — Many matches contain `BotKill` and `BotKilled` gameplay events but no bot entries in `match.players`. In these cases, bot activity is recorded only as discrete events, not as movement paths.

The Explorer handles both cases:

- **Participant counts** reflect only entries in `match.players`, not inferred bots from events.
- **Bot path layers** appear only when bot participants exist in the match (`legendContext.showBotPath`).
- **Bot-related gameplay events** (Bot Kill, Killed by Bot) render as markers regardless of whether bot participants are present.
- **Bot movement fallback** — if a bot player has no `BotPosition` events, `getMovementEvents()` falls back to `Position` events.

During preprocessing, parquet `ts` values are stored as `timestamp[ms]` but contain Unix epoch **seconds**. The preprocessing script reinterprets them accordingly before writing ISO 8601 timestamps to JSON.

---

## Performance Notes

### Memoization

`ExplorerPage` wraps expensive computations in `useMemo`:

- Timeline bounds, gameplay events, filtered events, match summary
- Journey paths and markers (replay mode)
- Heatmap grid (heatmap mode)

Dependencies include `currentTime`, so replay animation recomputes visible paths and markers each frame. Heatmap canvas regeneration occurs on time scrub, player scope change, or heatmap type change.

### Replay updates

Path and marker recomputation on each animation frame is acceptable because filtering operates on pre-parsed event arrays and coordinate conversion is lightweight. The Konva stage re-renders only changed shapes.

### Heatmap generation

The expensive step is `renderHeatmapCanvas()` — Gaussian convolution, 1024×1024 upsampling, blur, and colorization. This runs inside `useMemo` in `HeatmapLayer`, so it is skipped when the grid reference is unchanged.

### Canvas rendering

Heatmap output is a single Konva `Image` node. Map scaling is handled by the stage transform, not by regenerating the heatmap canvas on resize.

---

## Future Improvements

Realistic extensions that build on the current architecture:

- **Multi-match analytics** — aggregate heatmaps or event statistics across selected matches
- **Cluster analysis** — identify recurring path patterns or high-traffic corridors across a map
- **Export images** — download current map view (replay frame or heatmap) as PNG
- **Comparative replay** — overlay paths from multiple matches on the same map
- **Path clustering** — group similar player routes for meta-analysis
- **Live telemetry** — replace static JSON fetch with a streaming ingestion pipeline

These are not current limitations — the Explorer is complete for single-match analysis of the preprocessed dataset.
