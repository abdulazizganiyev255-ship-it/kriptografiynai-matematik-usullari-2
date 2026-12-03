import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import katex from 'katex'
import {
  Activity, ArrowRight, BarChart3, BookOpen, Check, ChevronLeft, ChevronRight,
  CircleAlert, Clock3, Copy, Download, FileJson, FlaskConical, Layers3, Menu, Play,
  RefreshCw, Search, Shield, ShieldCheck, Sigma, Sparkles, X,
} from 'lucide-react'
import {
  api, formatTime, smallNumber, validateIntegerString,
  type AlgorithmName, type AlgorithmResult, type BenchmarkResponse, type BenchmarkRow,
  type CarmichaelResponse, type CheckResponse, type TraceResponse, type Verdict,
} from './api'
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from 'recharts'

type Page = 'check' | 'compare'
type ChartStyle = 'bar' | 'line'
type ApiHealth = 'checking' | 'online' | 'offline'

const PRIME_127 = '170141183460469231731687303715884105727'
const PALETTE: Record<AlgorithmName, string> = {
  Fermat: '#9B8AFB',
  'Solovay-Strassen': '#2CCBF2',
  'Miller-Rabin': '#E27CE8',
}
const ALGO_LABEL: Record<AlgorithmName, string> = {
  Fermat: 'Ferma (Fermat)',
  'Solovay-Strassen': 'Solovay–Strassen',
  'Miller-Rabin': 'Miller–Rabin',
}
const ALGO_SYMBOL: Record<AlgorithmName, string> = {
  Fermat: 'aⁿ⁻¹',
  'Solovay-Strassen': '(a/n)',
  'Miller-Rabin': '2ˢ·d',
}

function statusText(verdict: Verdict): string {
  if (verdict === 'composite') return 'Aniq murakkab son'
  if (verdict === 'verified_prime') return 'Aniq tub son'
  return 'Ehtimoliy tub son'
}

function downloadJSON(data: CheckResponse) {
  const payload = JSON.stringify(data, null, 2)
  const url = URL.createObjectURL(new Blob([payload], { type: 'application/json;charset=utf-8' }))
  const element = document.createElement('a')
  element.href = url
  element.download = `primeguard_check_${data.bit_length}bit.json`
  document.body.appendChild(element)
  element.click()
  element.remove()
  URL.revokeObjectURL(url)
}

function AlgorithmCard({ result }: { result: AlgorithmResult }) {
  const shownStatus = result.verdict === 'Prime'
    ? 'Aniq tub'
    : result.is_prime ? 'Ehtimoliy tub' : 'Aniq murakkab'
  const witness = result.logs.find(log => !log.passed)
  const witnessLabel = witness
    ? smallNumber(witness.witness_a, 9)
    : result.pre_filtered
      ? (result.is_prime ? 'Kichik tublar ro‘yxati' : 'Dastlabki bo‘linishda')
      : 'Topilmadi'

  return (
    <article
      className={'algo-card ' + (result.is_prime ? 'algo-prime' : 'algo-composite')}
      style={{ '--algorithm': PALETTE[result.algorithm] } as React.CSSProperties}
    >
      <div className="algo-top">
        <span className="algo-brand">
          <span className="algo-symbol" aria-hidden="true">
            {ALGO_SYMBOL[result.algorithm]}
          </span>
          <strong>{ALGO_LABEL[result.algorithm]}</strong>
        </span>
        <span className={'status-small ' + (result.is_prime ? 'is-prime' : 'is-composite')}>
          {result.is_prime ? <Check size={14} aria-hidden="true" /> : <CircleAlert size={14} aria-hidden="true" />}
          {shownStatus}
        </span>
      </div>
      <dl className="result-details">
        <div>
          <dt><Clock3 size={15} aria-hidden="true" /> Bajarilish vaqti</dt>
          <dd className="tabular">{formatTime(result.elapsed_ms)}</dd>
        </div>
        <div>
          <dt><Activity size={15} aria-hidden="true" /> Bajarilgan raundlar</dt>
          <dd className="tabular">{result.rounds_run} / {result.rounds_requested}</dd>
        </div>
        <div>
          <dt><Shield size={15} aria-hidden="true" /> Nazariy xatolik chegarasi</dt>
          <dd>{result.pre_filtered ? 'Aniq tekshiruv' : result.algorithm === 'Fermat' ? 'Universal chegara yo‘q' : result.error_bound}</dd>
        </div>
        <div>
          <dt><Sigma size={15} aria-hidden="true" /> Murakkablik guvohi</dt>
          <dd title={witness?.witness_a}>{witnessLabel}</dd>
        </div>
      </dl>
    </article>
  )
}

function MathFormula({ value }: { value: string }) {
  const markup = useMemo(() => katex.renderToString(value, {
    displayMode: true, throwOnError: false, trust: false, strict: 'ignore',
  }), [value])
  return <div className="math-expression" dangerouslySetInnerHTML={{ __html: markup }} />
}

function RoundExplorer({ data }: { data: CheckResponse }) {
  const [algorithm, setAlgorithm] = useState<AlgorithmName>('Miller-Rabin')
  const [round, setRound] = useState(1)
  const [step, setStep] = useState(0)
  const [trace, setTrace] = useState<TraceResponse | null>(null)
  const [traceError, setTraceError] = useState('')
  const [showTable, setShowTable] = useState(false)
  const selected = data.algorithms.find(item => item.algorithm === algorithm)
  const record = selected?.logs.find(item => item.round_idx === round) ?? selected?.logs[0]

  useEffect(() => {
    setStep(0)
    setTrace(null)
    setTraceError('')
    if (!record) return
    const controller = new AbortController()
    api.trace(data.n, algorithm, record, controller.signal)
      .then(setTrace)
      .catch(error => {
        if (error instanceof DOMException && error.name === 'AbortError') return
        setTraceError(error instanceof Error ? error.message : 'Hisoblash xatosi')
      })
    return () => controller.abort()
  }, [data.n, algorithm, record])

  const steps = trace?.steps ?? []
  const activeStep = steps[Math.min(step, steps.length - 1)]
  const progressRatio = steps.length > 0 ? (step + 1) / steps.length : 0

  const selectAlgo = (value: AlgorithmName) => {
    setAlgorithm(value)
    setRound(1)
    setStep(0)
  }

  return (
    <section className="panel trace-panel" aria-label="Matematik jarayon">
      <div className="section-header">
        <div>
          <span className="eyebrow">MATEMATIK LABORATORIYA</span>
          <h2>Qadam-baqadam tushuntirish</h2>
        </div>
        <span className="section-icon" aria-hidden="true"><Layers3 size={19} /></span>
      </div>
      <p className="section-note">Faqat haqiqatan bajarilgan raundlar ko‘rsatiladi. Tasodifiy asos qaytadan generatsiya qilinmaydi.</p>
      <div className="trace-toolbar">
        <label>Algoritm
          <select value={algorithm} onChange={event => selectAlgo(event.target.value as AlgorithmName)}>
            {data.algorithms.map(result => (
              <option key={result.algorithm} value={result.algorithm}>{ALGO_LABEL[result.algorithm]}</option>
            ))}
          </select>
        </label>
        {selected?.logs.length ? (
          <label>Raund
            <select value={record?.round_idx} onChange={event => { setRound(Number(event.target.value)); setStep(0) }}>
              {selected.logs.map(item => (
                <option key={item.round_idx} value={item.round_idx}>{item.round_idx} / {selected.logs.length}</option>
              ))}
            </select>
          </label>
        ) : <span className="muted-caption">Raund yo‘q — natija dastlabki bo‘linish tekshiruvida aniqlandi</span>}
      </div>
      {traceError && <div className="inline-error" role="alert">{traceError}</div>}
      {!record && <div className="empty-inline">Bu algoritmda ehtimoliy raundlar bajarilmagan.</div>}
      {record && !trace && !traceError && <div className="empty-inline">Matematik qadamlar hisoblanmoqda…</div>}
      {record && trace && activeStep && (
        <>
          <div className="trace-stage">
            <div className="trace-steps" role="list" aria-label="Hisoblash qadamlarining ro‘yxati">
              {steps.map((item, index) => (
                <button
                  key={index}
                  type="button"
                  className={'trace-item ' + (index === step ? 'active ' : '') + item.status}
                  onClick={() => setStep(index)}
                  aria-current={index === step ? 'step' : undefined}
                >
                  <span className="trace-dot">{index < step ? <Check size={12} aria-hidden="true" /> : index + 1}</span>
                  <span>{item.title}</span>
                </button>
              ))}
            </div>
            <div className="trace-detail">
              <div className="trace-detail-top">
                <span className="tabular">QADAM {step + 1} / {steps.length}</span>
                <span className={'step-tag ' + activeStep.status}>
                  {activeStep.status === 'pass' ? 'Sinovdan o‘tdi' : activeStep.status === 'fail' ? 'Murakkablik guvohi' : 'Hisoblash'}
                </span>
              </div>
              <h3>{activeStep.title}</h3>
              <MathFormula value={activeStep.formula} />
              <div className="computed-value tabular" title={activeStep.value}>{activeStep.value}</div>
              <p>{activeStep.explanation}</p>
            </div>
          </div>
          <div className="trace-footer">
            <span className="tabular">{step + 1}-qadam · {Math.round(progressRatio * 100)}%</span>
            <div className="trace-arrows">
              <button type="button" aria-label="Oldingi qadam" onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0}>
                <ChevronLeft size={18} aria-hidden="true" />
              </button>
              <button type="button" aria-label="Keyingi qadam" onClick={() => setStep(Math.min(steps.length - 1, step + 1))} disabled={step === steps.length - 1}>
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            </div>
          </div>
          <div className="step-progress" aria-hidden="true">
            <div style={{ transform: `scaleX(${progressRatio})` }} />
          </div>
          {!trace.matches_log && <div className="inline-error" role="alert">Qayta hisoblangan natija asl jurnalga mos kelmadi. Natijaga tayanmang.</div>}
          {trace.truncated && <div className="inline-warning">Uzun ketma-ketlikning dastlabki 128 qadami ko‘rsatilgan.</div>}
          <button type="button" className="text-action" onClick={() => setShowTable(value => !value)}>
            {showTable ? 'Jadvalni yashirish' : 'Raundning barcha qadamlarini ko‘rish'} <ArrowRight size={15} aria-hidden="true" />
          </button>
          {showTable && (
            <div className="table-scroll">
              <table>
                <thead><tr><th>#</th><th>Qadam</th><th>Natija</th></tr></thead>
                <tbody>
                  {steps.map((entry, index) => (
                    <tr key={index}>
                      <td className="tabular">{index + 1}</td>
                      <td>{entry.title}</td>
                      <td className="mono tabular" title={entry.value}>{smallNumber(entry.value, 20)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  )
}

function RuntimeChart({ results }: { results: AlgorithmResult[] }) {
  const chart = results.map(item => ({
    algorithm: item.algorithm,
    name: ALGO_LABEL[item.algorithm],
    ms: Math.max(0, item.elapsed_ms),
    color: PALETTE[item.algorithm],
  }))
  return (
    <section className="panel runtime-panel" aria-label="Bajarilish vaqti">
      <div className="section-header">
        <div>
          <span className="eyebrow">REAL HISOBLASH</span>
          <h2>Algoritmlar bajarilish vaqti</h2>
        </div>
        <span className="section-icon" aria-hidden="true"><BarChart3 size={19} /></span>
      </div>
      <div className="runtime-chart">
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chart} margin={{ top: 22, right: 8, bottom: 8, left: -14 }}>
            <CartesianGrid stroke="#24354D" strokeDasharray="3 5" vertical={false} />
            <XAxis dataKey="name" stroke="#9AB0CD" tickLine={false} axisLine={false} tick={{ fontSize: 12 }} />
            <YAxis stroke="#9AB0CD" tickLine={false} axisLine={false} tick={{ fontSize: 12 }} />
            <Tooltip contentStyle={{ background: '#111F36', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 10 }} />
            <Bar dataKey="ms" name="Vaqt (ms)" radius={[8, 8, 0, 0]} maxBarSize={64}>
              {chart.map(entry => (
                <Cell key={entry.algorithm} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="chart-note">Bir martalik o‘lchov. Kompyuter yuklamasiga bog‘liq; ko‘p takrorli samaradorlik sinovi o‘rnini bosmaydi.</p>
    </section>
  )
}

function getCSV(rows: BenchmarkRow[]) {
  if (rows.length === 0) return
  const columns = Object.keys(rows[0]) as (keyof BenchmarkRow)[]
  const encode = (value: unknown) => '"' + String(value ?? '').replace(/"/g, '""') + '"'
  const csv = [columns.join(','), ...rows.map(row => columns.map(name => encode(row[name])).join(','))].join('\r\n')
  const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }))
  const element = document.createElement('a')
  element.href = url
  element.download = 'primeguard_benchmark.csv'
  document.body.appendChild(element)
  element.click()
  element.remove()
  URL.revokeObjectURL(url)
}

function Benchmark({ rounds }: { rounds: number }) {
  const [bits, setBits] = useState<number[]>([64, 128, 256])
  const [k, setK] = useState(rounds)
  const [trials, setTrials] = useState(10)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [data, setData] = useState<BenchmarkResponse | null>(null)
  const [kind, setKind] = useState('Tub nomzod')
  const [chartStyle, setChartStyle] = useState<ChartStyle>('bar')

  const chartRows = useMemo(() => {
    const rows = data?.rows.filter(row => row.Candidate_Type === kind) ?? []
    const map = new Map<number, Record<string, string | number>>()
    rows.forEach(row => {
      const existing = map.get(row.Bit_Length) ?? { bit: `${row.Bit_Length} bit` }
      existing[row.Algorithm] = row.Median_Time_ms
      map.set(row.Bit_Length, existing)
    })
    return Array.from(map.values())
  }, [data, kind])

  async function run() {
    if (bits.length === 0) return setError('Kamida bitta bit uzunligini tanlang.')
    setLoading(true)
    setError('')
    try { setData(await api.benchmark(bits, k, trials)) }
    catch (problem) { setError(problem instanceof Error ? problem.message : 'Samaradorlik sinovi xatosi') }
    finally { setLoading(false) }
  }

  const series = (Object.keys(PALETTE) as AlgorithmName[]).map(name =>
    chartStyle === 'bar'
      ? <Bar key={name} dataKey={name} name={ALGO_LABEL[name]} fill={PALETTE[name]} maxBarSize={36} radius={[6, 6, 0, 0]} />
      : <Line key={name} type="monotone" dataKey={name} name={ALGO_LABEL[name]} stroke={PALETTE[name]} strokeWidth={2.75} dot={{ r: 4 }} />
  )
  const graphContent = <>
    <CartesianGrid stroke="#24354D" strokeDasharray="3 5" vertical={false} />
    <XAxis dataKey="bit" stroke="#9AB0CD" tickLine={false} axisLine={false} tick={{ fontSize: 12 }} />
    <YAxis stroke="#9AB0CD" tickLine={false} axisLine={false} tick={{ fontSize: 12 }} />
    <Tooltip contentStyle={{ background: '#111F36', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 10 }} />
    <Legend wrapperStyle={{ paddingTop: 14 }} />
    {series}
  </>

  return (
    <div className="workspace">
      <header className="page-heading">
        <span className="eyebrow">TADQIQOT · 02</span>
        <h1>Algoritmlarni taqqoslash</h1>
        <p>Bir xil nomzodlar, bir xil raundlar va takroriy o‘lchovlar yordamida uch algoritm samaradorligini xolis baholang.</p>
      </header>
      <section className="panel benchmark-controls">
        <div className="section-header">
          <div>
            <span className="eyebrow">SINOV PARAMETRLARI</span>
            <h2>Samaradorlik sinovi (Benchmark)</h2>
          </div>
          <span className="section-icon" aria-hidden="true"><BarChart3 size={19} /></span>
        </div>
        <div className="benchmark-fields">
          <fieldset>
            <legend>Bit uzunliklari</legend>
            <div className="bit-options">
              {[64, 128, 256, 512].map(bit => (
                <label className={'bit-option ' + (bits.includes(bit) ? 'selected' : '')} key={bit}>
                  <input
                    type="checkbox"
                    checked={bits.includes(bit)}
                    onChange={() => setBits(old =>
                      old.includes(bit) ? old.filter(x => x !== bit) : old.length >= 3 ? old : [...old, bit].sort((a, b) => a - b)
                    )}
                  />
                  {bit} bit
                </label>
              ))}
            </div>
            <small>Bir vaqtning o‘zida ko‘pi bilan 3 ta bit uzunligi</small>
          </fieldset>
          <label>Raundlar (k)
            <input type="number" min={5} max={64} value={k} onChange={event => setK(Math.max(5, Math.min(64, Number(event.target.value))))} />
          </label>
          <label>Takrorlashlar
            <input type="number" min={3} max={12} value={trials} onChange={event => setTrials(Math.max(3, Math.min(12, Number(event.target.value))))} />
          </label>
          <button className="button-primary" onClick={run} disabled={loading}>
            <Play size={16} aria-hidden="true" />
            {loading ? 'Sinov bajarilmoqda…' : 'Tezlikni tekshirish'}
          </button>
        </div>
        <p className="form-tip">Nomzod generatsiyasi va dastlabki qizdirish o‘lchovga kiritilmaydi. Tavsiya: 10 takrorlash, 64–256 bit.</p>
      </section>
      {error && <div className="inline-error" role="alert">{error}</div>}
      {!data && !loading && (
        <div className="empty-state">
          <BarChart3 size={36} aria-hidden="true" />
          <h2>Natijalarni hisoblashga tayyor</h2>
          <p>Parametrlarni tanlab, taqqoslashni boshlang. Barcha o‘lchovlar real vaqtda Python yadrosida hisoblanadi.</p>
        </div>
      )}
      {data && <>
        <section className="panel">
          <div className="section-header">
            <div>
              <span className="eyebrow">MEDIAN BAJARILISH VAQTI</span>
              <h2>Algoritmlar samaradorligi</h2>
            </div>
            <div className="segmented">
              <button className={chartStyle === 'bar' ? 'active' : ''} onClick={() => setChartStyle('bar')}>Ustun</button>
              <button className={chartStyle === 'line' ? 'active' : ''} onClick={() => setChartStyle('line')}>Chiziq</button>
            </div>
          </div>
          <div className="filter-pills">
            <button className={kind === 'Tub nomzod' ? 'selected' : ''} onClick={() => setKind('Tub nomzod')}>Tub nomzod</button>
            <button className={kind !== 'Tub nomzod' ? 'selected' : ''} onClick={() => setKind('Murakkab (semiprime)')}>Murakkab son (yarimtub, p × q)</button>
          </div>
          <div className="big-chart">
            <ResponsiveContainer width="100%" height={340}>
              {chartStyle === 'bar'
                ? <BarChart data={chartRows} margin={{ top: 16, right: 14, left: 0, bottom: 8 }}>{graphContent}</BarChart>
                : <LineChart data={chartRows} margin={{ top: 16, right: 14, left: 0, bottom: 8 }}>{graphContent}</LineChart>}
            </ResponsiveContainer>
          </div>
          <p className="chart-note tabular">Median vaqt (ms) · {data.config.trials} takrorlash · {data.config.k} raund · Bir xil nomzodlar</p>
        </section>
        <section className="panel results-table">
          <div className="section-header">
            <div>
              <span className="eyebrow">AKADEMIK HISOBOT</span>
              <h2>To‘liq statistik natijalar</h2>
            </div>
            <button className="button-outline" onClick={() => getCSV(data.rows)}>
              <Download size={16} aria-hidden="true" /> CSV yuklash
            </button>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr><th>Bit</th><th>Tur</th><th>Algoritm</th><th>Median</th><th>O‘rtacha</th><th>Raund</th><th>Natija</th></tr>
              </thead>
              <tbody>
                {data.rows.map((row, index) => (
                  <tr key={index}>
                    <td className="tabular">{row.Bit_Length}</td>
                    <td>{row.Candidate_Type === 'Murakkab (semiprime)' ? 'Murakkab (yarimtub)' : row.Candidate_Type}</td>
                    <td>{ALGO_LABEL[row.Algorithm]}</td>
                    <td className="mono tabular">{row.Median_Time_ms} ms</td>
                    <td className="mono tabular">{row.Avg_Time_ms} ms</td>
                    <td className="tabular">{row.Avg_Rounds_Run}</td>
                    <td>{row.Verdict_Consistency === 'Mixed' ? 'Turlicha' : row.Verdict === 'Composite' ? 'Murakkab' : 'Ehtimoliy tub'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="chart-note">CSV faylida barcha asl statistik ustunlar saqlanadi. Kuzatilgan vaqt nazariy asimptotik murakkablikning isboti emas.</p>
        </section>
      </>}
    </div>
  )
}

function CarmichaelLesson({ rounds }: { rounds: number }) {
  const [open, setOpen] = useState(false)
  const [n, setN] = useState('561')
  const [data, setData] = useState<CarmichaelResponse | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function runLesson() {
    setBusy(true); setError(''); setData(null)
    try { setData(await api.carmichael(n, rounds)) }
    catch (problem) { setError(problem instanceof Error ? problem.message : 'Tajriba xatosi') }
    finally { setBusy(false) }
  }

  return (
    <section className="panel lesson-panel">
      <button className="lesson-toggle" onClick={() => setOpen(value => !value)} aria-expanded={open}>
        <span className="lesson-icon" aria-hidden="true"><FlaskConical size={22} /></span>
        <span>
          <strong>Karmaykl tajribasi</strong>
          <small>Ferma testining cheklovini va Korselt mezonini aniq matematik misolda ko‘ring</small>
        </span>
        <ChevronRight className={open ? 'rotate' : ''} size={20} aria-hidden="true" />
      </button>
      {open && (
        <div className="lesson-body">
          <p>Karmaykl sonlari murakkab bo‘lsa-da, ularga o‘zaro tub barcha asoslarda Ferma kichik teoremasi tengligi bajariladi. Shu sababli bitta testdan o‘tish tublikning qat’iy isboti emas.</p>
          <div className="lesson-controls">
            <label>Namuna soni
              <select value={n} onChange={event => setN(event.target.value)}>
                <option value="561">561 (eng kichik Karmaykl soni)</option>
                <option value="1105">1105</option>
                <option value="1729">1729 (Ramanujan–Hardi soni)</option>
                <option value="8911">8911</option>
              </select>
            </label>
            <button className="button-outline" onClick={runLesson} disabled={busy}>
              {busy ? 'Tekshirilmoqda…' : 'Korselt mezonini tekshirish'} <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
          {error && <div className="inline-error" role="alert">{error}</div>}
          {data && <>
            <div className="lesson-verdict">
              <strong className="tabular">{data.n} = {data.factors.join(' × ')}</strong>
              <span>{data.is_carmichael ? 'Karmaykl soni — aniq murakkab' : 'Karmaykl soni emas'}</span>
            </div>
            <div className="lesson-grid">
              {data.algorithms.map(result => (
                <div className="lesson-result" key={result.algorithm}>
                  <b>{ALGO_LABEL[result.algorithm]}</b>
                  <span className={result.is_prime ? 'text-amber' : 'text-green'}>
                    {result.is_prime ? 'Sinovdan o‘tdi (tublik isboti emas)' : 'Murakkablik aniqlandi'}
                  </span>
                </div>
              ))}
            </div>
            <div className="korselt">
              <b>Korselt mezoni tekshiruvi</b>
              {data.korselt_details.map((line, index) => <p key={index}>• {line}</p>)}
            </div>
          </>}
        </div>
      )}
    </section>
  )
}

export default function App() {
  const [page, setPage] = useState<Page>('check')
  const [mobileMenu, setMobileMenu] = useState(false)
  const [n, setN] = useState(PRIME_127)
  const [rounds, setRounds] = useState(20)
  const [result, setResult] = useState<CheckResponse | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [health, setHealth] = useState<ApiHealth>('checking')

  const checkHealth = useCallback(() => {
    setHealth('checking')
    const controller = new AbortController()
    api.health(controller.signal)
      .then(() => setHealth('online'))
      .catch(err => {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setHealth('offline')
      })
    return () => controller.abort()
  }, [])

  useEffect(() => checkHealth(), [checkHealth])

  async function runCheck(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const validation = validateIntegerString(n)
    if (validation) return setError(validation)
    setBusy(true); setError(''); setResult(null)
    try {
      const response = await api.check(n, rounds)
      setResult(response)
      setHealth('online')
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Tekshirish xatosi')
      setHealth('offline')
    } finally {
      setBusy(false)
    }
  }

  function preset(value: string) {
    setN(value)
    setError('')
    setResult(null)
    setPage('check')
    setMobileMenu(false)
  }

  async function copyNumber() {
    if (!result) return
    try {
      await navigator.clipboard.writeText(result.n)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  const verdictIcon = result?.verdict === 'composite'
    ? <CircleAlert size={30} aria-hidden="true" />
    : <ShieldCheck size={30} aria-hidden="true" />

  return (
    <div className="app-shell">
      <aside className={'sidebar ' + (mobileMenu ? 'sidebar-open' : '')}>
        <div className="brand">
          <span className="brand-shield" aria-hidden="true"><ShieldCheck size={26} /></span>
          <span><b>Prime<span>Guard</span></b><small>Tublik tekshiruvi laboratoriyasi</small></span>
          <button className="mobile-close" aria-label="Menyuni yopish" onClick={() => setMobileMenu(false)}>
            <X size={19} aria-hidden="true" />
          </button>
        </div>
        <div className="sidebar-divider" />
        <div className="nav-label">ASOSIY MODULLAR</div>
        <nav aria-label="Asosiy navigatsiya" className="nav">
          <button className={'nav-button ' + (page === 'check' ? 'active' : '')} onClick={() => { setPage('check'); setMobileMenu(false) }}>
            <Search size={18} aria-hidden="true" /> Sonni tekshirish
          </button>
          <button className={'nav-button ' + (page === 'compare' ? 'active' : '')} onClick={() => { setPage('compare'); setMobileMenu(false) }}>
            <BarChart3 size={18} aria-hidden="true" /> Algoritmlarni taqqoslash
          </button>
        </nav>
        <div className="sidebar-divider" />
        <div className="nav-label">TEZKOR MISOLLAR</div>
        <div className="preset-list">
          <button onClick={() => preset(PRIME_127)}><span>127-bit tub son</span><ChevronRight size={16} aria-hidden="true" /></button>
          <button onClick={() => preset('561')}><span>Karmaykl · 561</span><ChevronRight size={16} aria-hidden="true" /></button>
          <button onClick={() => preset('91')}><span>Murakkab son · 91</span><ChevronRight size={16} aria-hidden="true" /></button>
          <button onClick={() => preset('17')}><span>Tub son · 17</span><ChevronRight size={16} aria-hidden="true" /></button>
        </div>
        <div className="sidebar-bottom">
          <div className="mini-equation" aria-hidden="true">n − 1 = 2ˢ · d <span>π</span></div>
          <div className="sidebar-status-row">
            <span className={'sidebar-status status-' + health}>
              <span className="status-dot" />
              {health === 'online'
                ? 'Python API: Faol (8000)'
                : health === 'checking'
                  ? 'API tekshirilmoqda…'
                  : 'API uzilgan (8000-port)'}
            </span>
            {health === 'offline' && (
              <button type="button" className="status-retry" onClick={checkHealth} aria-label="Qayta ulanish">
                <RefreshCw size={13} aria-hidden="true" />
              </button>
            )}
          </div>
          <small>Akademik loyiha · React + FastAPI</small>
        </div>
      </aside>

      {mobileMenu && <button className="sidebar-backdrop" aria-label="Menyuni yopish" onClick={() => setMobileMenu(false)} />}
      <main className="main">
        <div className="topbar">
          <button className="menu-toggle" onClick={() => setMobileMenu(true)} aria-label="Menyuni ochish">
            <Menu size={22} aria-hidden="true" />
          </button>
          <div className="breadcrumb">
            <span>PrimeGuard</span>
            <ChevronRight size={14} aria-hidden="true" />
            <strong>{page === 'check' ? 'Sonni tekshirish' : 'Algoritmlarni taqqoslash'}</strong>
          </div>
          <span className="version-chip"><Sparkles size={14} aria-hidden="true" /> PrimeGuard 2.1</span>
        </div>

        {page === 'check' ? (
          <div className="workspace">
            <header className="page-heading">
              <span className="eyebrow">MATEMATIK TADQIQOT · 01</span>
              <h1>Sonni tublikka tekshirish</h1>
              <p>Ferma, Solovay–Strassen va Miller–Rabin ehtimoliy algoritmlari yordamida natural sonning tubligini tekshiring va har bir raundning matematik qadamlarini tahlil qiling.</p>
            </header>
            <form className="input-panel panel" onSubmit={runCheck}>
              <div className="input-number">
                <label htmlFor="candidate">Tekshiriladigan son (n)</label>
                <input
                  id="candidate"
                  value={n}
                  onChange={event => setN(event.target.value)}
                  spellCheck={false}
                  aria-describedby="number-note"
                />
                <small id="number-note">2 dan boshlangan, ko‘pi bilan 2048 raqamli natural son</small>
              </div>
              <div className="input-rounds">
                <label htmlFor="rounds">Raundlar (k)</label>
                <div className="stepper">
                  <button type="button" aria-label="Raundni kamaytirish" onClick={() => setRounds(x => Math.max(1, x - 1))}>
                    <ChevronLeft size={18} aria-hidden="true" />
                  </button>
                  <input
                    id="rounds"
                    aria-label="Raundlar soni"
                    type="number"
                    min={1}
                    max={64}
                    value={rounds}
                    onChange={event => setRounds(Math.max(1, Math.min(64, Number(event.target.value))))}
                  />
                  <button type="button" aria-label="Raundni oshirish" onClick={() => setRounds(x => Math.min(64, x + 1))}>
                    <ChevronRight size={18} aria-hidden="true" />
                  </button>
                </div>
              </div>
              <button type="submit" className="button-primary main-submit" disabled={busy}>
                <Play size={17} aria-hidden="true" /> {busy ? 'Tekshirilmoqda…' : 'Tekshirishni boshlash'}
              </button>
            </form>

            {error && <div className="inline-error" role="alert">{error}</div>}
            {!result && !busy && (
              <div className="empty-state">
                <ShieldCheck size={36} aria-hidden="true" />
                <h2>Laboratoriya tayyor</h2>
                <p>Sonni kiriting yoki chapdan tezkor misolni tanlab, tekshirishni boshlang. Uch algoritmning haqiqiy hisoblangan natijalari shu yerda ko‘rsatiladi.</p>
              </div>
            )}
            {result && <>
              <div className="metadata-strip">
                <span className="tabular">Bit uzunligi: <b>{result.bit_length}</b></span>
                <span className="tabular">Raqamlar: <b>{result.digit_length}</b></span>
                <span className="tabular">Raundlar: <b>{result.k}</b></span>
                <div className="metadata-actions">
                  <button type="button" onClick={copyNumber} title="Sonni nusxalash">
                    <Copy size={14} aria-hidden="true" /> {copied ? 'Nusxalandi' : 'Sonni nusxalash'}
                  </button>
                  <button type="button" onClick={() => downloadJSON(result)} title="Natijani JSON formatda yuklash">
                    <FileJson size={14} aria-hidden="true" /> JSON yuklash
                  </button>
                </div>
              </div>
              <section className={'verdict-banner pg-enter ' + (result.verdict === 'composite' ? 'verdict-bad' : 'verdict-good')} aria-live="polite">
                <div className="verdict-symbol">{verdictIcon}</div>
                <div>
                  <span className="eyebrow">YAKUNIY XULOSA</span>
                  <h2>{statusText(result.verdict)}</h2>
                </div>
                <p>{result.explanation}</p>
              </section>
              <div className="result-grid pg-enter">
                {result.algorithms.map(item => <AlgorithmCard key={item.algorithm} result={item} />)}
              </div>
              <div className="lower-grid pg-enter">
                <RoundExplorer key={result.n + ':' + result.k} data={result} />
                <RuntimeChart results={result.algorithms} />
              </div>
            </>}
            <CarmichaelLesson rounds={rounds} />
            <footer className="app-footer">
              <BookOpen size={15} aria-hidden="true" />
              Ehtimoliy tekshiruv natijasi tublikning qat’iy matematik isboti bo‘lmasligi mumkin.
            </footer>
          </div>
        ) : <Benchmark rounds={rounds} />}
      </main>
    </div>
  )
}
