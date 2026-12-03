import { useEffect, useRef, useState } from 'react'
import { Check, Download, FileJson } from 'lucide-react'
import type { BenchmarkResponse } from '../../domain/contracts'
import {
  ALGO_LABELS,
  buildBenchmarkCsv,
  buildBenchmarkTrialsCsv,
  formatTime,
  smallNumber,
} from '../../domain/mathFormat'

interface BenchmarkTableProps {
  report: BenchmarkResponse
}

type ExportKind = 'summary_csv' | 'trials_csv' | 'json' | null

function triggerDownload(filename: string, content: string | BlobPart[], mimeType: string) {
  const blob = new Blob(Array.isArray(content) ? content : [content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function BenchmarkTable({ report }: BenchmarkTableProps) {
  const { rows, candidates, trials_log: trialsLog, config } = report
  const [exportError, setExportError] = useState('')
  const [exportedKind, setExportedKind] = useState<ExportKind>(null)
  const exportTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (exportTimerRef.current) window.clearTimeout(exportTimerRef.current)
    }
  }, [])

  function markExported(kind: ExportKind) {
    setExportedKind(kind)
    if (exportTimerRef.current) window.clearTimeout(exportTimerRef.current)
    exportTimerRef.current = window.setTimeout(() => setExportedKind(null), 2000)
  }

  function downloadSummaryCsv() {
    setExportError('')
    try {
      const csv = buildBenchmarkCsv(rows)
      triggerDownload('primeguard_benchmark.csv', ['\ufeff', csv], 'text/csv;charset=utf-8')
      markExported('summary_csv')
    } catch {
      setExportError('Umumiy CSV faylini yaratishda xatolik yuz berdi.')
    }
  }

  function downloadTrialsCsv() {
    setExportError('')
    try {
      const csv = buildBenchmarkTrialsCsv(trialsLog)
      triggerDownload(
        'primeguard_benchmark_trials.csv',
        ['\ufeff', csv],
        'text/csv;charset=utf-8',
      )
      markExported('trials_csv')
    } catch {
      setExportError('Xom o‘lchovlar CSV faylini yaratishda xatolik yuz berdi.')
    }
  }

  function downloadFullJson() {
    setExportError('')
    try {
      const json = JSON.stringify(report, null, 2)
      triggerDownload(
        'primeguard_benchmark_report.json',
        json,
        'application/json;charset=utf-8',
      )
      markExported('json')
    } catch {
      setExportError('Ilmiy JSON hisobotini yaratishda xatolik yuz berdi.')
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

        <div className="export-actions-group">
          <button
            type="button"
            className={`btn-secondary ${exportedKind === 'summary_csv' ? 'is-confirmed' : ''}`}
            onClick={downloadSummaryCsv}
          >
            {exportedKind === 'summary_csv' ? (
              <Check size={15} aria-hidden="true" />
            ) : (
              <Download size={15} aria-hidden="true" />
            )}
            {exportedKind === 'summary_csv' ? 'Umumiy CSV yuklandi' : 'Umumiy CSV'}
          </button>

          <button
            type="button"
            className={`btn-secondary ${exportedKind === 'trials_csv' ? 'is-confirmed' : ''}`}
            onClick={downloadTrialsCsv}
            disabled={trialsLog.length === 0}
          >
            {exportedKind === 'trials_csv' ? (
              <Check size={15} aria-hidden="true" />
            ) : (
              <Download size={15} aria-hidden="true" />
            )}
            {exportedKind === 'trials_csv' ? 'Xom CSV yuklandi' : 'Xom o‘lchovlar CSV'}
          </button>

          <button
            type="button"
            className={`btn-secondary ${exportedKind === 'json' ? 'is-confirmed' : ''}`}
            onClick={downloadFullJson}
          >
            {exportedKind === 'json' ? (
              <Check size={15} aria-hidden="true" />
            ) : (
              <FileJson size={15} aria-hidden="true" />
            )}
            {exportedKind === 'json' ? 'JSON yuklandi' : 'Ilmiy hisobot JSON'}
          </button>
        </div>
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

      <details className="evidence-disclosure">
        <summary>
          Tajriba dalillari: {candidates.length} ta tekshirilgan nomzod va {trialsLog.length} ta
          xom o‘lchov qaydi
        </summary>
        <div className="evidence-disclosure-body">
          <p className="chart-caption" style={{ marginTop: 0, marginBottom: 10 }}>
            Konfiguratsiya: {config.bit_sizes.join(', ')} bit · k = {config.k} raund ·{' '}
            {config.trials} takrorlash · muhit: {config.runtime ?? 'nodejs-bigint'}
            {config.timestamp_iso ? ` · ${config.timestamp_iso}` : ''}
          </p>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Bit guruhi</th>
                  <th>Nomzod turi</th>
                  <th>Haqiqiy bit / raqam</th>
                  <th>Tekshirilgan son qiymati</th>
                </tr>
              </thead>
              <tbody>
                {candidates.map((cand, idx) => (
                  <tr key={`${cand.bit_length}-${cand.candidate_type}-${idx}`}>
                    <td className="mono tabular">{cand.bit_length}</td>
                    <td>{cand.candidate_type}</td>
                    <td className="mono tabular">
                      {cand.bit_length_actual} bit / {cand.digit_length} raqam
                    </td>
                    <td className="mono" title={cand.value}>
                      {smallNumber(cand.value, 18)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </details>

      <p className="chart-caption">
        Nomzod generatsiyasi va dastlabki qizdirish (warm-up) o‘lchovga kiritilmaydi. Kuzatilgan
        vaqtlar apparat ta’minoti, protsessor yuklamasi, tasodifiy asoslar hamda muddatidan oldin
        to‘xtashlarga bog‘liq bo‘lib, asimptotik murakkablik isboti hisoblanmaydi.
      </p>
    </section>
  )
}
