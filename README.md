# Lila Player Journey Explorer

A web-based analytics tool built for the LILA Games Product Engineer assignment. The Explorer helps level designers visualize player movement, gameplay events, replay sessions, and spatial heatmaps using production gameplay telemetry from LILA BLACK.

## Live Demo

https://lila-player-journey-ten.vercel.app/

## Documentation

- `WALKTHROUGH.md` – Guided tour of the application's major features
- `ARCHITECTURE.md` – System architecture, data flow, coordinate mapping, assumptions, and tradeoffs
- `INSIGHTS.md` – Gameplay insights derived from analysing the telemetry dataset

---

## Features

### Replay

- Animated timeline playback driven by `requestAnimationFrame`
- Adjustable playback speed (0.5×, 1×, 2×, 4×)
- Timeline seeking via slider and click-to-seek from events
- Play / Pause controls with elapsed time display
- Human and bot path visualization with independent layer toggles
- Start and end markers (circle for humans, square for bots)
- Gameplay event markers on the map and timeline
- Context-aware legend that displays only the paths and event types present in the selected match

### Heatmaps

- High Traffic – movement density using `Position` and `BotPosition` events
- Kill Zones – density using `Kill` and `BotKill` events
- Death Zones – density using `Killed`, `BotKilled`, and `KilledByStorm` events
- Animated heatmap playback synchronized with replay
- All Players and Selected Player scopes
- Gaussian-smoothed density rendering with gradient visualization

### Gameplay Events

Supported gameplay events:

| Raw Event | Display Label |
|-----------|---------------|
| `Kill` | Player Kill |
| `Killed` | Player Death |
| `BotKill` | Bot Kill |
| `BotKilled` | Killed by Bot |
| `Loot` | Loot |
| `KilledByStorm` | Storm Death |

Additional capabilities:

- Per-event filtering
- Chronological event list
- Click-to-seek from events
- Event details panel
- Timeline event markers

### Match Analytics

- Match duration
- Human and bot participant counts
- Movement event count
- Gameplay event count
- Event breakdown by type

### Coordinate Mapping

World coordinates `(x, z)` are transformed into minimap pixel coordinates using calibrated map metadata (`originX`, `originZ`, `scale`). Elevation (`y`) is intentionally excluded because the Explorer renders a two-dimensional minimap.

---

## Tech Stack

| Layer | Technology |
|------|------------|
| Frontend | React 19 + TypeScript |
| Build Tool | Vite 6 |
| Canvas Rendering | React Konva / Konva |
| Styling | Tailwind CSS 4 |
| Data Processing | Python 3, pandas, pyarrow |

---

## Project Structure

```text
lila-player-journey/
├── player_data/          # Raw assignment parquet dataset
├── public/
│   ├── data/             # Processed JSON consumed by the frontend
│   └── minimaps/         # Calibrated minimap images
├── scripts/
│   ├── explore_dataset.py
│   └── process_dataset.py
└── src/
    ├── components/
    ├── constants/
    ├── hooks/
    ├── pages/
    ├── types/
    └── utils/
```

### Folder Overview

| Folder | Purpose |
|--------|---------|
| `player_data/` | Raw parquet files supplied with the assignment |
| `public/data/` | Preprocessed match JSON and metadata |
| `public/minimaps/` | Minimap images used during rendering |
| `scripts/` | Dataset exploration and preprocessing |
| `src/components/` | UI components and rendering layers |
| `src/utils/` | Coordinate mapping, replay, heatmap, analytics, and timeline utilities |
| `src/pages/` | Application pages |

---

## Running Locally

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Build the production application:

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

---

## Data Preprocessing

Regenerate frontend JSON from the supplied parquet dataset:

```bash
python3 scripts/process_dataset.py
```

Explore the raw dataset without generating output files:

```bash
python3 scripts/explore_dataset.py
```

Python dependencies:

- pandas
- pyarrow

---

## Deployment

The application is deployed as a static Vite application on Vercel.

Processed match JSON and minimap assets are bundled under `public/` and served directly to the browser. No backend service or API is required.