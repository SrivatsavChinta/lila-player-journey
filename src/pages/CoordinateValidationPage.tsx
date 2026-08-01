import { Circle } from 'react-konva'
import { useEffect, useMemo, useState } from 'react'
import MapCanvas from '../components/MapCanvas'
import { getMapConfig } from '../constants/maps'
import type { MatchData } from '../types/match'
import { isInsideMinimap, worldToPixel } from '../utils/coordinateMapper'

/** Change this constant to validate a different match. */
const SELECTED_MATCH_ID =
  '142b9020-f103-43b6-9f34-1637bede1db0.nakama-0'

interface DebugStats {
  matchId: string
  map: string
  plottedPoints: number
  minWorldX: number
  maxWorldX: number
  minWorldZ: number
  maxWorldZ: number
  pointsInBounds: number
  pointsOutOfBounds: number
}

export default function CoordinateValidationPage() {
  const [match, setMatch] = useState<MatchData | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch(`/data/matches/${SELECTED_MATCH_ID}.json`)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Failed to load match (${response.status})`)
        }
        return response.json() as Promise<MatchData>
      })
      .then(setMatch)
      .catch((err: Error) => setError(err.message))
  }, [])

  const { mapConfig, points, stats } = useMemo(() => {
    if (!match || match.players.length === 0) {
      return { mapConfig: null, points: [], stats: null }
    }

    const mapConfig = getMapConfig(match.map)
    const player = match.players[0]
    const positionEvents = player.events.filter(
      (event) => event.event === 'Position',
    )

    const worldXs = positionEvents.map((event) => event.x)
    const worldZs = positionEvents.map((event) => event.z)

    const points = positionEvents.map((event) =>
      worldToPixel(event.x, event.z, mapConfig),
    )

    let pointsInBounds = 0
    let pointsOutOfBounds = 0
    for (const point of points) {
      if (isInsideMinimap(point.pixelX, point.pixelY)) {
        pointsInBounds += 1
      } else {
        pointsOutOfBounds += 1
      }
    }

    const stats: DebugStats = {
      matchId: match.matchId,
      map: match.map,
      plottedPoints: points.length,
      minWorldX: Math.min(...worldXs),
      maxWorldX: Math.max(...worldXs),
      minWorldZ: Math.min(...worldZs),
      maxWorldZ: Math.max(...worldZs),
      pointsInBounds,
      pointsOutOfBounds,
    }

    return { mapConfig, points, stats }
  }, [match])

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-red-400">
        {error}
      </main>
    )
  }

  if (!match || !mapConfig || !stats) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-400">
        Loading match data...
      </main>
    )
  }

  return (
    <main className="flex min-h-screen flex-col bg-slate-950 p-6 text-slate-100">
      <div className="flex flex-1 flex-col gap-6 lg:flex-row">
        <div className="flex flex-1 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 p-4">
          <MapCanvas minimapPath={mapConfig.minimapPath}>
            {points.map((point, index) => (
              <Circle
                key={index}
                x={point.pixelX}
                y={point.pixelY}
                radius={4}
                fill="#ef4444"
              />
            ))}
          </MapCanvas>
        </div>

        <aside className="w-full shrink-0 rounded-lg border border-slate-800 bg-slate-900 p-4 lg:w-72">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-400">
            Debug Panel
          </h2>
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-slate-500">Match ID</dt>
              <dd className="break-all font-mono text-xs">{stats.matchId}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Map</dt>
              <dd>{stats.map}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Plotted Points</dt>
              <dd>{stats.plottedPoints}</dd>
            </div>
            <div>
              <dt className="text-slate-500">World X Range</dt>
              <dd>
                {stats.minWorldX.toFixed(2)} → {stats.maxWorldX.toFixed(2)}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">World Z Range</dt>
              <dd>
                {stats.minWorldZ.toFixed(2)} → {stats.maxWorldZ.toFixed(2)}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Points In Bounds</dt>
              <dd className={stats.pointsOutOfBounds === 0 ? 'text-green-400' : 'text-amber-400'}>
                {stats.pointsInBounds} / {stats.plottedPoints}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Points Out of Bounds</dt>
              <dd className={stats.pointsOutOfBounds === 0 ? 'text-green-400' : 'text-red-400'}>
                {stats.pointsOutOfBounds}
              </dd>
            </div>
          </dl>
        </aside>
      </div>
    </main>
  )
}
