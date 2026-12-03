import { useCallback, useEffect, useRef, useState } from 'react'
import { Sidebar, type ApiHealthState, type AppPage } from '../components/layout/Sidebar'
import { TopBar } from '../components/layout/TopBar'
import type { CheckResponse } from '../domain/contracts'
import {
  MAX_ROUNDS,
  MIN_ROUNDS,
  normalizeIntegerInput,
  validateIntegerString,
  validateRoundCount,
} from '../domain/validation'
import { BenchmarkPage } from '../pages/BenchmarkPage'
import { PrimalityPage } from '../pages/PrimalityPage'
import { api, ApiClientError } from '../services/api'

export default function App() {
  const [page, setPage] = useState<AppPage>('check')
  const [mobileMenu, setMobileMenu] = useState(false)
  const [candidate, setCandidate] = useState('')
  const [roundsText, setRoundsText] = useState('20')
  const [result, setResult] = useState<CheckResponse | null>(null)
  const [checkBusy, setCheckBusy] = useState(false)
  const [checkError, setCheckError] = useState('')
  const [health, setHealth] = useState<ApiHealthState>('checking')

  const menuButtonRef = useRef<HTMLButtonElement | null>(null)
  const activeCheckControllerRef = useRef<AbortController | null>(null)
  const checkSeqRef = useRef(0)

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

  const abortActiveCheck = useCallback(() => {
    activeCheckControllerRef.current?.abort()
    activeCheckControllerRef.current = null
    checkSeqRef.current += 1
    setCheckBusy(false)
  }, [])

  useEffect(() => abortActiveCheck, [abortActiveCheck])

  const runCheck = useCallback(
    async (rawCandidate: string, rawRounds: string) => {
      const numErr = validateIntegerString(rawCandidate)
      if (numErr) {
        setCheckError(numErr)
        return
      }
      const roundErr = validateRoundCount(rawRounds, MIN_ROUNDS, MAX_ROUNDS)
      if (roundErr) {
        setCheckError(roundErr)
        return
      }

      abortActiveCheck()
      const controller = new AbortController()
      activeCheckControllerRef.current = controller
      const seq = checkSeqRef.current

      setCheckBusy(true)
      setCheckError('')

      try {
        const normalized = normalizeIntegerInput(rawCandidate)
        const response = await api.check(normalized, Number(rawRounds), controller.signal)
        if (seq !== checkSeqRef.current) return
        setResult(response)
        setHealth('online')
      } catch (problem) {
        if (problem instanceof DOMException && problem.name === 'AbortError') return
        if (seq !== checkSeqRef.current) return
        setCheckError(problem instanceof Error ? problem.message : 'Tekshirish xatosi')
        if (problem instanceof ApiClientError && problem.kind === 'network') {
          setHealth('offline')
        }
      } finally {
        if (seq === checkSeqRef.current) {
          setCheckBusy(false)
        }
      }
    },
    [abortActiveCheck],
  )

  const handleSelectPage = useCallback(
    (nextPage: AppPage) => {
      if (nextPage !== page) {
        abortActiveCheck()
      }
      setPage(nextPage)
      setMobileMenu(false)
    },
    [abortActiveCheck, page],
  )

  const handleSelectPreset = useCallback(
    (presetValue: string) => {
      abortActiveCheck()
      setCheckError('')
      setCandidate(presetValue)
      setResult(null)
      setPage('check')
      setMobileMenu(false)
    },
    [abortActiveCheck],
  )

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
        restoreFocusRef={menuButtonRef}
        onSelectPage={handleSelectPage}
        onRetryHealth={checkHealth}
        onCloseMobile={() => setMobileMenu(false)}
      />

      <div className="main-pane">
        <TopBar
          page={page}
          mobileOpen={mobileMenu}
          menuButtonRef={menuButtonRef}
          onOpenMobile={() => setMobileMenu(true)}
        />

        {page === 'check' ? (
          <PrimalityPage
            candidate={candidate}
            roundsText={roundsText}
            result={result}
            busy={checkBusy}
            error={checkError}
            onChangeCandidate={next => {
              setCandidate(next)
              if (checkError) setCheckError('')
            }}
            onChangeRoundsText={next => {
              setRoundsText(next)
              if (checkError) setCheckError('')
            }}
            onSelectPreset={handleSelectPreset}
            onSubmitCheck={() => void runCheck(candidate, roundsText)}
            onOpenBenchmark={() => handleSelectPage('compare')}
          />
        ) : (
          <BenchmarkPage inheritedRounds={safeRounds} />
        )}
      </div>
    </div>
  )
}
