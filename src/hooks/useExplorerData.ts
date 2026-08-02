import { useEffect, useState } from 'react'
import type { MapStats, MatchDates, MatchIndex, Metadata } from '../types/explorer'

interface ExplorerData {
  metadata: Metadata | null
  maps: MapStats[]
  matchIndex: MatchIndex | null
  matchDates: MatchDates | null
  loading: boolean
  error: string | null
}

export function useExplorerData(): ExplorerData {
  const [metadata, setMetadata] = useState<Metadata | null>(null)
  const [maps, setMaps] = useState<MapStats[]>([])
  const [matchIndex, setMatchIndex] = useState<MatchIndex | null>(null)
  const [matchDates, setMatchDates] = useState<MatchDates | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const [metadataRes, mapsRes, indexRes, datesRes] = await Promise.all([
          fetch('/data/metadata.json'),
          fetch('/data/maps.json'),
          fetch('/data/match-index.json'),
          fetch('/data/match-dates.json'),
        ])

        if (!metadataRes.ok || !mapsRes.ok || !indexRes.ok || !datesRes.ok) {
          throw new Error('Failed to load explorer data')
        }

        const [metadataData, mapsData, indexData, datesData] = await Promise.all([
          metadataRes.json() as Promise<Metadata>,
          mapsRes.json() as Promise<MapStats[]>,
          indexRes.json() as Promise<MatchIndex>,
          datesRes.json() as Promise<MatchDates>,
        ])

        if (!cancelled) {
          setMetadata(metadataData)
          setMaps(mapsData)
          setMatchIndex(indexData)
          setMatchDates(datesData)
          setLoading(false)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unknown error')
          setLoading(false)
        }
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [])

  return { metadata, maps, matchIndex, matchDates, loading, error }
}
