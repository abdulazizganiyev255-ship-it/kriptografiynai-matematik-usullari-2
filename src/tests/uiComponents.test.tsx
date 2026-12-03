import { createRef } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { executeCheckPayload } from '../../server/math/service'
import App from '../app/App'
import { Sidebar } from '../components/layout/Sidebar'
import { TopBar } from '../components/layout/TopBar'
import type { BenchmarkResponse } from '../domain/contracts'
import { BenchmarkTable } from '../features/benchmark/BenchmarkTable'
import { AlgorithmComparison } from '../features/primality/AlgorithmComparison'
import { RoundExplorer } from '../features/round-explorer/RoundExplorer'
import { PrimalityPage } from '../pages/PrimalityPage'

describe('UI state contracts, accessibility, and V3.3 features', () => {
  it('renders App with empty initial candidate input and no redundant sidebar presets', () => {
    const html = renderToStaticMarkup(<App />)
    expect(html).not.toContain('170141183460469231731687303715884105727</textarea>')
    expect(html).not.toContain('preset-rail')
    expect(html).toContain('Matematik asos (O‘quv rejimi)')
    expect(html).toContain('Nazariy ehtimollik va Karmaykl')
  })

  it('exposes explicit aria-expanded and aria-controls on mobile TopBar toggle and inert behavior wiring on Sidebar', () => {
    const ref = createRef<HTMLButtonElement>()
    const topbarClosed = renderToStaticMarkup(
      <TopBar page="check" mobileOpen={false} menuButtonRef={ref} onOpenMobile={vi.fn()} />,
    )
    expect(topbarClosed).toContain('aria-expanded="false"')
    expect(topbarClosed).toContain('aria-controls="primary-navigation-drawer"')

    const topbarOpen = renderToStaticMarkup(
      <TopBar page="check" mobileOpen={true} menuButtonRef={ref} onOpenMobile={vi.fn()} />,
    )
    expect(topbarOpen).toContain('aria-expanded="true"')

    const sidebarHtml = renderToStaticMarkup(
      <Sidebar
        page="check"
        mobileOpen={false}
        health="online"
        restoreFocusRef={ref}
        onSelectPage={vi.fn()}
        onRetryHealth={vi.fn()}
        onCloseMobile={vi.fn()}
      />,
    )
    expect(sidebarHtml).toContain('id="primary-navigation-drawer"')
    expect(sidebarHtml).toContain('Sonni tublikka tekshirish')
    expect(sidebarHtml).toContain('Algoritmlarni taqqoslash')
    expect(sidebarHtml).not.toContain('Namuna sonlar')
  })

  it('flags edited input against previously calculated result without erasing snapshot', () => {
    const result561 = executeCheckPayload(561n, 20)
    const html = renderToStaticMarkup(
      <PrimalityPage
        candidate="563"
        roundsText="20"
        result={result561}
        busy={false}
        error=""
        onChangeCandidate={vi.fn()}
        onChangeRoundsText={vi.fn()}
        onSelectPreset={vi.fn()}
        onSubmitCheck={vi.fn()}
        onOpenBenchmark={vi.fn()}
      />,
    )
    expect(html).toContain('Kiritish maydonidagi qiymatlar o‘zgartirildi')
    expect(html).toContain('Oldingi hisoblangan natija')
    expect(html).toContain('Joriy qiymatni tekshirish')
    expect(html).toContain('561')
    expect(html).toContain('Matematik asos')
    expect(html).toContain('Algoritmlar')
    expect(html).toContain('Nazariy ehtimollik')
  })

  it('displays exact mathematical prefilter evidence for 561 in AlgorithmComparison and RoundExplorer', () => {
    const result561 = executeCheckPayload(561n, 20)
    const comparisonHtml = renderToStaticMarkup(<AlgorithmComparison results={result561.algorithms} />)
    expect(comparisonHtml).toContain('Bo‘luvchi: 3')

    const explorerHtml = renderToStaticMarkup(<RoundExplorer data={result561} />)
    expect(explorerHtml).toContain('561 = 3 × 187')
    expect(explorerHtml).toContain('O‘quv rejimida deterministik misol ko‘rish')
  })

  it('separates Educational Mode explicitly when no executed check exists', () => {
    const html = renderToStaticMarkup(<RoundExplorer data={null} />)
    expect(html).toContain('O‘quv rejimi (deterministik misol)')
    expect(html).toContain('tasodifiy tekshiruv raundi sifatida bajarilmagan')
  })

  it('renders reproducible benchmark evidence and multi-format export buttons in BenchmarkTable', () => {
    const report: BenchmarkResponse = {
      rows: [
        {
          Bit_Length: 64,
          Candidate_Type: 'Tub nomzod',
          Algorithm: 'Miller-Rabin',
          Trials: 3,
          Rounds: 5,
          Avg_Time_ms: 0.12,
          Median_Time_ms: 0.11,
          Std_Dev_ms: 0.01,
          Min_Time_ms: 0.1,
          Max_Time_ms: 0.14,
          Verdict: 'Probably Prime',
          Error_Bound: '<= (1/4)^5',
          Verdict_Consistency: 'Consistent',
          Avg_Rounds_Run: 5,
          Min_Rounds_Run: 5,
          Max_Rounds_Run: 5,
        },
      ],
      candidates: [
        {
          bit_length: 64,
          candidate_type: 'Tub nomzod',
          value: '18446744073709551557',
          bit_length_actual: 64,
          digit_length: 20,
        },
      ],
      trials_log: [
        {
          bit_length: 64,
          candidate_type: 'Tub nomzod',
          algorithm: 'Miller-Rabin',
          trial_index: 1,
          elapsed_ms: 0.11,
          rounds_requested: 5,
          rounds_run: 5,
          verdict: 'Probably Prime',
          error_bound: '<= (1/4)^5',
          pre_filtered: false,
        },
      ],
      config: {
        bit_sizes: [64],
        k: 5,
        trials: 3,
        warmup_excluded: true,
        runtime: 'nodejs-bigint',
        timestamp_iso: '2026-12-02T00:00:00.000Z',
      },
    }

    const html = renderToStaticMarkup(<BenchmarkTable report={report} />)
    expect(html).toContain('Umumiy CSV')
    expect(html).toContain('Xom o‘lchovlar CSV')
    expect(html).toContain('Ilmiy hisobot JSON')
    expect(html).toContain('1 ta tekshirilgan nomzod va 1 ta xom o‘lchov qaydi')
    expect(html).toContain('18446744073709551557')
  })
})
