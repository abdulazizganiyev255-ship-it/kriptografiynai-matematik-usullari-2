import { useMemo } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { AlgorithmName, BenchmarkRow } from '../../domain/contracts'
import { ALGO_HEX_COLORS, ALGO_LABELS, formatTime } from '../../domain/mathFormat'

export type ChartStyle = 'bar' | 'line'

interface BenchmarkChartProps {
  rows: BenchmarkRow[]
  candidateType: string
  chartStyle: ChartStyle
  trials: number
  rounds: number
  onChangeCandidateType: (next: string) => void
  onChangeChartStyle: (next: ChartStyle) => void
}

const ALGOS: AlgorithmName[] = ['Fermat', 'Solovay-Strassen', 'Miller-Rabin']

export function BenchmarkChart({
  rows,
  candidateType,
  chartStyle,
  trials,
  rounds,
  onChangeCandidateType,
  onChangeChartStyle,
}: BenchmarkChartProps) {
  const chartData = useMemo(() => {
    const filtered = rows.filter(r => r.Candidate_Type === candidateType)
    const grouped = new Map<number, Record<string, string | number>>()

    for (const row of filtered) {
      const entry = grouped.get(row.Bit_Length) ?? { bit: `${row.Bit_Length} bit` }
      entry[row.Algorithm] = row.Median_Time_ms
      entry[`${row.Algorithm}_min`] = row.Min_Time_ms
      entry[`${row.Algorithm}_max`] = row.Max_Time_ms
      entry[`${row.Algorithm}_std`] = row.Std_Dev_ms
      grouped.set(row.Bit_Length, entry)
    }
    return Array.from(grouped.values())
  }, [rows, candidateType])

  const series = ALGOS.map(name =>
    chartStyle === 'bar' ? (
      <Bar
        key={name}
        dataKey={name}
        name={ALGO_LABELS[name]}
        fill={ALGO_HEX_COLORS[name]}
        maxBarSize={36}
        radius={[5, 5, 0, 0]}
      />
    ) : (
      <Line
        key={name}
        type="linear"
        dataKey={name}
        name={ALGO_LABELS[name]}
        stroke={ALGO_HEX_COLORS[name]}
        strokeWidth={2.5}
        dot={{ r: 4 }}
      />
    ),
  )

  const commonChildren = (
    <>
      <CartesianGrid stroke="#252D39" strokeDasharray="3 4" vertical={false} />
      <XAxis dataKey="bit" stroke="#9BA9BC" tickLine={false} tick={{ fontSize: 12.5 }} />
      <YAxis
        stroke="#9BA9BC"
        tickLine={false}
        tick={{ fontSize: 12 }}
        unit=" ms"
      />
      <Tooltip
        formatter={(value, name, props) => {
          const algoKey = String(props.dataKey)
          const minVal = props.payload[`${algoKey}_min`]
          const maxVal = props.payload[`${algoKey}_max`]
          const stdVal = props.payload[`${algoKey}_std`]
          return [
            `${formatTime(Number(value))} (min ${formatTime(Number(minVal))} · max ${formatTime(Number(maxVal))} · σ=${Number(stdVal).toFixed(4)} ms)`,
            String(name),
          ]
        }}
        contentStyle={{
          background: '#1C232D',
          border: '1px solid #343F50',
          borderRadius: 8,
          color: '#E8EDF4',
          fontSize: 12.5,
        }}
      />
      <Legend wrapperStyle={{ paddingTop: 12 }} />
      {series}
    </>
  )

  return (
    <section className="surface-panel pg-enter" aria-label="Median bajarilish vaqti diagrammasi">
      <div className="toolbar-row">
        <div>
          <h2 style={{ margin: 0, fontSize: 18 }}>Median bajarilish vaqti</h2>
          <p className="panel-subtitle">
            {trials} takrorlash · {rounds} raund · bir xil nomzodlar ustida o‘lchovlar
          </p>
        </div>

        <div className="segmented" role="group" aria-label="Grafik turi">
          <button
            type="button"
            className={chartStyle === 'bar' ? 'active' : ''}
            onClick={() => onChangeChartStyle('bar')}
          >
            Ustunli grafik
          </button>
          <button
            type="button"
            className={chartStyle === 'line' ? 'active' : ''}
            onClick={() => onChangeChartStyle('line')}
          >
            Diskret chiziq
          </button>
        </div>
      </div>

      <div className="toolbar-row" style={{ marginBottom: 12 }}>
        <div className="segmented" role="group" aria-label="Nomzod turi">
          <button
            type="button"
            className={candidateType === 'Tub nomzod' ? 'active' : ''}
            onClick={() => onChangeCandidateType('Tub nomzod')}
          >
            Ehtimoliy tub nomzod
          </button>
          <button
            type="button"
            className={candidateType !== 'Tub nomzod' ? 'active' : ''}
            onClick={() => onChangeCandidateType('Murakkab (semiprime)')}
          >
            Murakkab yarimtub (p × q)
          </button>
        </div>
      </div>

      <div style={{ width: '100%', height: 340 }}>
        <ResponsiveContainer width="100%" height={340}>
          {chartStyle === 'bar' ? (
            <BarChart data={chartData} margin={{ top: 16, right: 16, bottom: 8, left: 0 }}>
              {commonChildren}
            </BarChart>
          ) : (
            <LineChart data={chartData} margin={{ top: 16, right: 16, bottom: 8, left: 0 }}>
              {commonChildren}
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>

      <p className="chart-caption">
        Chiziqli rejimda oraliq bit uzunliklari interpolyatsiya qilinmaydi; faqat sinovdan o‘tgan
        nuqtalar bog‘lanadi. Min/Max va standart og‘ish (σ) ko‘rsatkichda va jadvalda keltirilgan.
      </p>
    </section>
  )
}
