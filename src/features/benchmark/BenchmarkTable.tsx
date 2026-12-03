import { useEffect, useRef, useState } from 'react'
import { Check, Download } from 'lucide-react'
import type { BenchmarkRow } from '../../domain/contracts'
import { ALGO_LABELS, buildBenchmarkCsv, formatTime } from '../../domain/mathFormat'

interface BenchmarkTableProps {
  rows: BenchmarkRow[]
}

export function BenchmarkTable({ rows }: BenchmarkTableProps) {
  const [exportError, setExportError] = useState('')
  const [exported, setExported] = useState(false)
  const exportTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (exportTimerRef.current) window.clearTimeout(exportTimerRef.current)
    }
  }, [])

  function downloadCsv() {
    setExportError('')
    try {
      const csv = buildBenchmarkCsv(rows)
      const blob = new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'primeguard_benchmark.csv'
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      setExported(true)
      if (exportTimerRef.current) window.clearTimeout(exportTimerRef.current)
      exportTimerRef.current = window.setTimeout(() => setExported(false), 2000)
    } catch {
      setExportError('CSV faylini yaratishda xatolik yuz berdi.')
    }
  }

  return (
    <section className="surface-panel pg-enter" aria-label="Samaradorlik sinovi statistik jadvali">
      <div className="panel-header">
        <div>
          <h2>To‘liq statistik natijalar</h2>
          <p className="panel-subtitle">
            Barcha bit uzunliklari bo‘yicha median, o‘rtacha, standart og‘ish, diapazon, haqiqiy
            bajarilgan raundlar va xulosa barqarorligi.
          </p>
        </div>

        <button
          type="button"
          className={`btn-secondary ${exported ? 'is-confirmed' : ''}`}
          onClick={downloadCsv}
        >
          {exported ? <Check size={15} aria-hidden="true" /> : <Download size={15} aria-hidden="true" />}
          {exported ? 'CSV yuklandi' : 'CSV yuklash'}
        </button>
      </div>

      {exportError && (
        <div className="inline-notice error" role="alert">
          {exportError}
        </div>
      )}

      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th>Bit</th>
              <th>Nomzod turi</th>
              <th>Algoritm</th>
              <th>Median</th>
              <th>O‘rtacha</th>
              <th>Og‘ish (σ)</th>
              <th>Min – Max</th>
              <th>Raundlar (o‘rt / min–max)</th>
              <th>Xulosa</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => (
              <tr key={`${row.Bit_Length}-${row.Candidate_Type}-${row.Algorithm}-${idx}`}>
                <td className="mono tabular">{row.Bit_Length}</td>
                <td>
                  {row.Candidate_Type === 'Murakkab (semiprime)'
                    ? 'Murakkab (p × q)'
                    : 'Ehtimoliy tub'}
                </td>
                <td>{ALGO_LABELS[row.Algorithm]}</td>
                <td className="mono tabular">{formatTime(row.Median_Time_ms)}</td>
                <td className="mono tabular">{formatTime(row.Avg_Time_ms)}</td>
                <td className="mono tabular">{formatTime(row.Std_Dev_ms)}</td>
                <td className="mono tabular">
                  {row.Min_Time_ms.toFixed(4)} – {row.Max_Time_ms.toFixed(4)} ms
                </td>
                <td className="mono tabular">
                  {row.Avg_Rounds_Run} / {row.Rounds} ({row.Min_Rounds_Run}–{row.Max_Rounds_Run})
                </td>
                <td>
                  {row.Verdict_Consistency === 'Mixed'
                    ? 'Turlicha'
                    : row.Verdict === 'Composite'
                      ? 'Aniq murakkab'
                      : 'Ehtimoliy tub'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="chart-caption">
        Nomzod generatsiyasi va dastlabki qizdirish (warm-up) o‘lchovga kiritilmaydi. Kuzatilgan
        vaqtlar apparat ta’minoti, protsessor yuklamasi, tasodifiy asoslar hamda muddatidan oldin
        to‘xtashlarga bog‘liq bo‘lib, asimptotik murakkablik isboti hisoblanmaydi.
      </p>
    </section>
  )
}
