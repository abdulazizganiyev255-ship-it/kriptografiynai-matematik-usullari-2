import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { AlgorithmResult } from '../../domain/contracts'
import { ALGO_HEX_COLORS, ALGO_LABELS, formatTime } from '../../domain/mathFormat'

interface RuntimeChartProps {
  results: AlgorithmResult[]
}

export function RuntimeChart({ results }: RuntimeChartProps) {
  const chartData = results.map(item => ({
    algorithm: item.algorithm,
    name: ALGO_LABELS[item.algorithm],
    ms: Math.max(0, item.elapsed_ms),
    color: ALGO_HEX_COLORS[item.algorithm],
  }))

  return (
    <section className="surface-panel" aria-label="Bajarilish vaqti diagrammasi">
      <div className="panel-header">
        <div>
          <h2>Bir martalik bajarilish vaqti</h2>
          <p className="panel-subtitle">
            Ushbu sinov davomida o‘lchangan millisekund vaqtlar (algoritmlar bo‘yicha).
          </p>
        </div>
      </div>

      <div style={{ width: '100%', height: 280 }}>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={chartData} margin={{ top: 16, right: 12, bottom: 8, left: -12 }}>
            <CartesianGrid stroke="#252D39" strokeDasharray="3 4" vertical={false} />
            <XAxis
              dataKey="name"
              stroke="#9BA9BC"
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 12.5 }}
            />
            <YAxis
              stroke="#9BA9BC"
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 12 }}
              unit=" ms"
            />
            <Tooltip
              formatter={value => [formatTime(Number(value ?? 0)), 'Vaqt']}
              contentStyle={{
                background: '#1C232D',
                border: '1px solid #343F50',
                borderRadius: 8,
                color: '#E8EDF4',
                fontSize: 13,
              }}
            />
            <Bar dataKey="ms" name="Vaqt (ms)" radius={[6, 6, 0, 0]} maxBarSize={56}>
              {chartData.map(entry => (
                <Cell key={entry.algorithm} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <p className="chart-caption">
        Eslatma: bu bir martalik o‘lchov bo‘lib, tizim yuklamasiga bog‘liq. Ko‘p takrorli taqqoslash
        uchun “Algoritmlarni taqqoslash” sahifasidan foydalaning.
      </p>
    </section>
  )
}
