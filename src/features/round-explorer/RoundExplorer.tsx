import { type KeyboardEvent, useEffect, useRef, useState } from 'react'
import { ArrowRight, Check, ChevronLeft, ChevronRight, RotateCcw, Sparkles } from 'lucide-react'
import { MathFormula } from '../../components/controls/MathFormula'
import { InlineNotice } from '../../components/feedback/InlineNotice'
import type {
  AlgorithmName,
  CheckResponse,
  RoundLog,
  TraceResponse,
} from '../../domain/contracts'
import { ALGO_LABELS, buildConcreteSubstitution, smallNumber } from '../../domain/mathFormat'
import { api } from '../../services/api'

interface RoundExplorerProps {
  data: CheckResponse
}

const DEMO_561_LOG: RoundLog = {
  round_idx: 1,
  witness_a: '5',
  expression: '5^35 mod 561',
  computed_value: '56',
  passed: false,
  note: 'O‘quv namoyishi: 561 soni uchun a = 5 asosi.',
}

const TOKEN_CLASS: Record<string, string> = {
  base: 'op-base',
  modulus: 'op-modulus',
  exponent: 'op-exponent',
  value: 'op-value',
  text: '',
}

export function RoundExplorer({ data }: RoundExplorerProps) {
  const [algorithm, setAlgorithm] = useState<AlgorithmName>('Miller-Rabin')
  const [round, setRound] = useState(1)
  const [step, setStep] = useState(0)
  const [trace, setTrace] = useState<TraceResponse | null>(null)
  const [traceError, setTraceError] = useState('')
  const [showTable, setShowTable] = useState(false)
  const [demoMode, setDemoMode] = useState(false)

  const stepBtnRefs = useRef<Array<HTMLButtonElement | null>>([])

  const selected = data.algorithms.find(item => item.algorithm === algorithm)
  const record = selected?.logs.find(item => item.round_idx === round) ?? selected?.logs[0]

  useEffect(() => {
    setStep(0)
    setTrace(null)
    setTraceError('')

    if (demoMode) {
      const controller = new AbortController()
      api
        .trace('561', 'Miller-Rabin', DEMO_561_LOG, controller.signal)
        .then(setTrace)
        .catch(err => {
          if (err instanceof DOMException && err.name === 'AbortError') return
          setTraceError(err instanceof Error ? err.message : 'O‘quv namoyishini hisoblash xatosi')
        })
      return () => controller.abort()
    }

    if (!record) return
    const controller = new AbortController()
    api
      .trace(data.n, algorithm, record, controller.signal)
      .then(setTrace)
      .catch(error => {
        if (error instanceof DOMException && error.name === 'AbortError') return
        setTraceError(error instanceof Error ? error.message : 'Hisoblash xatosi')
      })
    return () => controller.abort()
  }, [data.n, algorithm, record, demoMode])

  const steps = trace?.steps ?? []
  const safeStepIdx = Math.min(step, Math.max(0, steps.length - 1))
  const activeStep = steps[safeStepIdx]
  const progressRatio = steps.length > 0 ? (safeStepIdx + 1) / steps.length : 0

  useEffect(() => {
    const activeBtn = stepBtnRefs.current[safeStepIdx]
    if (activeBtn && typeof activeBtn.scrollIntoView === 'function') {
      activeBtn.scrollIntoView({ block: 'nearest' })
    }
  }, [safeStepIdx])

  const effectiveN = demoMode ? '561' : data.n
  const effectiveA = demoMode ? DEMO_561_LOG.witness_a : (record?.witness_a ?? '')
  const substitution = activeStep
    ? buildConcreteSubstitution(effectiveN, effectiveA, activeStep, steps)
    : null

  function selectAlgorithm(next: AlgorithmName) {
    setDemoMode(false)
    setAlgorithm(next)
    setRound(1)
    setStep(0)
  }

  function handleKeyNavigation(event: KeyboardEvent<HTMLElement>) {
    if (steps.length === 0 || event.altKey || event.ctrlKey || event.metaKey) return
    const targetTag = (event.target as HTMLElement | null)?.tagName
    if (targetTag === 'SELECT' || targetTag === 'INPUT' || targetTag === 'TEXTAREA') return

    if (event.key === 'ArrowRight') {
      event.preventDefault()
      setStep(prev => Math.min(steps.length - 1, prev + 1))
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      setStep(prev => Math.max(0, prev - 1))
    } else if (event.key === 'Home') {
      event.preventDefault()
      setStep(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      setStep(steps.length - 1)
    }
  }

  return (
    <section
      id="round-explorer"
      className="surface-panel pg-enter"
      aria-label="Raund qadamlari tahlili"
      onKeyDown={handleKeyNavigation}
    >
      <div className="panel-header">
        <div>
          <h2>Raund qadamlari tahlili</h2>
          <p className="panel-subtitle">
            Avvalgi tekshiruvda bajarilgan raund va undagi saqlangan asos qadamma-qadam tahlil
            qilinadi; tasodifiy asos qaytadan tanlanmaydi.
          </p>
        </div>

        <div className="operand-legend" aria-hidden="true">
          <span>
            <i className="operand-swatch" style={{ background: 'var(--accent-primary)' }} />
            Asos (a)
          </span>
          <span>
            <i className="operand-swatch" style={{ background: 'var(--text-primary)' }} />
            Son (n)
          </span>
          <span>
            <i className="operand-swatch" style={{ background: 'var(--status-probable)' }} />
            Daraja
          </span>
        </div>
      </div>

      <div className="trace-controls">
        <label className="control-group">
          <span>Algoritm</span>
          <select
            className="select-input"
            value={algorithm}
            onChange={event => selectAlgorithm(event.target.value as AlgorithmName)}
          >
            {data.algorithms.map(result => (
              <option key={result.algorithm} value={result.algorithm}>
                {ALGO_LABELS[result.algorithm]}
              </option>
            ))}
          </select>
        </label>

        <label className="control-group">
          <span>Raund</span>
          {selected?.logs.length ? (
            <select
              className="select-input"
              value={record?.round_idx ?? 1}
              onChange={event => {
                setDemoMode(false)
                setRound(Number(event.target.value))
                setStep(0)
              }}
            >
              {selected.logs.map(item => (
                <option key={item.round_idx} value={item.round_idx}>
                  {item.round_idx} / {selected.logs.length} · asos = {smallNumber(item.witness_a, 8)}
                </option>
              ))}
            </select>
          ) : (
            <div
              className="select-input"
              style={{ display: 'flex', alignItems: 'center', color: 'var(--text-muted)' }}
            >
              Ehtimoliy raund bajarilmadi
            </div>
          )}
        </label>
      </div>

      {!record && !demoMode && (
        <div className="empty-inline">
          <p style={{ margin: '0 0 12px' }}>
            {selected?.pre_filtered
              ? 'Natija dastlabki kichik tub sonlarga bo‘linishda aniqlandi, shu bois tasodifiy raundlar bajarilmadi.'
              : 'Bu son uchun ehtimoliy raundlar bajarilmadi (masalan, juft son yoki 2 va 3).'}
          </p>
          <button type="button" className="btn-secondary" onClick={() => setDemoMode(true)}>
            <Sparkles size={14} aria-hidden="true" />
            O‘quv namoyishini ko‘rish (n = 561, a = 5)
          </button>
        </div>
      )}

      {demoMode && (
        <InlineNotice
          variant="info"
          message="O‘quv namoyishi rejimi faol: bu joriy sonning natijasi emas, balki n = 561 va a = 5 uchun Miller–Rabin qadamlari namunasidir."
        />
      )}

      {demoMode && (
        <div style={{ marginBottom: 12 }}>
          <button type="button" className="text-link-btn" onClick={() => setDemoMode(false)}>
            Joriy tekshiruv holatiga qaytish
          </button>
        </div>
      )}

      {traceError && <InlineNotice variant="error" message={traceError} />}

      {(record || demoMode) && !trace && !traceError && (
        <div className="loading-panel" role="status" aria-live="polite">
          <div className="loading-panel-head">
            <span>Matematik qadamlar hisoblanmoqda…</span>
            <span className="loading-panel-sub">Saqlangan asos qayta tekshirilmoqda</span>
          </div>
          <div className="loading-bar-track" aria-hidden="true">
            <div className="loading-bar-runner" />
          </div>
        </div>
      )}

      {(record || demoMode) && trace && activeStep && substitution && (
        <>
          <div className="trace-stage">
            <div className="trace-step-list" role="list" aria-label="Hisoblash qadamlari">
              {steps.map((item, index) => (
                <button
                  key={`${index}-${item.title}`}
                  ref={el => {
                    stepBtnRefs.current[index] = el
                  }}
                  type="button"
                  className={`trace-step-btn ${index === safeStepIdx ? 'active' : ''}`}
                  onClick={() => setStep(index)}
                  aria-current={index === safeStepIdx ? 'step' : undefined}
                >
                  <span className="trace-step-idx">
                    {index < safeStepIdx ? <Check size={12} aria-hidden="true" /> : index + 1}
                  </span>
                  <span>{item.title}</span>
                </button>
              ))}
            </div>

            <div className="trace-inspector" aria-live="polite">
              <div
                key={`${algorithm}-${record?.round_idx ?? 'demo'}-${safeStepIdx}`}
                className="story-stage-enter"
              >
                <div className="trace-inspector-head tabular">
                  <span>
                    Qadam {safeStepIdx + 1} / {steps.length} · asos a ={' '}
                    <strong className="mono op-base">{smallNumber(effectiveA, 10)}</strong>
                  </span>
                  <span
                    className={`status-inline ${
                      activeStep.status === 'pass'
                        ? 'verified'
                        : activeStep.status === 'fail'
                          ? 'composite'
                          : 'info'
                    }`}
                  >
                    {activeStep.status === 'pass'
                      ? 'Shart bajarildi'
                      : activeStep.status === 'fail'
                        ? 'Murakkablik guvohi'
                        : 'Hisoblash'}
                  </span>
                </div>

                <div className="trace-title-row">
                  <h3>{activeStep.title}</h3>
                </div>

                <div className="story-stack">
                  <div className="story-row">
                    <span className="story-row-idx" aria-hidden="true">
                      01
                    </span>
                    <div className="story-row-content">
                      <div className="story-label">Umumiy formula</div>
                      <MathFormula value={activeStep.formula} />
                    </div>
                  </div>

                  <div className="story-row">
                    <span className="story-row-idx" aria-hidden="true">
                      02
                    </span>
                    <div className="story-row-content">
                      <div className="story-label">Qiymatlarni formulaga qo‘yish</div>
                      <div className="story-substitution" title={substitution.full}>
                        {substitution.tokens.map((part, idx) => (
                          <span key={idx} className={TOKEN_CLASS[part.kind] || undefined}>
                            {part.text}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="story-row is-result">
                    <span className="story-row-idx" aria-hidden="true">
                      03
                    </span>
                    <div className="story-row-content">
                      <div className="story-label">{substitution.resultLabel}</div>
                      <div
                        className={`computed-readout ${activeStep.status}`}
                        title={activeStep.value}
                      >
                        {smallNumber(activeStep.value, 28)}
                      </div>
                    </div>
                  </div>

                  <div className="story-row">
                    <span className="story-row-idx" aria-hidden="true">
                      04
                    </span>
                    <div className="story-row-content">
                      <div className="story-label">Matematik izoh va xulosa</div>
                      <p className="trace-explanation">{activeStep.explanation}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="trace-nav-row">
            <span className="tabular" style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              {safeStepIdx + 1}-qadam · jami {steps.length} ta (klaviatura: ← / →)
            </span>
            <div className="step-arrows">
              <button
                type="button"
                className="icon-btn"
                aria-label="Boshidan boshlash"
                title="Boshidan boshlash (Home)"
                onClick={() => setStep(0)}
                disabled={safeStepIdx === 0}
              >
                <RotateCcw size={15} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="icon-btn"
                aria-label="Oldingi qadam"
                title="Oldingi qadam (←)"
                onClick={() => setStep(Math.max(0, safeStepIdx - 1))}
                disabled={safeStepIdx === 0}
              >
                <ChevronLeft size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="icon-btn"
                aria-label="Keyingi qadam"
                title="Keyingi qadam (→)"
                onClick={() => setStep(Math.min(steps.length - 1, safeStepIdx + 1))}
                disabled={safeStepIdx === steps.length - 1}
              >
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="progress-track" aria-hidden="true">
            <div className="progress-fill" style={{ transform: `scaleX(${progressRatio})` }} />
          </div>

          {!demoMode && !trace.matches_log && (
            <InlineNotice
              variant="error"
              message="Qayta hisoblangan natija asl raund jurnaliga mos kelmadi. Ushbu izga tayanmang."
            />
          )}

          {trace.truncated && (
            <InlineNotice
              variant="warning"
              message="Kvadratlash zanjirining dastlabki 128 qadami ko‘rsatildi; yakuniy xulosa to‘liq hisoblangan."
            />
          )}

          <button
            type="button"
            className="text-link-btn"
            onClick={() => setShowTable(prev => !prev)}
          >
            {showTable ? 'Qadamlar jadvalini yashirish' : 'Barcha qadamlarni jadvalda ko‘rish'}
            <ArrowRight size={14} aria-hidden="true" />
          </button>

          {showTable && (
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Qadam</th>
                    <th>Hisoblangan qiymat</th>
                  </tr>
                </thead>
                <tbody>
                  {steps.map((entry, idx) => (
                    <tr key={idx}>
                      <td className="tabular">{idx + 1}</td>
                      <td>{entry.title}</td>
                      <td className="mono" title={entry.value}>
                        {smallNumber(entry.value, 22)}
                      </td>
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
