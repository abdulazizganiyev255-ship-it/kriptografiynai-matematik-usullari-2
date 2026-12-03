import { useCallback, useEffect, useState } from 'react'
import { Sidebar, type ApiHealthState, type AppPage } from '../components/layout/Sidebar'
import { TopBar } from '../components/layout/TopBar'
import type { CheckResponse } from '../domain/contracts'
import { MAX_ROUNDS, MIN_ROUNDS } from '../domain/validation'
import { BenchmarkPage } from '../pages/BenchmarkPage'
import { PrimalityPage } from '../pages/PrimalityPage'
import { api } from '../services/api'

const DEFAULT_CANDIDATE = '170141183460469231731687303715884105727'

export default function App() {
  const [page, setPage] = useState<AppPage>('check')
  const [mobileMenu, setMobileMenu] = useState(false)
  const [candidate, setCandidate] = useState(DEFAULT_CANDIDATE)
  const [roundsText, setRoundsText] = useState('20')
  const [result, setResult] = useState<CheckResponse | null>(null)
  const [health, setHealth] = useState<ApiHealthState>('checking')

  const checkHealth = useCallback(() => {
    setHealth('checking')
    const controller = new AbortController()
    api
      .health(controller.signal)
      .then(() => setHealth('online'))
      .catch(err => {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setHealth('offline')
      })
    return () => controller.abort()
  }, [])

  useEffect(() => checkHealth(), [checkHealth])

  function handleSelectPreset(presetValue: string) {
    setCandidate(presetValue)
    setResult(null)
    setPage('check')
    setMobileMenu(false)
  }

  const parsedRounds = Number(roundsText)
  const safeRounds =
    Number.isInteger(parsedRounds) && parsedRounds >= MIN_ROUNDS && parsedRounds <= MAX_ROUNDS
      ? parsedRounds
      : 20

  return (
    <div className="app-shell">
      <Sidebar
        page={page}
        mobileOpen={mobileMenu}
        health={health}
        onSelectPage={nextPage => {
          setPage(nextPage)
          setMobileMenu(false)
        }}
        onSelectPreset={handleSelectPreset}
        onRetryHealth={checkHealth}
        onCloseMobile={() => setMobileMenu(false)}
      />

      <div className="main-pane">
        <TopBar page={page} onOpenMobile={() => setMobileMenu(true)} />

        {page === 'check' ? (
          <PrimalityPage
            candidate={candidate}
            roundsText={roundsText}
            result={result}
            onChangeCandidate={setCandidate}
            onChangeRoundsText={setRoundsText}
            onSelectPreset={handleSelectPreset}
            onResultChange={setResult}
            onApiStatusChange={online => setHealth(online ? 'online' : 'offline')}
            onOpenBenchmark={() => setPage('compare')}
          />
        ) : (
          <BenchmarkPage inheritedRounds={safeRounds} />
        )}
      </div>
    </div>
  )
}
