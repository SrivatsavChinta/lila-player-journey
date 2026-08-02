import { useEffect, useState } from 'react'
import type { MapStats, MatchIndex, Metadata } from '../types/explorer'

interface ExplorerData {
  metadata: Metadata | null
  maps: MapStats[]
  matchIndex: MatchIndex | null
  loading: boolean
  error: string | null
}

export function useExplorerData(): ExplorerData {
  const [metadata, setMetadata] = useState<Metadata | null>(null)
  const [maps, setMaps] = useState<MapStats[]>([])
  const [matchIndex, setMatchIndex] = useState<MatchIndex | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const [metadataRes, mapsRes, indexRes] = await Promise.all([
          fetch('/data/metadata.json'),
          fetch('/data/maps.json'),
          fetch('/data/match-index.json'),
        ])

        if (!metadataRes.ok || !mapsRes.ok || !indexRes.ok) {
          throw new Error('Failed to load explorer data')
        }

        const [metadataData, mapsData, indexData] = await Promise.all([
          metadataRes.json() as Promise<Metadata>,
          mapsRes.json() as Promise<MapStats[]>,
          indexRes.json() as Promise<MatchIndex>,
        ])

        if (!cancelled) {
          setMetadata(metadataData)
          setMaps(mapsData)
          setMatchIndex(indexData)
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

  return { metadata, maps, matchIndex, loading, error }
}
