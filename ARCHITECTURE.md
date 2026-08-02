# Architecture

Technical documentation for the Lila Player Journey Explorer.

---

## Technology Choices

| Technology | Why it was chosen |
|------------|-------------------|
| React + TypeScript | Component-based UI with strong type safety for match and event models |
| Vite | Fast development server and lightweight production builds |
| React Konva | Efficient rendering of player paths, event markers, and heatmap overlays on a canvas |
| Tailwind CSS | Rapid development of a responsive analytics dashboard with consistent styling |
| Python preprocessing | Converts parquet into lightweight static JSON, allowing the deployed application to remain entirely client-side |

---

## System Overview

The application is a client-side analytics dashboard. All match data is preprocessed offline and served as static JSON. The browser fetches index files and individual match files on demand, transforms world coordinates to minimap pixels, and renders visualization layers with React Konva.

Parquet is converted before deployment rather than at runtime. The browser downloads only JSON — never raw parquet — which keeps the deployment fully static (Vercel), avoids a backend, and produces a smaller client bundle with faster initial loading. Match JSON is fetched lazily when a user selects a match.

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

There is no server-side runtime. Preprocessing runs via `scripts/process_dataset.py`; the deployed site reads JSON over HTTP.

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
│   metadata.json · maps.json · match-index.json · match-dates.json       │
│   matches/*.json                                                        │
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

A match is the unit of analysis — one JSON file per match, reconstructed during preprocessing by grouping parquet files that share the same `match_id`:

```typescript
interface MatchData {
  matchId: string
  map: string
  players: MatchPlayer[]
}
```

### Players

```typescript
interface MatchPlayer {
  userId: string
  type: 'human' | 'bot'
  events: MatchEvent[]
}
```

Player type is determined at preprocessing time: UUID `user_id` values are humans; numeric IDs are bots.

### Movement and Gameplay Events

| Category | Events | Used for |
|----------|--------|----------|
| Movement | `Position`, `BotPosition` | Path rendering, traffic heatmaps |
| Gameplay | `Kill`, `Killed`, `BotKill`, `BotKilled`, `Loot`, `KilledByStorm` | Map markers, kill/death heatmaps, analytics |

Movement events are extracted by `getMovementEvents()` (`src/utils/playerJourney.ts`). Gameplay events are identified by `isGameplayEvent()` and enriched with playback time and pixel coordinates by `collectMatchGameplayEvents()`.

### Timeline

Timeline bounds span the earliest to latest event timestamp across all players. Playback time is relative: `playbackTimeMs = eventTimestampMs - startMs`. The `usePlayback` hook manages `currentTime` from 0 to `duration`.

### Heatmap

Points are aggregated into a 64×64 density grid (`HeatmapGrid`), then smoothed and colorized. Three types route to different event sources via `collectHeatmapPointsByType()`: traffic (movement), kill zones (`Kill`, `BotKill`), death zones (`Killed`, `BotKilled`, `KilledByStorm`).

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

## Visualization and Rendering

All visualizations share a single pipeline through `MapCanvas`, which maintains a 1024×1024 logical coordinate system scaled to the container via `ResizeObserver`.

```
Match JSON → worldToPixel() → mode-specific processing → Konva layers → UI overlays
```

### Replay

`usePlayback` drives animation via `requestAnimationFrame` at speeds of 0.5×–4×. At each `currentTime`, `filterEventsForPlayback()` and `isEventVisibleAtTime()` determine visible movement and gameplay events. `PlayerPath` renders Konva line segments with start/end markers; `EventMarkers` renders clickable vector icons. Clicking a marker, timeline dot, or list entry calls `seek()` to keep all views synchronized.

### Heatmap

`collectHeatmapPointsByType()` gathers pixel coordinates filtered by player scope and playback time, then `buildHeatmapGrid()` bins them into a 64×64 grid. `renderHeatmapCanvas()` applies Gaussian smoothing (σ = 2.6), bilinear upsampling to 1024×1024, gamma correction (0.45), gradient colorization, and a 6px blur. The result is a single Konva `Image` via `HeatmapLayer`, memoized on grid changes.

### UI overlays

`MapLegendOverlay` (replay) and `HeatmapScaleOverlay` (heatmap) are glass-style HTML overlays in the map corner. `ExplorerPage` orchestrates all state — map/date/match selection, visualization mode, layer toggles, event filters, and memoized path/marker/heatmap computations.

Key UI components: `ControlPanel` (map, date, match selectors), `TimelineControls`, `MatchSummary`, `EventListPanel`, `EventDetailsPanel`, `EventFilters`.

---

## Major Tradeoffs

| Decision | Benefit | Tradeoff |
|----------|---------|----------|
| **Offline preprocessing** — parquet converted to static JSON before deployment | Lightweight client, static hosting, faster loading, no backend required | New parquet data requires rerunning the preprocessing pipeline before redeployment |
| **Shared playback timeline** — replay, timeline, event analytics, and heatmaps share one `usePlayback` state | All visualizations stay synchronized; new modes reuse the same playback engine | Replay and heatmaps cannot have independent playback timelines |
| **Gaussian-smoothed heatmaps** — aggregate events into a density grid, then apply Gaussian smoothing | Smooth, readable hotspot visualizations without noticeable grid artifacts | Very fine-grained spatial precision is intentionally softened to improve readability |
| **Canvas-rendered heatmaps** — density output is a single raster `Image` node | Rendering cost stays bounded regardless of event count | Heatmap cells are not individually interactive |
| **Preserve dataset semantics** — bot participants and bot gameplay events treated as separate concepts | Explorer faithfully represents the source data without inventing missing movement | Matches with only bot gameplay events cannot display bot paths because no movement data exists |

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

## Performance

`ExplorerPage` memoizes timeline bounds, gameplay events, journey paths, markers, and heatmap grids. Replay recomputes visible paths each animation frame; filtering pre-parsed arrays is lightweight. Heatmap canvas regeneration runs only when the grid reference changes (time scrub, scope change, or type change). Map resize reuses the existing heatmap canvas via stage scaling.

---

## Future Improvements

- Multi-match analytics across selected matches
- Cluster analysis of recurring path patterns
- Export current map view as PNG
- Comparative replay overlaying multiple matches
- Live telemetry via streaming ingestion

These extend the current single-match architecture; they are not required for the present scope.
