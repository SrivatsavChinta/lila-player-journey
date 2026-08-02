import type { GameplayEventType } from '../constants/eventColors'
import EventMarker from './EventMarker'

export interface GameplayMarkerData {
  id: string
  eventType: GameplayEventType
  pixelX: number
  pixelY: number
}

interface EventMarkersProps {
  markers: GameplayMarkerData[]
  showGameplayEvents: boolean
  selectedEventId?: string | null
  onMarkerClick?: (markerId: string) => void
}

export default function EventMarkers({
  markers,
  showGameplayEvents,
  selectedEventId = null,
  onMarkerClick,
}: EventMarkersProps) {
  if (!showGameplayEvents) {
    return null
  }

  return (
    <>
      {markers.map((marker) => (
        <EventMarker
          key={marker.id}
          eventType={marker.eventType}
          x={marker.pixelX}
          y={marker.pixelY}
          selected={marker.id === selectedEventId}
          onClick={
            onMarkerClick ? () => onMarkerClick(marker.id) : undefined
          }
        />
      ))}
    </>
  )
}
