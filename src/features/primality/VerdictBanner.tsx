import { useEffect, useRef, useState } from 'react'
import {
  ArrowDown,
  BarChart3,
  Check,
  CircleAlert,
  Copy,
  FileJson,
  RotateCcw,
  Scale,
  ShieldCheck,
} from 'lucide-react'
import type { CheckResponse } from '../../domain/contracts'
import { smallNumber, verdictTitle } from '../../domain/mathFormat'

interface VerdictBannerProps {
  result: CheckResponse
  staleNotice?: boolean
  onNewCheck: () => void
  onOpenBenchmark: () => void
  onScrollToExplorer: () => void
}

export function VerdictBanner({
  result,
  staleNotice = false,
  onNewCheck,
  onOpenBenchmark,
  onScrollToExplorer,
}: VerdictBannerProps) {
  const [copied, setCopied] = useState(false)
  const [exported, setExported] = useState(false)
  const [actionError, setActionError] = useState('')
  const copyTimerRef = useRef<number | null>(null)
  const exportTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current)
      if (exportTimerRef.current) window.clearTimeout(exportTimerRef.current)
    }
  }, [])

  const Icon =
    result.verdict === 'composite'
      ? CircleAlert
      : result.verdict === 'verified_prime'
        ? ShieldCheck
        : Scale

  const evidenceLabel =
    result.verdict === 'verified_prime'
      ? 'Deterministik tasdiq (n < 2⁶⁴ etalon yoki kichik tublar ro‘yxati)'
      : result.verdict === 'composite'
        ? 'Deterministik bo‘luvchi yoki murakkablik guvohi topildi'
        : 'Ehtimoliy xulosa (barcha raundlar o‘tdi, qat’iy isbot emas)'

  async function copyCandidate() {
    setActionError('')
    try {
      await navigator.clipboard.writeText(result.n)
      setCopied(true)
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current)
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setActionError('Sonni buferga nusxalab bo‘lmadi.')
    }
  }

  function exportJson() {
    setActionError('')
    try {
      const payload = JSON.stringify(result, null, 2)
      const blob = new Blob([payload], { type: 'application/json;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `primeguard_check_${result.bit_length}bit.json`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      setExported(true)
      if (exportTimerRef.current) window.clearTimeout(exportTimerRef.current)
      exportTimerRef.current = window.setTimeout(() => setExported(false), 2000)
    } catch {
      setActionError('Natijani JSON formatida yuklab bo‘lmadi.')
    }
  }

  return (
    <section
      className={`verdict-banner pg-enter ${result.verdict}`}
      aria-live="polite"
      aria-label="Yakuniy matematik xulosa"
    >
      <div className="verdict-top">
        <div className="verdict-identity">
          <div className="verdict-icon-wrap" aria-hidden="true">
            <Icon size={24} />
          </div>
          <div>
            <div className="verdict-heading-label">
              {staleNotice ? 'Oldingi hisoblangan natija · ' : 'Yakuniy xulosa · '}
              {evidenceLabel}
            </div>
            <h2 className="verdict-title">{verdictTitle(result.verdict)}</h2>
            <p className="verdict-explanation">{result.explanation}</p>
          </div>
        </div>

        <div className="verdict-actions">
          <button
            type="button"
            className={`btn-secondary ${copied ? 'is-confirmed' : ''}`}
            onClick={copyCandidate}
          >
            {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
            {copied ? 'Nusxalandi' : 'Sonni nusxalash'}
          </button>
          <button
            type="button"
            className={`btn-secondary ${exported ? 'is-confirmed' : ''}`}
            onClick={exportJson}
          >
            {exported ? <Check size={15} aria-hidden="true" /> : <FileJson size={15} aria-hidden="true" />}
            {exported ? 'JSON yuklandi' : 'Natijani yuklab olish (JSON)'}
          </button>
        </div>
      </div>

      <div className="verdict-meta-row tabular">
        <span>
          Tekshirilgan son:{' '}
          <span className="verdict-candidate-value" title={result.n}>
            {smallNumber(result.n, 22)}
          </span>
        </span>
        <span aria-hidden="true">·</span>
        <span>
          Bit uzunligi: <strong>{result.bit_length} bit</strong>
        </span>
        <span aria-hidden="true">·</span>
        <span>
          Raqamlar: <strong>{result.digit_length}</strong>
        </span>
        <span aria-hidden="true">·</span>
        <span>
          So‘ralgan raundlar: <strong>k = {result.k}</strong>
        </span>
      </div>

      <div className="verdict-next-paths">
        <button type="button" className="text-link-btn" onClick={onNewCheck}>
          <RotateCcw size={14} aria-hidden="true" />
          Yangi tekshiruv
        </button>
        <span aria-hidden="true" style={{ color: 'var(--border-strong)' }}>·</span>
        <button type="button" className="text-link-btn" onClick={onScrollToExplorer}>
          <ArrowDown size={14} aria-hidden="true" />
          Raund qadamlarini ko‘rish
        </button>
        <span aria-hidden="true" style={{ color: 'var(--border-strong)' }}>·</span>
        <button type="button" className="text-link-btn" onClick={onOpenBenchmark}>
          <BarChart3 size={14} aria-hidden="true" />
          Algoritmlarni taqqoslash
        </button>
      </div>

      {actionError && (
        <div className="verdict-meta-row" role="alert">
          <span>{actionError}</span>
        </div>
      )}
    </section>
  )
}
