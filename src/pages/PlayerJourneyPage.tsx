import { useEffect, useMemo, useState } from 'react'
import EventMarkers from '../components/EventMarkers'
import Legend from '../components/Legend'
import MapCanvas from '../components/MapCanvas'
import PlayerPath from '../components/PlayerPath'
import { JOURNEY_COLORS } from '../constants/colors'
import type { GameplayEventType } from '../constants/eventColors'
import { getMapConfig } from '../constants/maps'
import type { MatchData } from '../types/match'
import { isInsideMinimap, worldToPixel } from '../utils/coordinateMapper'
import {
  countGameplayEvents,
  getGameplayEvents,
} from '../utils/gameplayEvents'
import { getMovementEvents } from '../utils/playerJourney'

/** Change this constant to view a different match. */
const SELECTED_MATCH_ID =
  'fbbc5d02-dd79-42fb-bba5-d768023891c8.nakama-0'

interface DebugStats {
  matchId: string
  map: string
  totalPlayers: number
  humanPlayers: number
  botPlayers: number
  totalPositionEvents: number
  totalGameplayEvents: number
  killCount: number
  killedCount: number
  botKillCount: number
  botKilledCount: number
  lootCount: number
  stormDeathCount: number
  minWorldX: number
  maxWorldX: number
  minWorldZ: number
  maxWorldZ: number
  pointsInBounds: number
  pointsOutOfBounds: number
  gameplayEventsInBounds: number
  gameplayEventsOutOfBounds: number
}

export default function PlayerJourneyPage() {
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

  const { mapConfig, journeys, gameplayMarkers, stats } = useMemo(() => {
    if (!match || match.players.length === 0) {
      return {
        mapConfig: null,
        journeys: [],
        gameplayMarkers: [],
        stats: null,
      }
    }

    const mapConfig = getMapConfig(match.map)
    const journeys = match.players
      .map((player) => {
        const movementEvents = getMovementEvents(player)
        const points = movementEvents.map((event) =>
          worldToPixel(event.x, event.z, mapConfig),
        )
        return { player, points }
      })
      .filter((journey) => journey.points.length > 0)

    const movementEvents = match.players.flatMap(getMovementEvents)
    const allGameplayEvents = match.players.flatMap(getGameplayEvents)
    const gameplayCounts = countGameplayEvents(allGameplayEvents)

    const gameplayMarkers = match.players.flatMap((player) =>
      getGameplayEvents(player).map((event, eventIndex) => {
        const pixel = worldToPixel(event.x, event.z, mapConfig)
        return {
          id: `${player.userId}-${event.timestamp}-${eventIndex}-${event.event}`,
          eventType: event.event as GameplayEventType,
          pixelX: pixel.pixelX,
          pixelY: pixel.pixelY,
        }
      }),
    )

    const worldXs = movementEvents.map((event) => event.x)
    const worldZs = movementEvents.map((event) => event.z)
    const allPoints = journeys.flatMap((journey) => journey.points)

    let pointsInBounds = 0
    let pointsOutOfBounds = 0
    for (const point of allPoints) {
      if (isInsideMinimap(point.pixelX, point.pixelY)) {
        pointsInBounds += 1
      } else {
        pointsOutOfBounds += 1
      }
    }

    let gameplayEventsInBounds = 0
    let gameplayEventsOutOfBounds = 0
    for (const marker of gameplayMarkers) {
      if (isInsideMinimap(marker.pixelX, marker.pixelY)) {
        gameplayEventsInBounds += 1
      } else {
        gameplayEventsOutOfBounds += 1
      }
    }

    const stats: DebugStats = {
      matchId: match.matchId,
      map: match.map,
      totalPlayers: match.players.length,
      humanPlayers: match.players.filter((player) => player.type === 'human')
        .length,
      botPlayers: match.players.filter((player) => player.type === 'bot').length,
      totalPositionEvents: movementEvents.length,
      totalGameplayEvents: gameplayCounts.total,
      killCount: gameplayCounts.Kill,
      killedCount: gameplayCounts.Killed,
      botKillCount: gameplayCounts.BotKill,
      botKilledCount: gameplayCounts.BotKilled,
      lootCount: gameplayCounts.Loot,
      stormDeathCount: gameplayCounts.KilledByStorm,
      minWorldX: Math.min(...worldXs),
      maxWorldX: Math.max(...worldXs),
      minWorldZ: Math.min(...worldZs),
      maxWorldZ: Math.max(...worldZs),
      pointsInBounds,
      pointsOutOfBounds,
      gameplayEventsInBounds,
      gameplayEventsOutOfBounds,
    }

    return { mapConfig, journeys, gameplayMarkers, stats }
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
      <div className="flex flex-1 flex-col gap-6 xl:flex-row">
        <div className="flex flex-1 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 p-4">
          <MapCanvas minimapPath={mapConfig.minimapPath}>
            {journeys.map((journey) => (
              <PlayerPath
                key={journey.player.userId}
                points={journey.points}
                pathColor={
                  journey.player.type === 'human'
                    ? JOURNEY_COLORS.humanPath
                    : JOURNEY_COLORS.botPath
                }
                startColor={JOURNEY_COLORS.startMarker}
                endColor={JOURNEY_COLORS.endMarker}
                showPath
                showStartMarker
                showEndMarker
                markerShape={
                  journey.player.type === 'human' ? 'circle' : 'square'
                }
              />
            ))}
            <EventMarkers
              markers={gameplayMarkers}
              showGameplayEvents
            />
          </MapCanvas>
        </div>

        <div className="flex shrink-0 flex-col gap-6 lg:w-72">
          <Legend />

          <aside className="rounded-lg border border-slate-800 bg-slate-900 p-4">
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
                <dt className="text-slate-500">Total Players</dt>
                <dd>{stats.totalPlayers}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Human Players</dt>
                <dd>{stats.humanPlayers}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Bot Players</dt>
                <dd>{stats.botPlayers}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Position Events Rendered</dt>
                <dd>{stats.totalPositionEvents}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Total Gameplay Events</dt>
                <dd>{stats.totalGameplayEvents}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Kill</dt>
                <dd>{stats.killCount}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Killed</dt>
                <dd>{stats.killedCount}</dd>
              </div>
              <div>
                <dt className="text-slate-500">BotKill</dt>
                <dd>{stats.botKillCount}</dd>
              </div>
              <div>
                <dt className="text-slate-500">BotKilled</dt>
                <dd>{stats.botKilledCount}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Loot</dt>
                <dd>{stats.lootCount}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Storm Deaths</dt>
                <dd>{stats.stormDeathCount}</dd>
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
                <dd
                  className={
                    stats.pointsOutOfBounds === 0
                      ? 'text-green-400'
                      : 'text-amber-400'
                  }
                >
                  {stats.pointsInBounds} / {stats.totalPositionEvents}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Gameplay Events In Bounds</dt>
                <dd
                  className={
                    stats.gameplayEventsOutOfBounds === 0
                      ? 'text-green-400'
                      : 'text-amber-400'
                  }
                >
                  {stats.gameplayEventsInBounds} / {stats.totalGameplayEvents}
                </dd>
              </div>
            </dl>
          </aside>
        </div>
      </div>
    </main>
  )
}
