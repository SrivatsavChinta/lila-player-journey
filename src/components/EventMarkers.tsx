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
  selectedEventId?: string | null
  onMarkerClick?: (markerId: string) => void
}

export default function EventMarkers({
  markers,
  selectedEventId = null,
  onMarkerClick,
}: EventMarkersProps) {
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
