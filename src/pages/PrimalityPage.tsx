import { type FormEvent, useState } from 'react'
import { BookOpen, Play } from 'lucide-react'
import { InlineNotice } from '../components/feedback/InlineNotice'
import type { CheckResponse } from '../domain/contracts'
import { smallNumber } from '../domain/mathFormat'
import {
  MAX_ROUNDS,
  MIN_ROUNDS,
  normalizeIntegerInput,
  validateIntegerString,
  validateRoundCount,
} from '../domain/validation'
import { CarmichaelSection } from '../features/carmichael/CarmichaelSection'
import { AlgorithmComparison } from '../features/primality/AlgorithmComparison'
import { InputWorkbench } from '../features/primality/InputWorkbench'
import { RuntimeChart } from '../features/primality/RuntimeChart'
import { VerdictBanner } from '../features/primality/VerdictBanner'
import { ProbabilityExplorer } from '../features/probability/ProbabilityExplorer'
import { RoundExplorer } from '../features/round-explorer/RoundExplorer'

type ResultDetailView = 'math' | 'algorithms' | 'probability'

interface PrimalityPageProps {
  candidate: string
  roundsText: string
  result: CheckResponse | null
  busy: boolean
  error: string
  onChangeCandidate: (next: string) => void
  onChangeRoundsText: (next: string) => void
  onSelectPreset: (presetValue: string) => void
  onSubmitCheck: () => void
  onOpenBenchmark: () => void
}

export function PrimalityPage({
  candidate,
  roundsText,
  result,
  busy,
  error,
  onChangeCandidate,
  onChangeRoundsText,
  onSelectPreset,
  onSubmitCheck,
  onOpenBenchmark,
}: PrimalityPageProps) {
  const [detailView, setDetailView] = useState<ResultDetailView>('math')

  const parsedRounds = Number(roundsText)
  const safeRounds =
    Number.isInteger(parsedRounds) && parsedRounds >= MIN_ROUNDS && parsedRounds <= MAX_ROUNDS
      ? parsedRounds
      : 20

  const normalizedCandidate = normalizeIntegerInput(candidate)
  const isStaleResult = Boolean(
    result && (normalizedCandidate !== result.n || roundsText.trim() !== String(result.k)),
  )
  const canQuickRecheck =
    !busy &&
    !validateIntegerString(candidate) &&
    !validateRoundCount(roundsText, MIN_ROUNDS, MAX_ROUNDS)

  function getScrollBehavior(): ScrollBehavior {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return 'auto'
    }
    return 'smooth'
  }

  function handleNewCheck() {
    const input = document.getElementById('candidate-input') as HTMLTextAreaElement | null
    if (input) {
      input.scrollIntoView({ behavior: getScrollBehavior(), block: 'center' })
      input.focus({ preventScroll: true })
      input.select()
    }
  }

  function handleScrollToExplorer() {
    setDetailView('math')
    window.requestAnimationFrame(() => {
      const explorer = document.getElementById('round-explorer')
      if (explorer) {
        explorer.scrollIntoView({ behavior: getScrollBehavior(), block: 'start' })
      }
    })
  }

  function handleCheck(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSubmitCheck()
  }

  const activePreCheckView: 'math' | 'probability' =
    detailView === 'probability' ? 'probability' : 'math'

  return (
    <div className="workspace workspace-stack">
      <header className="page-header">
        <span className="section-kicker">01 · Sonni tublikka tekshirish</span>
        <h1>Ehtimoliy tublik laboratoriyasi</h1>
        <p>
          Ferma, Solovay–Strassen va Miller–Rabin algoritmlari yordamida natural sonning tubligini
          tekshiring, haqiqiy raund qadamlarini ko‘ring va nazariy xatolik chegaralarini tahlil
          qiling.
        </p>
      </header>

      <div className="layer-divider" aria-hidden="true">
        <span>01 · Sonni tekshirish</span>
      </div>

      <InputWorkbench
        value={candidate}
        roundsText={roundsText}
        busy={busy}
        onChangeValue={onChangeCandidate}
        onChangeRoundsText={onChangeRoundsText}
        onSelectPreset={onSelectPreset}
        onSubmit={handleCheck}
      />

      {error && <InlineNotice variant="error" message={error} />}

      {busy && (
        <section className="loading-panel pg-enter" role="status" aria-live="polite">
          <div className="loading-panel-head">
            <span>Algoritmlar ishga tushirilmoqda…</span>
            <span className="loading-panel-sub">
              Ferma, Solovay–Strassen va Miller–Rabin ({safeRounds} raund)
            </span>
          </div>
          <div className="loading-bar-track" aria-hidden="true">
            <div className="loading-bar-runner" />
          </div>
        </section>
      )}

      {!result && !busy && (
        <>
          <section className="ready-guide" aria-label="Tekshirish tartibi">
            <div className="ready-step">
              <span className="ready-step-num">01</span>
              <strong>Sonni kiriting</strong>
              <span>Natural son (n ≥ 2) kiriting yoki tezkor namunalardan birini tanlang.</span>
            </div>
            <div className="ready-step">
              <span className="ready-step-num">02</span>
              <strong>Raundlar sonini tanlang</strong>
              <span>Ehtimoliy aniqlik uchun raundlar sonini (tavsiya: 20) belgilang.</span>
            </div>
            <div className="ready-step">
              <span className="ready-step-num">03</span>
              <strong>Dalillarni ko‘ring</strong>
              <span>Yakuniy xulosa, uch algoritm qiyosi va haqiqiy raund qadamlarini tekshiring.</span>
            </div>
          </section>

          <div className="layer-divider" aria-hidden="true">
            <span>02 · O‘quv rejimi va nazariy tadqiqot</span>
          </div>

          <div className="detail-tabs" role="tablist" aria-label="Boshlang‘ich tadqiqot bo‘limlari">
            <button
              type="button"
              role="tab"
              aria-selected={activePreCheckView === 'math'}
              className={`detail-tab-btn ${activePreCheckView === 'math' ? 'active' : ''}`}
              onClick={() => setDetailView('math')}
            >
              Matematik asos (O‘quv rejimi)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activePreCheckView === 'probability'}
              className={`detail-tab-btn ${activePreCheckView === 'probability' ? 'active' : ''}`}
              onClick={() => setDetailView('probability')}
            >
              Nazariy ehtimollik va Karmaykl
            </button>
          </div>

          {activePreCheckView === 'math' ? (
            <RoundExplorer key="educational-only" data={null} />
          ) : (
            <div className="observatory-stack">
              <ProbabilityExplorer initialK={safeRounds} />
              <CarmichaelSection rounds={safeRounds} />
            </div>
          )}
        </>
      )}

      {result && (
        <>
          <div className="layer-divider" aria-hidden="true">
            <span>02 · Natijani tushunish</span>
          </div>

          {isStaleResult && !busy && (
            <div className="stale-result-bar" role="status" aria-live="polite">
              <InlineNotice
                variant="warning"
                message={`Kiritish maydonidagi qiymatlar o‘zgartirildi. Quyida avvalgi tekshiruv natijasi ko‘rsatilmoqda: n = ${smallNumber(result.n, 10)}, k = ${result.k}.`}
              />
              {canQuickRecheck && (
                <button type="button" className="btn-secondary" onClick={onSubmitCheck}>
                  <Play size={14} aria-hidden="true" />
                  Joriy qiymatni tekshirish
                </button>
              )}
            </div>
          )}

          <VerdictBanner
            result={result}
            staleNotice={isStaleResult}
            onNewCheck={handleNewCheck}
            onScrollToExplorer={handleScrollToExplorer}
            onOpenBenchmark={onOpenBenchmark}
          />

          <div className="detail-tabs" role="tablist" aria-label="Natija tafsilotlari bo‘limlari">
            <button
              type="button"
              role="tab"
              aria-selected={detailView === 'math'}
              className={`detail-tab-btn ${detailView === 'math' ? 'active' : ''}`}
              onClick={() => setDetailView('math')}
            >
              Matematik asos
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={detailView === 'algorithms'}
              className={`detail-tab-btn ${detailView === 'algorithms' ? 'active' : ''}`}
              onClick={() => setDetailView('algorithms')}
            >
              Algoritmlar
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={detailView === 'probability'}
              className={`detail-tab-btn ${detailView === 'probability' ? 'active' : ''}`}
              onClick={() => setDetailView('probability')}
            >
              Nazariy ehtimollik
            </button>
          </div>

          {detailView === 'math' && (
            <RoundExplorer key={`${result.n}:${result.k}`} data={result} />
          )}

          {detailView === 'algorithms' && (
            <div className="observatory-stack">
              <AlgorithmComparison results={result.algorithms} />
              <RuntimeChart results={result.algorithms} />
            </div>
          )}

          {detailView === 'probability' && (
            <div className="observatory-stack">
              <ProbabilityExplorer initialK={safeRounds} />
              <CarmichaelSection rounds={safeRounds} />
            </div>
          )}
        </>
      )}

      <footer className="app-footer">
        <BookOpen size={15} aria-hidden="true" />
        <span>
          Ehtimoliy tublik testidan o‘tish matematik isbot emas; n &lt; 2⁶⁴ diapazondan tashqari
          holatlarda faqat nazariy yuqori xatolik chegaralari kafolatlanadi.
        </span>
      </footer>
    </div>
  )
}
