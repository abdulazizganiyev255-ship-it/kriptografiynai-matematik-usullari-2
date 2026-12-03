import { useMemo, useState } from 'react'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { MathFormula } from '../../components/controls/MathFormula'
import { InlineNotice } from '../../components/feedback/InlineNotice'
import { ALGO_HEX_COLORS, formatTheoreticalBound } from '../../domain/mathFormat'
import { MAX_ROUNDS, MIN_ROUNDS } from '../../domain/validation'

interface ProbabilityExplorerProps {
  initialK?: number
}

const LOG10_2 = Math.log10(2)
const LOG10_4 = Math.log10(4)
const BASE_MILESTONES = [1, 5, 10, 20, 32, 40, 64]

export function ProbabilityExplorer({ initialK = 20 }: ProbabilityExplorerProps) {
  const [theoreticalK, setTheoreticalK] = useState<number>(
    Math.max(MIN_ROUNDS, Math.min(MAX_ROUNDS, initialK)),
  )
  const [viewMode, setViewMode] = useState<'chart' | 'table'>('chart')

  const curveData = useMemo(() => {
    const points: Array<{
      k: number
      ssNegLog10: number
      mrNegLog10: number
      ssLabel: string
      mrLabel: string
    }> = []
    for (let k = 1; k <= 64; k++) {
      points.push({
        k,
        ssNegLog10: Number((k * LOG10_2).toFixed(3)),
        mrNegLog10: Number((k * LOG10_4).toFixed(3)),
        ssLabel: formatTheoreticalBound(2, k),
        mrLabel: formatTheoreticalBound(4, k),
      })
    }
    return points
  }, [])

  const milestoneRows = useMemo(() => {
    const keys = Array.from(new Set([...BASE_MILESTONES, theoreticalK])).sort((a, b) => a - b)
    return keys.map(k => ({
      k,
      mrExact: `≤ 4⁻${k}`,
      mrApprox: formatTheoreticalBound(4, k),
      ssExact: `≤ 2⁻${k}`,
      ssApprox: formatTheoreticalBound(2, k),
      isSelected: k === theoreticalK,
    }))
  }, [theoreticalK])

  const ssBoundText = useMemo(() => formatTheoreticalBound(2, theoreticalK), [theoreticalK])
  const mrBoundText = useMemo(() => formatTheoreticalBound(4, theoreticalK), [theoreticalK])

  return (
    <section className="surface-panel" aria-label="Nazariy xatolik chegaralari tadqiqotchisi">
      <div className="panel-header">
        <div>
          <h2>Nazariy xatolik chegaralari</h2>
          <p className="panel-subtitle">
            Mustaqil va bir tekis tanlangan asoslarda murakkab sonning tasodifan barcha k ta
            raunddan o‘tib ketish ehtimoli uchun nazariy yuqori chegaralar.
          </p>
        </div>

        <div className="segmented" role="group" aria-label="Ko‘rinish rejimi">
          <button
            type="button"
            className={viewMode === 'chart' ? 'active' : ''}
            onClick={() => setViewMode('chart')}
          >
            Grafik ko‘rinishi
          </button>
          <button
            type="button"
            className={viewMode === 'table' ? 'active' : ''}
            onClick={() => setViewMode('table')}
          >
            Jadval ko‘rinishi
          </button>
        </div>
      </div>

      <div className="probability-grid">
        <div>
          <div className="slider-field">
            <div className="slider-header">
              <label htmlFor="theoretical-k-slider" style={{ fontSize: 13.5, fontWeight: 600 }}>
                Raundlar soni (nazariy k)
              </label>
              <span className="mono" style={{ fontSize: 14, color: 'var(--accent-primary)' }}>
                k = {theoreticalK}
              </span>
            </div>
            <input
              id="theoretical-k-slider"
              className="range-slider"
              type="range"
              min={MIN_ROUNDS}
              max={MAX_ROUNDS}
              step={1}
              value={theoreticalK}
              onChange={event => setTheoreticalK(Number(event.target.value))}
            />
            <div
              className="input-telemetry tabular"
              style={{ justifyContent: 'space-between', marginTop: 4 }}
            >
              <span>k = 1</span>
              <span>k = 20</span>
              <span>k = 40</span>
              <span>k = 64</span>
            </div>
          </div>

          {viewMode === 'chart' ? (
            <>
              <div style={{ width: '100%', height: 290 }}>
                <ResponsiveContainer width="100%" height={290}>
                  <LineChart data={curveData} margin={{ top: 12, right: 16, bottom: 12, left: 0 }}>
                    <CartesianGrid stroke="#252D39" strokeDasharray="3 4" />
                    <XAxis
                      dataKey="k"
                      stroke="#9BA9BC"
                      tickLine={false}
                      tick={{ fontSize: 12 }}
                      label={{
                        value: 'Raundlar soni (k)',
                        position: 'insideBottom',
                        offset: -6,
                        fill: '#9BA9BC',
                        fontSize: 12,
                      }}
                    />
                    <YAxis
                      stroke="#9BA9BC"
                      tickLine={false}
                      tick={{ fontSize: 12 }}
                      tickFormatter={val => (val === 0 ? '10⁰' : `10⁻${Math.round(val)}`)}
                      label={{
                        value: 'Logarifmik chegara',
                        angle: -90,
                        position: 'insideLeft',
                        fill: '#9BA9BC',
                        fontSize: 12,
                      }}
                    />
                    <Tooltip
                      labelFormatter={label => `k = ${label} raund`}
                      formatter={(_value, name, props) => {
                        if (name === 'Solovay–Strassen: 2⁻ᵏ') {
                          return [props.payload.ssLabel, 'Solovay–Strassen (≤ 2⁻ᵏ)']
                        }
                        return [props.payload.mrLabel, 'Miller–Rabin (≤ 4⁻ᵏ)']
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
                    <ReferenceLine
                      x={theoreticalK}
                      stroke="#E4BB73"
                      strokeDasharray="4 4"
                      label={{
                        value: `k=${theoreticalK}`,
                        position: 'top',
                        fill: '#E4BB73',
                        fontSize: 11.5,
                      }}
                    />
                    <Line
                      type="linear"
                      dataKey="ssNegLog10"
                      name="Solovay–Strassen: 2⁻ᵏ"
                      stroke={ALGO_HEX_COLORS['Solovay-Strassen']}
                      strokeWidth={2}
                      dot={false}
                    />
                    <Line
                      type="linear"
                      dataKey="mrNegLog10"
                      name="Miller–Rabin: 4⁻ᵏ"
                      stroke={ALGO_HEX_COLORS['Miller-Rabin']}
                      strokeWidth={2.25}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <p className="chart-caption">
                Vertikal o‘q logarifmik miqyosda (10⁻ᵐ) ko‘rsatilgan: egri chiziq yuqoriga
                ko‘tarilgani sayin nazariy xatolik chegarasi eksponensial tarzda kichiklashadi.
              </p>
            </>
          ) : (
            <div className="table-scroll" style={{ marginTop: 8 }}>
              <table className="data-table" aria-label="Nazariy xatolik chegaralari jadvali">
                <thead>
                  <tr>
                    <th>Raundlar (k)</th>
                    <th>Miller–Rabin (≤ 4⁻ᵏ)</th>
                    <th>Solovay–Strassen (≤ 2⁻ᵏ)</th>
                    <th>Ferma</th>
                  </tr>
                </thead>
                <tbody>
                  {milestoneRows.map(row => (
                    <tr
                      key={row.k}
                      style={
                        row.isSelected
                          ? { background: 'var(--accent-tint)' }
                          : undefined
                      }
                    >
                      <td className="mono tabular">
                        k = {row.k}
                        {row.isSelected ? ' (tanlangan)' : ''}
                      </td>
                      <td className="mono tabular">
                        {row.mrExact} ≈ {row.mrApprox}
                      </td>
                      <td className="mono tabular">
                        {row.ssExact} ≈ {row.ssApprox}
                      </td>
                      <td>Universal chegara yo‘q</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="bound-cards">
          <div className="bound-row">
            <div className="bound-row-head">
              <span style={{ color: ALGO_HEX_COLORS['Miller-Rabin'] }}>Miller–Rabin</span>
              <span className="bound-value">≤ 4⁻{theoreticalK}</span>
            </div>
            <MathFormula
              value={`\\le 4^{-${theoreticalK}} \\approx ${mrBoundText.replace('×', '\\times')}`}
              displayMode={false}
              className="math-inline"
            />
            <p className="bound-note">
              Har bir mustaqil raundda murakkab son uchun noto‘g‘ri musbat ehtimol kamida 4 barobar
              kamayadi.
            </p>
          </div>

          <div className="bound-row">
            <div className="bound-row-head">
              <span style={{ color: ALGO_HEX_COLORS['Solovay-Strassen'] }}>Solovay–Strassen</span>
              <span className="bound-value">≤ 2⁻{theoreticalK}</span>
            </div>
            <MathFormula
              value={`\\le 2^{-${theoreticalK}} \\approx ${ssBoundText.replace('×', '\\times')}`}
              displayMode={false}
              className="math-inline"
            />
            <p className="bound-note">
              Har bir mustaqil raundda Eyler–Yakobi yolg‘onchilarining ulushi 1/2 dan oshmaydi.
            </p>
          </div>

          <div className="bound-row">
            <div className="bound-row-head">
              <span style={{ color: ALGO_HEX_COLORS.Fermat }}>Ferma</span>
              <span className="bound-value">Universal chegara yo‘q</span>
            </div>
            <p className="bound-note">
              Karmaykl sonlari o‘zaro tub barcha asoslarda Ferma tengligini qanoatlantirgani uchun
              universal 2⁻ᵏ chegarasi qo‘llanilmaydi.
            </p>
          </div>
        </div>
      </div>

      <InlineNotice
        variant="info"
        message="Bu qiymatlar berilgan shartlarda murakkab sonning tasodifan o‘tib ketishi uchun nazariy yuqori chegaradir. Ular muayyan sonning tublik ehtimolini, amaliy o‘lchov aniqligini yoki avval o‘tkazilgan sinov natijasini o‘zgartirmaydi."
      />
    </section>
  )
}
