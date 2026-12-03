import { useEffect, useRef, useState } from 'react'
import { Play } from 'lucide-react'
import { InlineNotice } from '../components/feedback/InlineNotice'
import type { BenchmarkResponse } from '../domain/contracts'
import {
  BENCHMARK_BIT_OPTIONS,
  BENCHMARK_MAX_ROUNDS,
  BENCHMARK_MAX_TRIALS,
  BENCHMARK_MIN_ROUNDS,
  BENCHMARK_MIN_TRIALS,
  clampBenchmarkRounds,
  validateRoundCount,
} from '../domain/validation'
import { BenchmarkChart, type ChartStyle } from '../features/benchmark/BenchmarkChart'
import { BenchmarkTable } from '../features/benchmark/BenchmarkTable'
import { api } from '../services/api'

interface BenchmarkPageProps {
  inheritedRounds: number
}

export function BenchmarkPage({ inheritedRounds }: BenchmarkPageProps) {
  const [bits, setBits] = useState<number[]>([64, 128, 256])
  const [roundsText, setRoundsText] = useState<string>(() =>
    String(clampBenchmarkRounds(inheritedRounds)),
  )
  const [trialsText, setTrialsText] = useState<string>('10')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [data, setData] = useState<BenchmarkResponse | null>(null)
  const [candidateType, setCandidateType] = useState<string>('Tub nomzod')
  const [chartStyle, setChartStyle] = useState<ChartStyle>('bar')

  const activeRequestRef = useRef<AbortController | null>(null)
  const requestIdRef = useRef(0)

  useEffect(() => {
    setRoundsText(String(clampBenchmarkRounds(inheritedRounds)))
  }, [inheritedRounds])

  useEffect(() => {
    return () => {
      activeRequestRef.current?.abort()
    }
  }, [])

  function toggleBit(bit: number) {
    setBits(prev => {
      if (prev.includes(bit)) {
        return prev.filter(item => item !== bit)
      }
      if (prev.length >= 3) {
        return prev
      }
      return [...prev, bit].sort((a, b) => a - b)
    })
  }

  async function runExperiment() {
    if (bits.length === 0) {
      setError('Kamida bitta bit uzunligini tanlang.')
      return
    }
    const roundsErr = validateRoundCount(roundsText, BENCHMARK_MIN_ROUNDS, BENCHMARK_MAX_ROUNDS)
    if (roundsErr) {
      setError(roundsErr)
      return
    }
    const trialsNum = Number(trialsText)
    if (
      !Number.isInteger(trialsNum) ||
      trialsNum < BENCHMARK_MIN_TRIALS ||
      trialsNum > BENCHMARK_MAX_TRIALS
    ) {
      setError(
        `Takrorlashlar soni ${BENCHMARK_MIN_TRIALS} dan ${BENCHMARK_MAX_TRIALS} gacha butun son bo‘lishi kerak.`,
      )
      return
    }

    activeRequestRef.current?.abort()
    const controller = new AbortController()
    activeRequestRef.current = controller
    const currentId = ++requestIdRef.current

    setLoading(true)
    setError('')

    try {
      const response = await api.benchmark(bits, Number(roundsText), trialsNum, controller.signal)
      if (currentId !== requestIdRef.current) return
      setData(response)
    } catch (problem) {
      if (problem instanceof DOMException && problem.name === 'AbortError') return
      if (currentId !== requestIdRef.current) return
      setError(problem instanceof Error ? problem.message : 'Samaradorlik sinovi xatosi')
    } finally {
      if (currentId === requestIdRef.current) {
        setLoading(false)
      }
    }
  }

  return (
    <div className="workspace workspace-stack">
      <header className="page-header">
        <span className="section-kicker">02 · Algoritmlarni taqqoslash</span>
        <h1>Algoritmlar samaradorligi laboratoriyasi</h1>
        <p>
          Har bir guruhda aynan bir xil ehtimoliy tub hamda murakkab (yarimtub p × q) nomzodlar
          ustida uch algoritmning bajarilish vaqtini va erta to‘xtash xatti-harakatini o‘lchang.
        </p>
      </header>

      <div className="layer-divider" aria-hidden="true">
        <span>01 · Eksperimentni sozlash va bajarish</span>
      </div>

      <section className="surface-panel" aria-label="Samaradorlik sinovi parametrlari">
        <div className="panel-header">
          <div>
            <h2>Eksperiment parametrlari</h2>
            <p className="panel-subtitle">
              Sozlash → Bajarish → Taqqoslash → Talqin → Eksport. Bir vaqtda ko‘pi bilan 3 ta bit
              uzunligi tanlanishi mumkin.
            </p>
          </div>
        </div>

        <div className="benchmark-controls-grid">
          <fieldset style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
            <legend style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>
              Bit uzunliklari
            </legend>
            <div className="bit-options">
              {BENCHMARK_BIT_OPTIONS.map(bit => (
                <label
                  key={bit}
                  className={`bit-option ${bits.includes(bit) ? 'selected' : ''}`}
                >
                  <input
                    type="checkbox"
                    checked={bits.includes(bit)}
                    onChange={() => toggleBit(bit)}
                  />
                  <span className="mono">{bit} bit</span>
                </label>
              ))}
            </div>
          </fieldset>

          <label className="control-group">
            <span>Raundlar (5–64)</span>
            <input
              type="text"
              inputMode="numeric"
              className="number-small-input mono"
              value={roundsText}
              onChange={event => setRoundsText(event.target.value)}
            />
          </label>

          <label className="control-group">
            <span>Takrorlash (3–12)</span>
            <input
              type="text"
              inputMode="numeric"
              className="number-small-input mono"
              value={trialsText}
              onChange={event => setTrialsText(event.target.value)}
            />
          </label>

          <button
            type="button"
            className="btn-primary"
            onClick={runExperiment}
            disabled={loading}
          >
            <Play size={16} aria-hidden="true" />
            {loading ? 'Sinov bajarilmoqda…' : 'Tezlikni tekshirish'}
          </button>
        </div>

        <p className="chart-caption">
          Generatsiya va dastlabki qizdirish vaqti o‘lchovdan chiqarib tashlanadi. Katta tub
          nomzodlar ehtimoliy Miller–Rabin sinovi bilan yaratiladi (deterministik sertifikat emas).
        </p>
      </section>

      {error && <InlineNotice variant="error" message={error} />}

      {loading && (
        <section className="loading-panel pg-enter" role="status" aria-live="polite">
          <div className="loading-panel-head">
            <span>Samaradorlik o‘lchovlari bajarilmoqda…</span>
            <span className="loading-panel-sub">
              {bits.join(', ')} bit · {roundsText} raund · {trialsText} takrorlash
            </span>
          </div>
          <div className="loading-bar-track" aria-hidden="true">
            <div className="loading-bar-runner" />
          </div>
        </section>
      )}

      {!data && !loading && (
        <section className="ready-guide" aria-label="Samaradorlik sinovi bosqichlari">
          <div className="ready-step">
            <span className="ready-step-num">01</span>
            <strong>Bit uzunligini tanlang</strong>
            <span>64 dan 512 bitgacha bo‘lgan 1–3 ta guruhni belgilang.</span>
          </div>
          <div className="ready-step">
            <span className="ready-step-num">02</span>
            <strong>Raund va takrorlashni sozlang</strong>
            <span>Barcha algoritmlar bir xil nomzod va raundlarda sinovdan o‘tadi.</span>
          </div>
          <div className="ready-step">
            <span className="ready-step-num">03</span>
            <strong>Taqqoslang va yuklab oling</strong>
            <span>Median, og‘ish (σ), erta to‘xtash va CSV natijalarni tahlil qiling.</span>
          </div>
        </section>
      )}

      {data && (
        <>
          <div className="layer-divider" aria-hidden="true">
            <span>02 · Taqqoslash, talqin va eksport</span>
          </div>

          <BenchmarkChart
            rows={data.rows}
            candidateType={candidateType}
            chartStyle={chartStyle}
            trials={data.config.trials}
            rounds={data.config.k}
            onChangeCandidateType={setCandidateType}
            onChangeChartStyle={setChartStyle}
          />
          <BenchmarkTable rows={data.rows} />
        </>
      )}
    </div>
  )
}
