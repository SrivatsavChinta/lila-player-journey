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
}

export default function EventMarkers({ markers }: EventMarkersProps) {
  return (
    <>
      {markers.map((marker) => (
        <EventMarker
          key={marker.id}
          eventType={marker.eventType}
          x={marker.pixelX}
          y={marker.pixelY}
        />
      ))}
    </>
  )
}
