import { useEffect, useMemo, useState } from 'react'
import ControlPanel from '../components/ControlPanel'
import EventMarkers from '../components/EventMarkers'
import HeatmapLayer from '../components/HeatmapLayer'
import Legend from '../components/Legend'
import MapCanvas from '../components/MapCanvas'
import PlayerPath from '../components/PlayerPath'
import TimelineControls from '../components/TimelineControls'
import { JOURNEY_COLORS } from '../constants/colors'
import type { GameplayEventType } from '../constants/eventColors'
import { useExplorerData } from '../hooks/useExplorerData'
import { usePlayback } from '../hooks/usePlayback'
import { getMapConfig } from '../constants/maps'
import type { MatchData } from '../types/match'
import {
  DEFAULT_LAYER_VISIBILITY,
  type HeatmapScope,
  type LayerVisibility,
  type VisualizationMode,
} from '../types/explorer'
import { worldToPixel } from '../utils/coordinateMapper'
import {
  countGameplayEvents,
  getGameplayEvents,
} from '../utils/gameplayEvents'
import { buildHeatmapGrid, collectHeatmapPoints } from '../utils/heatmap'
import {
  filterEventsForPlayback,
  formatPlaybackTime,
  getMatchTimelineBounds,
  isEventVisibleAtTime,
} from '../utils/matchTimeline'
import { getMovementEvents } from '../utils/playerJourney'

interface DebugStats {
  selectedMap: string
  selectedMatch: string
  totalPlayers: number
  humanPlayers: number
  botPlayers: number
  movementEvents: number
  gameplayEvents: number
}

export default function ExplorerPage() {
  const { metadata, matchIndex, loading, error: dataError } = useExplorerData()

  const [selectedMap, setSelectedMap] = useState('')
  const [selectedMatchId, setSelectedMatchId] = useState('')
  const [layers, setLayers] = useState<LayerVisibility>(DEFAULT_LAYER_VISIBILITY)
  const [visualizationMode, setVisualizationMode] =
    useState<VisualizationMode>('replay')
  const [heatmapScope, setHeatmapScope] = useState<HeatmapScope>('all')
  const [selectedHeatmapPlayerId, setSelectedHeatmapPlayerId] = useState('')
  const [match, setMatch] = useState<MatchData | null>(null)
  const [matchError, setMatchError] = useState<string | null>(null)
  const [matchLoading, setMatchLoading] = useState(false)

  const timelineBounds = useMemo(
    () => (match ? getMatchTimelineBounds(match) : { startMs: 0, endMs: 0, duration: 0 }),
    [match],
  )

  const {
    currentTime,
    playing,
    playbackSpeed,
    toggle,
    seek,
    setSpeed,
    reset,
  } = usePlayback(timelineBounds.duration)

  const playbackDurationMs = timelineBounds.duration

  const availableMaps = metadata?.maps ?? []
  const matchesForMap = matchIndex?.[selectedMap] ?? []

  useEffect(() => {
    if (!metadata || !matchIndex) {
      return
    }

    const initialMap = metadata.maps[0]
    if (!initialMap) {
      return
    }

    setSelectedMap(initialMap)
    setSelectedMatchId(matchIndex[initialMap]?.[0] ?? '')
  }, [metadata, matchIndex])

  useEffect(() => {
    if (!selectedMatchId) {
      setMatch(null)
      return
    }

    let cancelled = false
    setMatchLoading(true)
    setMatchError(null)

    fetch(`/data/matches/${selectedMatchId}.json`)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Failed to load match (${response.status})`)
        }
        return response.json() as Promise<MatchData>
      })
      .then((data) => {
        if (!cancelled) {
          setMatch(data)
          setMatchLoading(false)
        }
      })
      .catch((err: Error) => {
        if (!cancelled) {
          setMatchError(err.message)
          setMatch(null)
          setMatchLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [selectedMatchId])

  useEffect(() => {
    reset()
  }, [selectedMatchId, selectedMap, reset])

  useEffect(() => {
    if (match?.players[0]) {
      setSelectedHeatmapPlayerId(match.players[0].userId)
    }
  }, [match])

  const handleMapChange = (mapId: string) => {
    reset()
    setSelectedMap(mapId)
    const firstMatch = matchIndex?.[mapId]?.[0] ?? ''
    setSelectedMatchId(firstMatch)
  }

  const handleMatchChange = (matchId: string) => {
    reset()
    setSelectedMatchId(matchId)
  }

  const mapConfig = useMemo(
    () => (match && match.players.length > 0 ? getMapConfig(match.map) : null),
    [match],
  )

  const stats = useMemo(() => {
    if (!match || match.players.length === 0) {
      return null
    }

    const movementEvents = match.players.flatMap(getMovementEvents)
    const allGameplayEvents = match.players.flatMap(getGameplayEvents)
    const gameplayCounts = countGameplayEvents(allGameplayEvents)

    return {
      selectedMap,
      selectedMatch: match.matchId,
      totalPlayers: match.players.length,
      humanPlayers: match.players.filter((player) => player.type === 'human')
        .length,
      botPlayers: match.players.filter((player) => player.type === 'bot').length,
      movementEvents: movementEvents.length,
      gameplayEvents: gameplayCounts.total,
    } satisfies DebugStats
  }, [match, selectedMap])

  const { journeys, gameplayMarkers } = useMemo(() => {
    if (
      !match ||
      !mapConfig ||
      match.players.length === 0 ||
      visualizationMode !== 'replay'
    ) {
      return { journeys: [], gameplayMarkers: [] }
    }

    const { startMs } = timelineBounds

    const journeys = match.players
      .map((player) => {
        const movementEvents = filterEventsForPlayback(
          getMovementEvents(player),
          startMs,
          currentTime,
        )
        const points = movementEvents.map((event) =>
          worldToPixel(event.x, event.z, mapConfig),
        )
        return { player, points }
      })
      .filter((journey) => journey.points.length > 0)

    const gameplayMarkers = match.players.flatMap((player) =>
      getGameplayEvents(player)
        .filter((event) =>
          isEventVisibleAtTime(event.timestamp, startMs, currentTime),
        )
        .map((event, eventIndex) => {
          const pixel = worldToPixel(event.x, event.z, mapConfig)
          return {
            id: `${player.userId}-${event.timestamp}-${eventIndex}-${event.event}`,
            eventType: event.event as GameplayEventType,
            pixelX: pixel.pixelX,
            pixelY: pixel.pixelY,
          }
        }),
    )

    return { journeys, gameplayMarkers }
  }, [match, mapConfig, timelineBounds, currentTime, visualizationMode])

  const heatmapGrid = useMemo(() => {
    if (
      !match ||
      !mapConfig ||
      match.players.length === 0 ||
      visualizationMode !== 'heatmap'
    ) {
      return null
    }

    const playerId =
      heatmapScope === 'selected' ? selectedHeatmapPlayerId : null
    const points = collectHeatmapPoints(match, mapConfig, playerId)
    return buildHeatmapGrid(points)
  }, [
    match,
    mapConfig,
    visualizationMode,
    heatmapScope,
    selectedHeatmapPlayerId,
  ])

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-400">
        Loading explorer data...
      </main>
    )
  }

  if (dataError) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-red-400">
        {dataError}
      </main>
    )
  }

  if (matchError) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-red-400">
        {matchError}
      </main>
    )
  }

  return (
    <main className="flex min-h-screen flex-col bg-slate-950 p-4 text-slate-100 lg:p-6">
      <div className="flex flex-1 flex-col gap-4 xl:flex-row">
        <aside className="flex w-full shrink-0 flex-col gap-4 xl:w-72">
          <ControlPanel
            maps={availableMaps}
            selectedMap={selectedMap}
            onMapChange={handleMapChange}
            matches={matchesForMap}
            selectedMatchId={selectedMatchId}
            onMatchChange={handleMatchChange}
            layers={layers}
            onLayersChange={setLayers}
            visualizationMode={visualizationMode}
            onVisualizationModeChange={setVisualizationMode}
            heatmapScope={heatmapScope}
            onHeatmapScopeChange={setHeatmapScope}
            players={match?.players ?? []}
            selectedHeatmapPlayerId={selectedHeatmapPlayerId}
            onSelectedHeatmapPlayerChange={setSelectedHeatmapPlayerId}
          />
          <Legend />
          {stats && (
            <section className="rounded-lg border border-slate-800 bg-slate-900 p-4">
              <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-400">
                Debug Panel
              </h2>
              <dl className="space-y-3 text-sm">
                <div>
                  <dt className="text-slate-500">Selected Map</dt>
                  <dd>{stats.selectedMap}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Selected Match</dt>
                  <dd className="break-all font-mono text-xs">
                    {stats.selectedMatch}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Playback</dt>
                  <dd>
                    {formatPlaybackTime(currentTime)} /{' '}
                    {formatPlaybackTime(playbackDurationMs)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Total Players</dt>
                  <dd>{stats.totalPlayers}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Humans</dt>
                  <dd>{stats.humanPlayers}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Bots</dt>
                  <dd>{stats.botPlayers}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Movement Events</dt>
                  <dd>{stats.movementEvents}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Gameplay Events</dt>
                  <dd>{stats.gameplayEvents}</dd>
                </div>
              </dl>
            </section>
          )}
        </aside>

        <div className="flex min-h-[60vh] flex-1 flex-col gap-4">
          <div className="flex flex-1 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 p-4">
            {matchLoading || !match || !mapConfig ? (
              <p className="text-slate-400">Loading match...</p>
            ) : (
              <MapCanvas minimapPath={mapConfig.minimapPath}>
                {visualizationMode === 'replay' ? (
                  <>
                    {journeys.map((journey) => {
                      const isHuman = journey.player.type === 'human'
                      const showPath = isHuman
                        ? layers.showHumanPaths
                        : layers.showBotPaths

                      if (
                        !showPath &&
                        !layers.showStartMarkers &&
                        !layers.showEndMarkers
                      ) {
                        return null
                      }

                      return (
                        <PlayerPath
                          key={journey.player.userId}
                          points={journey.points}
                          pathColor={
                            isHuman
                              ? JOURNEY_COLORS.humanPath
                              : JOURNEY_COLORS.botPath
                          }
                          startColor={JOURNEY_COLORS.startMarker}
                          endColor={JOURNEY_COLORS.endMarker}
                          showPath={showPath}
                          showStartMarker={layers.showStartMarkers}
                          showEndMarker={layers.showEndMarkers}
                        />
                      )
                    })}
                    <EventMarkers
                      markers={gameplayMarkers}
                      showGameplayEvents={layers.showGameplayEvents}
                    />
                  </>
                ) : (
                  heatmapGrid && <HeatmapLayer grid={heatmapGrid} />
                )}
              </MapCanvas>
            )}
          </div>

          {visualizationMode === 'replay' && (
            <TimelineControls
              currentTime={currentTime}
              duration={playbackDurationMs}
              playing={playing}
              playbackSpeed={playbackSpeed}
              onToggle={toggle}
              onSeek={seek}
              onSpeedChange={setSpeed}
            />
          )}
        </div>
      </div>
    </main>
  )
}
