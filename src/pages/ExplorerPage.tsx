import { useCallback, useEffect, useMemo, useState } from 'react'
import ControlPanel from '../components/ControlPanel'
import EventDetailsPanel from '../components/EventDetailsPanel'
import EventFilters from '../components/EventFilters'
import EventListPanel from '../components/EventListPanel'
import EventMarkers from '../components/EventMarkers'
import HeatmapLayer from '../components/HeatmapLayer'
import HeatmapScaleOverlay from '../components/HeatmapScaleOverlay'
import HeatmapScalePanel from '../components/HeatmapScalePanel'
import MapLegendOverlay from '../components/MapLegendOverlay'
import MapLegendPanel from '../components/MapLegendPanel'
import MapCanvas from '../components/MapCanvas'
import MatchSummary from '../components/MatchSummary'
import PlayerPath from '../components/PlayerPath'
import TimelineControls from '../components/TimelineControls'
import { JOURNEY_COLORS } from '../constants/colors'
import { useExplorerData } from '../hooks/useExplorerData'
import { usePlayback } from '../hooks/usePlayback'
import { getMapConfig } from '../constants/maps'
import type { MatchData } from '../types/match'
import type { MatchGameplayEvent } from '../types/eventAnalytics'
import {
  DEFAULT_LAYER_VISIBILITY,
  DEFAULT_HEATMAP_TYPE,
  type HeatmapScope,
  type HeatmapType,
  type LayerVisibility,
  type VisualizationMode,
} from '../types/explorer'
import { worldToPixel } from '../utils/coordinateMapper'
import { buildHeatmapGrid, collectHeatmapPointsByType } from '../utils/heatmap'
import {
  buildMatchSummary,
  collectMatchGameplayEvents,
  createDefaultEventTypeFilters,
  filterEventsByType,
  getEventTypesInMatch,
} from '../utils/matchEventAnalytics'
import {
  filterEventsForPlayback,
  getMatchTimelineBounds,
  isEventVisibleAtTime,
} from '../utils/matchTimeline'
import { getMovementEvents } from '../utils/playerJourney'
import {
  filterMatchesByDate,
  getAvailableDates,
} from '../utils/matchDates'

export default function ExplorerPage() {
  const { metadata, matchIndex, matchDates, loading, error: dataError } =
    useExplorerData()

  const [selectedMap, setSelectedMap] = useState('')
  const [selectedDate, setSelectedDate] = useState('')
  const [selectedMatchId, setSelectedMatchId] = useState('')
  const [layers, setLayers] = useState<LayerVisibility>(DEFAULT_LAYER_VISIBILITY)
  const [visualizationMode, setVisualizationMode] =
    useState<VisualizationMode>('replay')
  const [heatmapScope, setHeatmapScope] = useState<HeatmapScope>('all')
  const [heatmapType, setHeatmapType] = useState<HeatmapType>(DEFAULT_HEATMAP_TYPE)
  const [selectedHeatmapPlayerId, setSelectedHeatmapPlayerId] = useState('')
  const [match, setMatch] = useState<MatchData | null>(null)
  const [matchError, setMatchError] = useState<string | null>(null)
  const [matchLoading, setMatchLoading] = useState(false)
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null)
  const [eventTypeFilters, setEventTypeFilters] = useState<
    Record<string, boolean>
  >({})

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

  const availableDates = useMemo(() => {
    if (!matchDates) {
      return []
    }

    return getAvailableDates(matchesForMap, matchDates)
  }, [matchesForMap, matchDates])

  const filteredMatches = useMemo(() => {
    if (!matchDates) {
      return matchesForMap
    }

    return filterMatchesByDate(matchesForMap, matchDates, selectedDate)
  }, [matchesForMap, matchDates, selectedDate])

  useEffect(() => {
    if (!metadata || !matchIndex || !matchDates) {
      return
    }

    const initialMap = metadata.maps[0]
    if (!initialMap) {
      return
    }

    const mapMatches = matchIndex[initialMap] ?? []
    const dates = getAvailableDates(mapMatches, matchDates)
    const initialDate = dates[0] ?? ''
    const initialMatches = filterMatchesByDate(
      mapMatches,
      matchDates,
      initialDate,
    )

    setSelectedMap(initialMap)
    setSelectedDate(initialDate)
    setSelectedMatchId(initialMatches[0] ?? '')
  }, [metadata, matchIndex, matchDates])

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
    setSelectedEventId(null)
  }, [selectedMatchId, selectedMap, selectedDate, reset])

  useEffect(() => {
    if (match?.players[0]) {
      setSelectedHeatmapPlayerId(match.players[0].userId)
    }
  }, [match])

  const handleMapChange = (mapId: string) => {
    reset()
    setSelectedMap(mapId)

    if (!matchIndex || !matchDates) {
      setSelectedDate('')
      setSelectedMatchId('')
      return
    }

    const mapMatches = matchIndex[mapId] ?? []
    const dates = getAvailableDates(mapMatches, matchDates)
    const nextDate = dates.includes(selectedDate) ? selectedDate : (dates[0] ?? '')
    const nextMatches = filterMatchesByDate(mapMatches, matchDates, nextDate)

    setSelectedDate(nextDate)
    setSelectedMatchId(nextMatches[0] ?? '')
  }

  const handleDateChange = (date: string) => {
    reset()
    setSelectedDate(date)

    if (!matchIndex || !matchDates) {
      setSelectedMatchId('')
      return
    }

    const mapMatches = matchIndex[selectedMap] ?? []
    const nextMatches = filterMatchesByDate(mapMatches, matchDates, date)
    setSelectedMatchId(nextMatches[0] ?? '')
  }

  const handleMatchChange = (matchId: string) => {
    reset()
    setSelectedMatchId(matchId)
  }

  const mapConfig = useMemo(
    () => (match && match.players.length > 0 ? getMapConfig(match.map) : null),
    [match],
  )

  const matchEvents = useMemo(() => {
    if (!match || !mapConfig || match.players.length === 0) {
      return []
    }

    return collectMatchGameplayEvents(
      match,
      mapConfig,
      timelineBounds.startMs,
    )
  }, [match, mapConfig, timelineBounds.startMs])

  const presentEventTypes = useMemo(
    () => getEventTypesInMatch(matchEvents),
    [matchEvents],
  )

  const legendContext = useMemo(() => {
    if (!match) {
      return { showHumanPath: false, showBotPath: false }
    }

    return {
      showHumanPath: match.players.some((player) => player.type === 'human'),
      showBotPath: match.players.some((player) => player.type === 'bot'),
    }
  }, [match])

  useEffect(() => {
    setEventTypeFilters(createDefaultEventTypeFilters(presentEventTypes))
    setSelectedEventId(null)
  }, [selectedMatchId, presentEventTypes.join('|')])

  const matchSummary = useMemo(
    () => (match ? buildMatchSummary(match) : null),
    [match],
  )

  const filteredMatchEvents = useMemo(
    () => filterEventsByType(matchEvents, eventTypeFilters),
    [matchEvents, eventTypeFilters],
  )

  const selectedEvent = useMemo(
    () => matchEvents.find((event) => event.id === selectedEventId) ?? null,
    [matchEvents, selectedEventId],
  )

  const handleEventSelect = useCallback(
    (event: MatchGameplayEvent) => {
      setSelectedEventId(event.id)
      seek(event.playbackTimeMs)
    },
    [seek],
  )

  const handleEventClickById = useCallback(
    (eventId: string) => {
      const event = matchEvents.find((item) => item.id === eventId)
      if (event) {
        handleEventSelect(event)
      }
    },
    [matchEvents, handleEventSelect],
  )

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

    const gameplayMarkers = filteredMatchEvents
      .filter((event) =>
        isEventVisibleAtTime(event.timestamp, startMs, currentTime),
      )
      .map((event) => ({
        id: event.id,
        eventType: event.eventType,
        pixelX: event.pixelX,
        pixelY: event.pixelY,
      }))

    return { journeys, gameplayMarkers }
  }, [
    match,
    mapConfig,
    timelineBounds,
    currentTime,
    visualizationMode,
    filteredMatchEvents,
  ])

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
    const points = collectHeatmapPointsByType(
      match,
      mapConfig,
      playerId,
      heatmapType,
      currentTime,
    )
    return buildHeatmapGrid(points)
  }, [
    match,
    mapConfig,
    visualizationMode,
    heatmapScope,
    heatmapType,
    selectedHeatmapPlayerId,
    currentTime,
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
    <main className="flex min-h-screen flex-col bg-slate-950 p-4 text-slate-100 md:p-6">
      <div className="flex flex-1 flex-col gap-4 xl:flex-row xl:items-start">
        {/* Left column: controls only on desktop */}
        <aside className="flex w-full shrink-0 flex-col gap-4 xl:w-[370px]">
          <ControlPanel
            maps={availableMaps}
            selectedMap={selectedMap}
            onMapChange={handleMapChange}
            dates={availableDates}
            selectedDate={selectedDate}
            onDateChange={handleDateChange}
            matches={filteredMatches}
            selectedMatchId={selectedMatchId}
            onMatchChange={handleMatchChange}
            layers={layers}
            onLayersChange={setLayers}
            showBotLayers={legendContext.showBotPath}
            visualizationMode={visualizationMode}
            onVisualizationModeChange={setVisualizationMode}
            heatmapScope={heatmapScope}
            onHeatmapScopeChange={setHeatmapScope}
            heatmapType={heatmapType}
            onHeatmapTypeChange={setHeatmapType}
            players={match?.players ?? []}
            selectedHeatmapPlayerId={selectedHeatmapPlayerId}
            onSelectedHeatmapPlayerChange={setSelectedHeatmapPlayerId}
          />
          {visualizationMode === 'replay' && (
            <EventFilters
              eventTypes={presentEventTypes}
              filters={eventTypeFilters}
              onChange={setEventTypeFilters}
            />
          )}
          {matchSummary && (
            <div className="xl:hidden">
              <MatchSummary summary={matchSummary} />
            </div>
          )}
        </aside>

        {/* Center column: visualization */}
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <div className="flex flex-col gap-4 xl:h-[calc(100vh-3rem)] xl:shrink-0">
            <div className="relative flex min-h-0 w-full flex-1 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 p-4">
              {matchLoading || !match || !mapConfig ? (
                <p className="py-8 text-center text-slate-400">Loading match...</p>
              ) : (
                <>
                  <div className="xl:hidden">
                    {visualizationMode === 'replay' ? (
                      <MapLegendOverlay
                        eventTypes={presentEventTypes}
                        showHumanPath={legendContext.showHumanPath}
                        showBotPath={legendContext.showBotPath}
                      />
                    ) : (
                      <HeatmapScaleOverlay heatmapType={heatmapType} />
                    )}
                  </div>
                  <MapCanvas minimapPath={mapConfig.minimapPath}>
                  {visualizationMode === 'replay' ? (
                    <>
                      {journeys.map((journey) => {
                        const isHuman = journey.player.type === 'human'
                        const showPath = isHuman
                          ? layers.showHumanPaths
                          : layers.showBotPaths
                        const showStartMarker = isHuman
                          ? layers.showHumanStartMarkers
                          : layers.showBotStartMarkers
                        const showEndMarker = isHuman
                          ? layers.showHumanEndMarkers
                          : layers.showBotEndMarkers

                        if (!showPath && !showStartMarker && !showEndMarker) {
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
                            showStartMarker={showStartMarker}
                            showEndMarker={showEndMarker}
                            markerShape={isHuman ? 'circle' : 'square'}
                          />
                        )
                      })}
                      <EventMarkers
                        markers={gameplayMarkers}
                        selectedEventId={selectedEventId}
                        onMarkerClick={handleEventClickById}
                      />
                    </>
                  ) : (
                    heatmapGrid && <HeatmapLayer grid={heatmapGrid} />
                  )}
                  </MapCanvas>
                </>
              )}
            </div>

            <TimelineControls
              currentTime={currentTime}
              duration={playbackDurationMs}
              playing={playing}
              playbackSpeed={playbackSpeed}
              onToggle={toggle}
              onSeek={seek}
              onSpeedChange={setSpeed}
              timelineEvents={
                visualizationMode === 'replay' ? filteredMatchEvents : []
              }
              selectedEventId={selectedEventId}
              onTimelineEventClick={handleEventClickById}
            />
          </div>

          {visualizationMode === 'replay' && (
            <>
              {selectedEvent && (
                <EventDetailsPanel
                  event={selectedEvent}
                  onClose={() => setSelectedEventId(null)}
                />
              )}
              <EventListPanel
                events={filteredMatchEvents}
                currentTime={currentTime}
                selectedEventId={selectedEventId}
                onEventSelect={handleEventSelect}
              />
            </>
          )}
        </div>

        {/* Right column: analytics (desktop only) */}
        <aside className="hidden shrink-0 flex-col gap-4 xl:flex xl:w-[320px]">
          {visualizationMode === 'replay' ? (
            <MapLegendPanel
              eventTypes={presentEventTypes}
              showHumanPath={legendContext.showHumanPath}
              showBotPath={legendContext.showBotPath}
            />
          ) : (
            <HeatmapScalePanel heatmapType={heatmapType} />
          )}
          {matchSummary && <MatchSummary summary={matchSummary} />}
        </aside>
      </div>
    </main>
  )
}
