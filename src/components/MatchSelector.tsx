interface MatchSelectorProps {
  matches: string[]
  selectedMatchId: string
  onMatchChange: (matchId: string) => void
}

export default function MatchSelector({
  matches,
  selectedMatchId,
  onMatchChange,
}: MatchSelectorProps) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">
        Match
      </span>
      <select
        value={selectedMatchId}
        onChange={(event) => onMatchChange(event.target.value)}
        disabled={matches.length === 0}
        className="w-full rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100 focus:border-slate-500 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
      >
        {matches.length === 0 ? (
          <option value="">No matches available</option>
        ) : (
          matches.map((matchId) => (
            <option key={matchId} value={matchId}>
              {matchId}
            </option>
          ))
        )}
      </select>
    </label>
  )
}
