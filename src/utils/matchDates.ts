import type { MatchDates } from '../types/explorer'

/** Format YYYY-MM-DD as a readable label (e.g. "11 Feb 2026"). */
export function formatMatchDateDisplay(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))

  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

/** Collect unique calendar dates for a map's matches, sorted newest first. */
export function getAvailableDates(
  matchIds: string[],
  matchDates: MatchDates,
): string[] {
  const dates = new Set<string>()

  for (const matchId of matchIds) {
    const date = matchDates[matchId]
    if (date) {
      dates.add(date)
    }
  }

  return [...dates].sort((left, right) => right.localeCompare(left))
}

/** Filter match IDs to those played on the selected calendar date. */
export function filterMatchesByDate(
  matchIds: string[],
  matchDates: MatchDates,
  selectedDate: string,
): string[] {
  if (!selectedDate) {
    return matchIds
  }

  return matchIds.filter((matchId) => matchDates[matchId] === selectedDate)
}
