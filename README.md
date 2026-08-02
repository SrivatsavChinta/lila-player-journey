# Lila Player Journey Explorer

Visualization tool for exploring LILA BLACK player journey telemetry.

## Tech Stack

- React + Vite + TypeScript + Tailwind CSS + React Konva
- Python (pandas + pyarrow) for preprocessing

## Project Structure

```
lila-player-journey/
├── player_data/          # Raw assignment dataset (do not modify)
├── public/
│   ├── data/             # Processed JSON consumed by the frontend
│   └── minimaps/         # Minimap images
├── scripts/              # Python preprocessing scripts
└── src/                  # React application
```

## Preprocessing

Regenerate all frontend data with a single command:

```bash
python3 scripts/process_dataset.py
```

This writes:

```
public/data/
├── metadata.json
├── maps.json
├── match-index.json
└── matches/
    └── *.json
```

## Getting Started

```bash
npm install
npm run dev
```

## Scripts

| Command             | Description              |
| ------------------- | ------------------------ |
| `python3 scripts/process_dataset.py` | Regenerate all JSON data |
| `npm run dev`       | Start development server |
| `npm run build`     | Production build         |
| `npm run preview`   | Preview production build |
