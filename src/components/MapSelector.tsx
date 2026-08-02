interface MapSelectorProps {
  maps: string[]
  selectedMap: string
  onMapChange: (mapId: string) => void
}

export default function MapSelector({
  maps,
  selectedMap,
  onMapChange,
}: MapSelectorProps) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">
        Map
      </span>
      <select
        value={selectedMap}
        onChange={(event) => onMapChange(event.target.value)}
        className="w-full rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100 focus:border-slate-500 focus:outline-none"
      >
        {maps.map((mapId) => (
          <option key={mapId} value={mapId}>
            {mapId}
          </option>
        ))}
      </select>
    </label>
  )
}
