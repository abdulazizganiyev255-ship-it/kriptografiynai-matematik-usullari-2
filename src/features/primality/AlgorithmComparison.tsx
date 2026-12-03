import { Fragment, useState } from 'react'
import { Check, ChevronDown, ChevronUp, CircleAlert, Scale } from 'lucide-react'
import { MathFormula } from '../../components/controls/MathFormula'
import type { AlgorithmName, AlgorithmResult } from '../../domain/contracts'
import {
  ALGO_FORMULAS,
  ALGO_HEX_COLORS,
  ALGO_LABELS,
  formatErrorBoundDisplay,
  formatTime,
  smallNumber,
} from '../../domain/mathFormat'

interface AlgorithmComparisonProps {
  results: AlgorithmResult[]
}

export function AlgorithmComparison({ results }: AlgorithmComparisonProps) {
  const [expanded, setExpanded] = useState<Partial<Record<AlgorithmName, boolean>>>({})

  function toggleDetails(algo: AlgorithmName) {
    setExpanded(prev => ({ ...prev, [algo]: !prev[algo] }))
  }

  return (
    <section className="surface-panel pg-enter" aria-label="Algoritmlar bo‘yicha natijalar">
      <div className="panel-header">
        <div>
          <h2>Algoritmlar bo‘yicha natijalar</h2>
          <p className="panel-subtitle">
            Bir xil son ustida uchta ehtimoliy testning xulosasi, bajarilgan raundlar soni va
            nazariy xatolik chegarasi.
          </p>
        </div>
      </div>

      {/* Desktop & Tablet Aligned Table */}
      <div className="comparison-table-wrap">
        <table className="comparison-matrix">
          <thead>
            <tr>
              <th>Algoritm va shart</th>
              <th>Natija</th>
              <th>Bajarilgan raundlar</th>
              <th>Vaqt</th>
              <th>Nazariy xatolik chegarasi</th>
              <th>Guvoh asos / Dalil</th>
              <th>Tafsilot</th>
            </tr>
          </thead>
          <tbody>
            {results.map(item => {
              const witness = item.logs.find(log => !log.passed)
              const witnessText = witness
                ? smallNumber(witness.witness_a, 10)
                : item.pre_filtered
                  ? item.is_prime
                    ? 'Kichik tublar jadvali'
                    : item.prefilter_factor
                      ? `Bo‘luvchi: ${item.prefilter_factor}`
                      : 'Dastlabki bo‘linishda'
                  : 'Topilmadi'
              const earlyStopped = !item.pre_filtered && item.rounds_run < item.rounds_requested && item.rounds_run > 0
              const isOpen = Boolean(expanded[item.algorithm])

              const statusTone =
                item.verdict === 'Prime'
                  ? 'verified'
                  : item.is_prime
                    ? 'probable'
                    : 'composite'
              const StatusIcon =
                item.verdict === 'Prime' ? Check : item.is_prime ? Scale : CircleAlert
              const statusLabel =
                item.verdict === 'Prime'
                  ? 'Aniq tub'
                  : item.is_prime
                    ? 'Ehtimoliy tub'
                    : 'Aniq murakkab'

              const lastLog = item.logs[item.logs.length - 1]

              return (
                <Fragment key={item.algorithm}>
                  <tr>
                    <td>
                      <div className="algo-name-cell">
                        <span
                          className="algo-swatch"
                          style={{ background: ALGO_HEX_COLORS[item.algorithm] }}
                          aria-hidden="true"
                        />
                        <div>
                          <strong>{ALGO_LABELS[item.algorithm]}</strong>
                          <div className="algo-formula-mini">
                            <MathFormula
                              value={ALGO_FORMULAS[item.algorithm]}
                              displayMode={false}
                              className="math-inline"
                            />
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`status-inline ${statusTone}`}>
                        <StatusIcon size={14} aria-hidden="true" />
                        {statusLabel}
                      </span>
                    </td>
                    <td className="mono tabular">
                      {item.rounds_run} / {item.rounds_requested}
                      {earlyStopped && (
                        <span className="early-stop-hint">Muddatidan oldin yakunlandi</span>
                      )}
                    </td>
                    <td className="mono tabular">{formatTime(item.elapsed_ms)}</td>
                    <td>
                      {formatErrorBoundDisplay(item.algorithm, item.pre_filtered, item.error_bound)}
                    </td>
                    <td className="mono" title={witness?.witness_a ?? item.prefilter_detail ?? undefined}>
                      {witnessText}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="text-tool-btn"
                        aria-expanded={isOpen}
                        onClick={() => toggleDetails(item.algorithm)}
                      >
                        {isOpen ? 'Yopish' : 'Batafsil'}
                        {isOpen ? <ChevronUp size={13} aria-hidden="true" /> : <ChevronDown size={13} aria-hidden="true" />}
                      </button>
                    </td>
                  </tr>
                  {isOpen && (
                    <tr className="comparison-detail-row">
                      <td colSpan={7}>
                        {lastLog ? (
                          <div>
                            {earlyStopped && (
                              <span>Sinov muddatidan oldin yakunlandi: </span>
                            )}
                            <strong>Oxirgi qayd ({lastLog.round_idx}-raund):</strong>{' '}
                            <span className="mono">{smallNumber(lastLog.expression, 32)}</span> →{' '}
                            <span className="mono">{smallNumber(lastLog.computed_value, 24)}</span>.{' '}
                            <span>{lastLog.note}</span>
                          </div>
                        ) : (
                          <div>
                            {item.prefilter_detail ||
                              'Dastlabki bo‘linish yoki kichik tublar jadvali orqali natija aniqlandi; tasodifiy asos tanlanmadi.'}
                          </div>
                        )}
                      </td>
                    </tr>
                  )}
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Compact Stacked Cards (<= 820px) */}
      <div className="comparison-mobile-list">
        {results.map(item => {
          const witness = item.logs.find(log => !log.passed)
          const witnessText = witness
            ? smallNumber(witness.witness_a, 10)
            : item.pre_filtered
              ? item.is_prime
                ? 'Kichik tublar jadvali'
                : item.prefilter_factor
                  ? `Bo‘luvchi: ${item.prefilter_factor}`
                  : 'Dastlabki bo‘linishda'
              : 'Topilmadi'
          const earlyStopped = !item.pre_filtered && item.rounds_run < item.rounds_requested && item.rounds_run > 0
          const statusTone =
            item.verdict === 'Prime' ? 'verified' : item.is_prime ? 'probable' : 'composite'
          const StatusIcon =
            item.verdict === 'Prime' ? Check : item.is_prime ? Scale : CircleAlert
          const statusLabel =
            item.verdict === 'Prime'
              ? 'Aniq tub'
              : item.is_prime
                ? 'Ehtimoliy tub'
                : 'Aniq murakkab'

          return (
            <article key={item.algorithm} className="comparison-mobile-item">
              <div className="comparison-mobile-head">
                <div className="algo-name-cell">
                  <span
                    className="algo-swatch"
                    style={{ background: ALGO_HEX_COLORS[item.algorithm] }}
                    aria-hidden="true"
                  />
                  <strong>{ALGO_LABELS[item.algorithm]}</strong>
                </div>
                <span className={`status-inline ${statusTone}`}>
                  <StatusIcon size={13} aria-hidden="true" />
                  {statusLabel}
                </span>
              </div>

              <dl className="comparison-mobile-dl">
                <div>
                  <dt>Bajarilgan raundlar</dt>
                  <dd className="mono tabular">
                    {item.rounds_run} / {item.rounds_requested}
                    {earlyStopped ? ' — Sinov muddatidan oldin yakunlandi' : ''}
                  </dd>
                </div>
                <div>
                  <dt>O‘lchangan vaqt</dt>
                  <dd className="mono tabular">{formatTime(item.elapsed_ms)}</dd>
                </div>
                <div>
                  <dt>Xatolik chegarasi</dt>
                  <dd>{formatErrorBoundDisplay(item.algorithm, item.pre_filtered, item.error_bound)}</dd>
                </div>
                <div>
                  <dt>Guvoh asos / Dalil</dt>
                  <dd className="mono">{witnessText}</dd>
                </div>
              </dl>
            </article>
          )
        })}
      </div>

      <p className="chart-caption">
        Bir martalik o‘lchov algoritmlarning umumiy tezlik reytingini bermaydi; tizimli taqqoslash
        uchun “Algoritmlarni taqqoslash” bo‘limidan foydalaning.
      </p>
    </section>
  )
}
