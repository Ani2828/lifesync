import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

export type DailyMetricPoint = {
  label: string
  value: number
}

export default function DailyMetricChart({
  kicker,
  title,
  stat,
  data,
  type = 'bar',
  color = '#ef4444',
  unit = '',
  prefix = '',
  seriesLabel = 'Value',
  height = 175,
  emptyLabel = 'No data yet',
  domainMax,
}: {
  kicker: string
  title: string
  stat?: string
  data: DailyMetricPoint[]
  type?: 'bar' | 'area'
  color?: string
  unit?: string
  prefix?: string
  seriesLabel?: string
  height?: number
  emptyLabel?: string
  domainMax?: number
}) {
  const hasAny = data.some(point => point.value > 0)
  const gradId = `dmc-${kicker.toLowerCase().replace(/[^a-z0-9]/g, '')}-${color.replace('#', '')}`
  const formatVal = (raw: number) =>
    `${prefix}${raw.toLocaleString('en-IN', { maximumFractionDigits: 1 })}${unit ? ` ${unit}` : ''}`

  return (
    <article className="panel cal-chart-card dmc-card">
      <div className="cal-chart-head">
        <div>
          <span className="section-kicker">{kicker}</span>
          <h3>{title}</h3>
        </div>
        {stat && <span className="dmc-stat-pill tabular">{stat}</span>}
      </div>

      {hasAny ? (
        <div className="cal-chart-box" style={{ height }}>
          <ResponsiveContainer width="100%" height="100%">
            {type === 'area' ? (
              <AreaChart data={data} margin={{ top: 8, right: 6, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity={0.34} />
                    <stop offset="100%" stopColor={color} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 5" vertical={false} />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: 'var(--chart-axis)', fontSize: 10 }}
                  interval="preserveStartEnd"
                />
                <YAxis
                  domain={domainMax ? [0, domainMax] : ['auto', 'auto']}
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: 'var(--chart-axis)', fontSize: 10 }}
                />
                <Tooltip
                  contentStyle={{
                    background: 'var(--tooltip-bg)',
                    border: '1px solid var(--tooltip-border)',
                    borderRadius: 12,
                    color: 'var(--tooltip-ink)',
                    fontSize: 12,
                  }}
                  formatter={value => [formatVal(Number(value)), seriesLabel]}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke={color}
                  strokeWidth={2.5}
                  fill={`url(#${gradId})`}
                  activeDot={{ r: 4, fill: color, stroke: 'var(--surface)', strokeWidth: 2 }}
                />
              </AreaChart>
            ) : (
              <BarChart data={data} margin={{ top: 8, right: 6, left: -20, bottom: 0 }}>
                <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 5" vertical={false} />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: 'var(--chart-axis)', fontSize: 10 }}
                  interval="preserveStartEnd"
                />
                <YAxis
                  domain={domainMax ? [0, domainMax] : ['auto', 'auto']}
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: 'var(--chart-axis)', fontSize: 10 }}
                />
                <Tooltip
                  cursor={{ fill: 'var(--surface-alt)' }}
                  contentStyle={{
                    background: 'var(--tooltip-bg)',
                    border: '1px solid var(--tooltip-border)',
                    borderRadius: 12,
                    color: 'var(--tooltip-ink)',
                    fontSize: 12,
                  }}
                  formatter={value => [formatVal(Number(value)), seriesLabel]}
                />
                <Bar dataKey="value" fill={color} radius={[5, 5, 0, 0]} maxBarSize={24} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="cal-chart-empty" style={{ minHeight: height }}>
          {emptyLabel}
        </div>
      )}
    </article>
  )
}
