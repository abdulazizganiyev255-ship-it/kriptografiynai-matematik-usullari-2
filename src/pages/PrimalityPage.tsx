import { type FormEvent, useEffect, useRef, useState } from 'react'
import { BookOpen } from 'lucide-react'
import { InlineNotice } from '../components/feedback/InlineNotice'
import type { CheckResponse } from '../domain/contracts'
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
import { api, ApiClientError } from '../services/api'

interface PrimalityPageProps {
  candidate: string
  roundsText: string
  result: CheckResponse | null
  onChangeCandidate: (next: string) => void
  onChangeRoundsText: (next: string) => void
  onSelectPreset: (presetValue: string) => void
  onResultChange: (next: CheckResponse | null) => void
  onApiStatusChange: (online: boolean) => void
  onOpenBenchmark: () => void
}

export function PrimalityPage({
  candidate,
  roundsText,
  result,
  onChangeCandidate,
  onChangeRoundsText,
  onSelectPreset,
  onResultChange,
  onApiStatusChange,
  onOpenBenchmark,
}: PrimalityPageProps) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const activeControllerRef = useRef<AbortController | null>(null)
  const requestSeqRef = useRef(0)

  useEffect(() => {
    return () => {
      activeControllerRef.current?.abort()
    }
  }, [])

  const parsedRounds = Number(roundsText)
  const safeRounds =
    Number.isInteger(parsedRounds) && parsedRounds >= MIN_ROUNDS && parsedRounds <= MAX_ROUNDS
      ? parsedRounds
      : 20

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
    const explorer = document.getElementById('round-explorer')
    if (explorer) {
      explorer.scrollIntoView({ behavior: getScrollBehavior(), block: 'start' })
    }
  }

  async function handleCheck(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const numErr = validateIntegerString(candidate)
    if (numErr) {
      setError(numErr)
      return
    }
    const roundErr = validateRoundCount(roundsText, MIN_ROUNDS, MAX_ROUNDS)
    if (roundErr) {
      setError(roundErr)
      return
    }

    activeControllerRef.current?.abort()
    const controller = new AbortController()
    activeControllerRef.current = controller
    const seq = ++requestSeqRef.current

    setBusy(true)
    setError('')
    onResultChange(null)

    try {
      const normalized = normalizeIntegerInput(candidate)
      const response = await api.check(normalized, Number(roundsText), controller.signal)
      if (seq !== requestSeqRef.current) return
      onResultChange(response)
      onApiStatusChange(true)
    } catch (problem) {
      if (problem instanceof DOMException && problem.name === 'AbortError') return
      if (seq !== requestSeqRef.current) return
      setError(problem instanceof Error ? problem.message : 'Tekshirish xatosi')
      if (problem instanceof ApiClientError && problem.kind === 'network') {
        onApiStatusChange(false)
      }
    } finally {
      if (seq === requestSeqRef.current) {
        setBusy(false)
      }
    }
  }

  function handlePresetSelect(presetValue: string) {
    activeControllerRef.current?.abort()
    requestSeqRef.current += 1
    setBusy(false)
    setError('')
    onSelectPreset(presetValue)
  }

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
        onChangeValue={val => {
          onChangeCandidate(val)
          if (error) setError('')
        }}
        onChangeRoundsText={val => {
          onChangeRoundsText(val)
          if (error) setError('')
        }}
        onSelectPreset={handlePresetSelect}
        onSubmit={handleCheck}
      />

      {error && <InlineNotice variant="error" message={error} />}

      {busy && (
        <section className="loading-panel pg-enter" role="status" aria-live="polite">
          <div className="loading-panel-head">
            <span>Algoritmlar ishga tushirilmoqda…</span>
            <span className="loading-panel-sub">Ferma, Solovay–Strassen va Miller–Rabin ({safeRounds} raund)</span>
          </div>
          <div className="loading-bar-track" aria-hidden="true">
            <div className="loading-bar-runner" />
          </div>
        </section>
      )}

      {!result && !busy && (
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
      )}

      {result && (
        <>
          <div className="layer-divider" aria-hidden="true">
            <span>02 · Natijani tushunish</span>
          </div>

          <VerdictBanner
            result={result}
            onNewCheck={handleNewCheck}
            onScrollToExplorer={handleScrollToExplorer}
            onOpenBenchmark={onOpenBenchmark}
          />

          <AlgorithmComparison results={result.algorithms} />

          <div className="observatory-stack">
            <RoundExplorer key={`${result.n}:${result.k}`} data={result} />
            <RuntimeChart results={result.algorithms} />
          </div>
        </>
      )}

      <div className="layer-divider" aria-hidden="true">
        <span>03 · Nazariy tadqiqot va tajribalar</span>
      </div>

      <ProbabilityExplorer initialK={safeRounds} />

      <CarmichaelSection rounds={safeRounds} />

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
