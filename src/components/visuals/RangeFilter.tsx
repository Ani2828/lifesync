export type ChartRange = 'week' | 'month' | 'year'

export default function RangeFilter({
  value,
  onChange,
  label = 'Date range',
}: {
  value: ChartRange
  onChange: (next: ChartRange) => void
  label?: string
}) {
  const options: { key: ChartRange; label: string }[] = [
    { key: 'week', label: 'Week' },
    { key: 'month', label: 'Month' },
    { key: 'year', label: 'Year' },
  ]
  return (
    <div className="range-filter" role="group" aria-label={label}>
      {options.map(option => (
        <button
          key={option.key}
          type="button"
          className={value === option.key ? 'is-active' : ''}
          aria-pressed={value === option.key}
          onClick={() => onChange(option.key)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
