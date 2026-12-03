import { type FormEvent, type KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, BookOpen, Check, ChevronLeft, ChevronRight, Play, RotateCcw, ShieldAlert } from 'lucide-react'
import { MathFormula } from '../../components/controls/MathFormula'
import { InlineNotice } from '../../components/feedback/InlineNotice'
import type {
  AlgorithmName,
  CheckResponse,
  TraceResponse,
} from '../../domain/contracts'
import {
  ALGO_LABELS,
  buildConcreteSubstitution,
  extractMillerRabinResidueChain,
  smallNumber,
} from '../../domain/mathFormat'
import { MAX_DIGITS, normalizeIntegerInput } from '../../domain/validation'
import { api } from '../../services/api'

interface RoundExplorerProps {
  data?: CheckResponse | null
}

type ExplorerMode = 'executed' | 'educational'

interface EducationalSpec {
  n: string
  algorithm: AlgorithmName
  witnessA: string
}

const EDUCATIONAL_EXAMPLES: Array<{ label: string; n: string; a: string; algo: AlgorithmName }> = [
  { label: '561 · a = 5', n: '561', a: '5', algo: 'Miller-Rabin' },
  { label: '561 · a = 2', n: '561', a: '2', algo: 'Solovay-Strassen' },
  { label: '1105 · a = 5', n: '1105', a: '5', algo: 'Miller-Rabin' },
  { label: '1729 · a = 3', n: '1729', a: '3', algo: 'Fermat' },
  { label: '2047 · a = 2', n: '2047', a: '2', algo: 'Miller-Rabin' },
]

const TOKEN_CLASS: Record<string, string> = {
  base: 'op-base',
  modulus: 'op-modulus',
  exponent: 'op-exponent',
  value: 'op-value',
  text: '',
}

function defaultEducationalSpec(data?: CheckResponse | null): EducationalSpec {
  if (data) {
    try {
      const nVal = BigInt(data.n)
      if (nVal >= 5n && nVal % 2n === 1n) {
        const witnessA = nVal >= 7n ? '5' : '2'
        return { n: data.n, algorithm: 'Miller-Rabin', witnessA }
      }
    } catch {
      // Fallback below
    }
  }
  return { n: '561', algorithm: 'Miller-Rabin', witnessA: '5' }
}

function validateEducationalInputs(rawN: string, rawA: string): {
  error: string | null
  n: string
  a: string
} {
  const cleanN = normalizeIntegerInput(rawN)
  const cleanA = normalizeIntegerInput(rawA)

  if (!cleanN || !/^[0-9]+$/.test(cleanN) || cleanN.length > MAX_DIGITS) {
    return { error: `O‘quv rejimi uchun n (2–${MAX_DIGITS} raqam) toq natural son kiriting.`, n: '', a: '' }
  }
  const nVal = BigInt(cleanN)
  if (nVal < 5n || nVal % 2n === 0n) {
    return { error: 'O‘quv rejimi uchun n ≥ 5 toq natural son bo‘lishi kerak.', n: '', a: '' }
  }

  if (!cleanA || !/^[0-9]+$/.test(cleanA) || cleanA.length > MAX_DIGITS) {
    return { error: 'Guvoh asos (a) uchun natural son kiriting.', n: '', a: '' }
  }
  const aVal = BigInt(cleanA)
  if (aVal < 2n || aVal > nVal - 2n) {
    return {
      error: `Asos qiymati 2 ≤ a ≤ n − 2 oralig‘ida bo‘lishi kerak (maksimum ${smallNumber((nVal - 2n).toString(), 12)}).`,
      n: '',
      a: '',
    }
  }

  return { error: null, n: nVal.toString(), a: aVal.toString() }
}

export function RoundExplorer({ data = null }: RoundExplorerProps) {
  const initialEdu = defaultEducationalSpec(data)
  const hasExecutedData = Boolean(data)

  const [mode, setMode] = useState<ExplorerMode>(hasExecutedData ? 'executed' : 'educational')
  const [algorithm, setAlgorithm] = useState<AlgorithmName>('Miller-Rabin')
  const [round, setRound] = useState(1)

  const [eduNInput, setEduNInput] = useState(initialEdu.n)
  const [eduAInput, setEduAInput] = useState(initialEdu.witnessA)
  const [eduAlgoInput, setEduAlgoInput] = useState<AlgorithmName>(initialEdu.algorithm)
  const [appliedEdu, setAppliedEdu] = useState<EducationalSpec>(initialEdu)
  const [eduValidationError, setEduValidationError] = useState('')

  const [step, setStep] = useState(0)
  const [trace, setTrace] = useState<TraceResponse | null>(null)
  const [traceError, setTraceError] = useState('')
  const [showTable, setShowTable] = useState(false)

  const stepBtnRefs = useRef<Array<HTMLButtonElement | null>>([])

  useEffect(() => {
    if (!data && mode === 'executed') {
      setMode('educational')
    }
  }, [data, mode])

  const selected = data?.algorithms.find(item => item.algorithm === algorithm)
  const record = selected?.logs.find(item => item.round_idx === round) ?? selected?.logs[0]

  useEffect(() => {
    setStep(0)
    setTrace(null)
    setTraceError('')

    if (mode === 'educational') {
      const controller = new AbortController()
      api
        .educationalTrace(appliedEdu.n, appliedEdu.algorithm, appliedEdu.witnessA, controller.signal)
        .then(setTrace)
        .catch(err => {
          if (err instanceof DOMException && err.name === 'AbortError') return
          setTraceError(err instanceof Error ? err.message : 'O‘quv izini hisoblashda xatolik.')
        })
      return () => controller.abort()
    }

    if (!data || !record) return
    const controller = new AbortController()
    api
      .trace(data.n, algorithm, record, controller.signal)
      .then(setTrace)
      .catch(error => {
        if (error instanceof DOMException && error.name === 'AbortError') return
        setTraceError(error instanceof Error ? error.message : 'Hisoblash xatosi')
      })
    return () => controller.abort()
  }, [mode, data, algorithm, record, appliedEdu])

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

  const effectiveN = mode === 'educational' ? appliedEdu.n : (data?.n ?? appliedEdu.n)
  const effectiveA = mode === 'educational' ? appliedEdu.witnessA : (record?.witness_a ?? '')
  const effectiveAlgorithm = mode === 'educational' ? appliedEdu.algorithm : algorithm

  const substitution = activeStep
    ? buildConcreteSubstitution(effectiveN, effectiveA, activeStep, steps)
    : null

  const residueChain = useMemo(
    () =>
      effectiveAlgorithm === 'Miller-Rabin' && steps.length > 0
        ? extractMillerRabinResidueChain(steps, effectiveN)
        : [],
    [effectiveAlgorithm, steps, effectiveN],
  )

  function switchToEducationalFromPrefilter() {
    const nextSpec = defaultEducationalSpec(data)
    setEduNInput(nextSpec.n)
    setEduAInput(nextSpec.witnessA)
    setEduAlgoInput(algorithm)
    setEduValidationError('')
    setAppliedEdu({ ...nextSpec, algorithm })
    setMode('educational')
  }

  function applyEducationalExample(example: (typeof EDUCATIONAL_EXAMPLES)[number]) {
    setEduNInput(example.n)
    setEduAInput(example.a)
    setEduAlgoInput(example.algo)
    setEduValidationError('')
    setAppliedEdu({ n: example.n, algorithm: example.algo, witnessA: example.a })
    setMode('educational')
  }

  function handleEducationalSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const check = validateEducationalInputs(eduNInput, eduAInput)
    if (check.error) {
      setEduValidationError(check.error)
      return
    }
    setEduValidationError('')
    setAppliedEdu({ n: check.n, algorithm: eduAlgoInput, witnessA: check.a })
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

  const showTracePanel = mode === 'educational' || Boolean(record)

  return (
    <section
      id="round-explorer"
      className="surface-panel pg-enter"
      aria-label="Raund qadamlari tahlili"
      onKeyDown={handleKeyNavigation}
    >
      <div className="panel-header">
        <div>
          <h2>Raund qadamlari va matematik asos</h2>
          <p className="panel-subtitle">
            {mode === 'executed'
              ? 'Avvalgi tekshiruvda bajarilgan raund va undagi saqlangan asos qadamma-qadam tahlil qilinadi; tasodifiy asos qaytadan tanlanmaydi.'
              : 'O‘quv rejimida ixtiyoriy toq son (n ≥ 5) va asos (a) tanlab, deterministik hisoblash qadamlarini o‘rganing.'}
          </p>
        </div>

        <div className="explorer-head-actions">
          <div className="segmented" role="group" aria-label="Tahlil rejimi">
            <button
              type="button"
              className={mode === 'executed' ? 'active' : ''}
              disabled={!hasExecutedData}
              title={!hasExecutedData ? 'Avval sonni tekshiring' : undefined}
              onClick={() => setMode('executed')}
            >
              Amaliy raund
            </button>
            <button
              type="button"
              className={mode === 'educational' ? 'active' : ''}
              onClick={() => setMode('educational')}
            >
              O‘quv rejimi
            </button>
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
      </div>

      {mode === 'executed' && data && (
        <>
          <div className="trace-controls">
            <label className="control-group">
              <span>Algoritm</span>
              <select
                className="select-input"
                value={algorithm}
                onChange={event => {
                  setAlgorithm(event.target.value as AlgorithmName)
                  setRound(1)
                  setStep(0)
                }}
              >
                {data.algorithms.map(result => (
                  <option key={result.algorithm} value={result.algorithm}>
                    {ALGO_LABELS[result.algorithm]}
                  </option>
                ))}
              </select>
            </label>

            <label className="control-group">
              <span>Bajarilgan raund</span>
              {selected?.logs.length ? (
                <select
                  className="select-input"
                  value={record?.round_idx ?? 1}
                  onChange={event => {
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

          {!record && (
            <div className="prefilter-evidence" role="region" aria-label="Dastlabki filtr dalili">
              <div className="prefilter-evidence-head">
                <ShieldAlert size={18} aria-hidden="true" />
                <strong>
                  {selected?.pre_filtered
                    ? 'Dastlabki kichik tublar filtri natijani deterministik aniqladi'
                    : 'Ehtimoliy raundlar bajarilmadi'}
                </strong>
              </div>
              <p className="prefilter-evidence-body">
                {selected?.prefilter_detail
                  ? selected.prefilter_detail
                  : selected?.pre_filtered
                    ? 'Natija dastlabki kichik tub sonlarga bo‘linishda aniqlandi, shu bois tasodifiy raundlar bajarilmadi.'
                    : 'Bu son uchun ehtimoliy raundlar bajarilmadi (masalan, juft son yoki kichik chegara qiymati).'}
              </p>
              <button
                type="button"
                className="btn-secondary"
                onClick={switchToEducationalFromPrefilter}
              >
                <BookOpen size={14} aria-hidden="true" />
                O‘quv rejimida deterministik misol ko‘rish
              </button>
            </div>
          )}
        </>
      )}

      {mode === 'educational' && (
        <div className="educational-panel">
          <InlineNotice
            variant="info"
            message="O‘quv rejimi (deterministik misol): Bu iz siz tanlagan n va guvoh asos (a) uchun ta’limiy tahlil sifatida qurildi — tasodifiy tekshiruv raundi sifatida bajarilmagan."
          />

          <form className="educational-form" onSubmit={handleEducationalSubmit}>
            <label className="control-group">
              <span>Algoritm</span>
              <select
                className="select-input"
                value={eduAlgoInput}
                onChange={event => {
                  const nextAlgo = event.target.value as AlgorithmName
                  setEduAlgoInput(nextAlgo)
                  const check = validateEducationalInputs(eduNInput, eduAInput)
                  if (!check.error) {
                    setEduValidationError('')
                    setAppliedEdu({ n: check.n, algorithm: nextAlgo, witnessA: check.a })
                  }
                }}
              >
                <option value="Miller-Rabin">Miller–Rabin</option>
                <option value="Solovay-Strassen">Solovay–Strassen</option>
                <option value="Fermat">Ferma</option>
              </select>
            </label>

            <label className="control-group">
              <span>Toq son (n ≥ 5)</span>
              <input
                type="text"
                inputMode="numeric"
                className="number-small-input mono"
                value={eduNInput}
                onChange={event => {
                  setEduNInput(event.target.value)
                  if (eduValidationError) setEduValidationError('')
                }}
                aria-label="O‘quv rejimi uchun toq son n"
              />
            </label>

            <label className="control-group">
              <span>Guvoh asos (2 ≤ a ≤ n − 2)</span>
              <input
                type="text"
                inputMode="numeric"
                className="number-small-input mono"
                value={eduAInput}
                onChange={event => {
                  setEduAInput(event.target.value)
                  if (eduValidationError) setEduValidationError('')
                }}
                aria-label="O‘quv rejimi uchun asos a"
              />
            </label>

            <button type="submit" className="btn-secondary">
              <Play size={14} aria-hidden="true" />
              O‘quv izini hisoblash
            </button>
          </form>

          <div className="preset-strip" style={{ marginTop: 12, paddingTop: 12 }}>
            <span className="preset-strip-label">O‘quv misollar:</span>
            {EDUCATIONAL_EXAMPLES.map(example => (
              <button
                key={`${example.algo}-${example.n}-${example.a}`}
                type="button"
                className="preset-chip-btn"
                onClick={() => applyEducationalExample(example)}
              >
                <span className="mono">{example.label}</span>
                <span>({ALGO_LABELS[example.algo]})</span>
              </button>
            ))}
          </div>

          {eduValidationError && <InlineNotice variant="error" message={eduValidationError} />}
        </div>
      )}

      {traceError && <InlineNotice variant="error" message={traceError} />}

      {showTracePanel && !trace && !traceError && (
        <div className="loading-panel" role="status" aria-live="polite">
          <div className="loading-panel-head">
            <span>Matematik qadamlar hisoblanmoqda…</span>
            <span className="loading-panel-sub">
              {mode === 'educational'
                ? 'Deterministik o‘quv misoli tuzilmoqda'
                : 'Saqlangan asos qayta tekshirilmoqda'}
            </span>
          </div>
          <div className="loading-bar-track" aria-hidden="true">
            <div className="loading-bar-runner" />
          </div>
        </div>
      )}

      {showTracePanel && trace && activeStep && substitution && (
        <>
          {residueChain.length > 0 && (
            <div className="residue-chain-wrap" aria-label="Miller–Rabin kvadratlash modul qoldiqlari zanjiri">
              <div className="residue-chain-head">
                <strong>Miller–Rabin kvadratlash zanjiri (x₀ →² x₁ →² … mod n)</strong>
                <span>Qadamni tanlash uchun tugmani bosing</span>
              </div>
              <div className="residue-chain">
                {residueChain.map((node, index) => {
                  const isActive = safeStepIdx === node.stepIndex
                  const tagText =
                    node.relation === 'one'
                      ? '= 1'
                      : node.relation === 'minus_one'
                        ? '= n − 1'
                        : 'qoldiq'
                  return (
                    <div key={`${node.label}-${node.stepIndex}`} className="residue-chain-item">
                      {index > 0 && (
                        <span className="residue-arrow" aria-hidden="true">
                          →²
                        </span>
                      )}
                      <button
                        type="button"
                        className={`residue-node ${node.status} ${isActive ? 'active' : ''}`}
                        onClick={() => setStep(node.stepIndex)}
                        aria-current={isActive ? 'step' : undefined}
                        title={`${node.label} = ${node.residue}`}
                      >
                        <span className="residue-node-label">{node.label}</span>
                        <span className="residue-node-value mono">{smallNumber(node.residue, 8)}</span>
                        <span className="residue-node-tag">{tagText}</span>
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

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
                key={`${mode}-${effectiveAlgorithm}-${effectiveN}-${effectiveA}-${safeStepIdx}`}
                className="story-stage-enter"
              >
                <div className="trace-inspector-head tabular">
                  <span>
                    Qadam {safeStepIdx + 1} / {steps.length} · asos a ={' '}
                    <strong className="mono op-base">{smallNumber(effectiveA, 10)}</strong>
                    {mode === 'educational' ? ' (o‘quv misoli)' : ''}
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

          {mode === 'executed' && !trace.matches_log && (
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
