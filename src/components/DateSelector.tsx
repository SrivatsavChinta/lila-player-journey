import { formatMatchDateDisplay } from '../utils/matchDates'

interface DateSelectorProps {
  dates: string[]
  selectedDate: string
  onDateChange: (date: string) => void
}

export default function DateSelector({
  dates,
  selectedDate,
  onDateChange,
}: DateSelectorProps) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">
        Date
      </span>
      <select
        value={selectedDate}
        onChange={(event) => onDateChange(event.target.value)}
        disabled={dates.length === 0}
        className="w-full rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100 focus:border-slate-500 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
      >
        {dates.length === 0 ? (
          <option value="">No dates available</option>
        ) : (
          dates.map((date) => (
            <option key={date} value={date}>
              {formatMatchDateDisplay(date)}
            </option>
          ))
        )}
      </select>
    </label>
  )
}
