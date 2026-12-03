import { type RefObject, useEffect, useRef, useState } from 'react'
import { BarChart3, RefreshCw, Search, ShieldCheck, Wifi, WifiOff, X } from 'lucide-react'
import type { PresetCandidate } from '../../domain/contracts'

export type AppPage = 'check' | 'compare'
export type ApiHealthState = 'checking' | 'online' | 'offline'

export const PRESET_CANDIDATES: PresetCandidate[] = [
  { value: '17', label: 'Tub son', note: '17' },
  { value: '91', label: 'Murakkab son', note: '91 (7 × 13)' },
  { value: '561', label: 'Karmaykl soni', note: '561' },
  {
    value: '170141183460469231731687303715884105727',
    label: '127-bit tub son',
    note: '2¹²⁷ − 1',
  },
]

interface SidebarProps {
  page: AppPage
  mobileOpen: boolean
  health: ApiHealthState
  restoreFocusRef?: RefObject<HTMLButtonElement | null>
  onSelectPage: (page: AppPage) => void
  onRetryHealth: () => void
  onCloseMobile: () => void
}

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const nodes = container.querySelectorAll<HTMLElement>(
    'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
  )
  return Array.from(nodes).filter(el => el.offsetParent !== null || el.getClientRects().length > 0)
}

export function Sidebar({
  page,
  mobileOpen,
  health,
  restoreFocusRef,
  onSelectPage,
  onRetryHealth,
  onCloseMobile,
}: SidebarProps) {
  const asideRef = useRef<HTMLElement | null>(null)
  const closeBtnRef = useRef<HTMLButtonElement | null>(null)
  const wasMobileOpenRef = useRef(false)
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
    return window.matchMedia('(max-width: 820px)').matches
  })

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const mq = window.matchMedia('(max-width: 820px)')
    const sync = () => setIsMobileViewport(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  const isDrawerHidden = isMobileViewport && !mobileOpen

  useEffect(() => {
    const aside = asideRef.current
    if (!aside) return
    if (isDrawerHidden) {
      aside.setAttribute('inert', '')
    } else {
      aside.removeAttribute('inert')
    }
  }, [isDrawerHidden])

  useEffect(() => {
    if (!isMobileViewport) return

    if (mobileOpen) {
      wasMobileOpenRef.current = true
      closeBtnRef.current?.focus()

      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          event.preventDefault()
          onCloseMobile()
          return
        }
        if (event.key === 'Tab' && asideRef.current) {
          const focusables = getFocusableElements(asideRef.current)
          if (focusables.length === 0) return
          const first = focusables[0]
          const last = focusables[focusables.length - 1]
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault()
            last.focus()
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault()
            first.focus()
          }
        }
      }

      document.addEventListener('keydown', handleKeyDown)
      return () => document.removeEventListener('keydown', handleKeyDown)
    } else if (wasMobileOpenRef.current) {
      wasMobileOpenRef.current = false
      restoreFocusRef?.current?.focus()
    }
  }, [isMobileViewport, mobileOpen, onCloseMobile, restoreFocusRef])

  return (
    <>
      <aside
        id="primary-navigation-drawer"
        ref={asideRef}
        className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}
        aria-label="Yon navigatsiya"
        aria-hidden={isDrawerHidden ? true : undefined}
        aria-modal={isMobileViewport && mobileOpen ? true : undefined}
        role={isMobileViewport && mobileOpen ? 'dialog' : undefined}
      >
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <ShieldCheck size={22} />
          </span>
          <div className="brand-text">
            <strong>
              Prime<span>Guard</span>
            </strong>
            <small>Tublik laboratoriyasi</small>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="mobile-close"
            aria-label="Menyuni yopish"
            onClick={onCloseMobile}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="rail-divider" />
        <div className="rail-heading">Ishchi bo‘limlar</div>
        <nav className="nav-list" aria-label="Asosiy navigatsiya">
          <button
            type="button"
            className={`nav-item ${page === 'check' ? 'active' : ''}`}
            aria-current={page === 'check' ? 'page' : undefined}
            onClick={() => onSelectPage('check')}
          >
            <Search size={17} aria-hidden="true" />
            <span>Sonni tublikka tekshirish</span>
          </button>
          <button
            type="button"
            className={`nav-item ${page === 'compare' ? 'active' : ''}`}
            aria-current={page === 'compare' ? 'page' : undefined}
            onClick={() => onSelectPage('compare')}
          >
            <BarChart3 size={17} aria-hidden="true" />
            <span>Algoritmlarni taqqoslash</span>
          </button>
        </nav>

        <div className="rail-footer">
          <div className="formula-reference">
            <div className="formula-reference-label">Miller–Rabin ajratmasi</div>
            <div className="formula-reference-math">n − 1 = 2ˢ · d</div>
          </div>

          <div className="api-status-bar">
            <span className={`api-status-text ${health}`}>
              {health === 'online' ? (
                <Wifi size={14} aria-hidden="true" />
              ) : (
                <WifiOff size={14} aria-hidden="true" />
              )}
              <span>
                {health === 'online'
                  ? 'API serveri: Faol'
                  : health === 'checking'
                    ? 'API tekshirilmoqda…'
                    : 'API bilan aloqa yo‘q'}
              </span>
            </span>
            {health === 'offline' && (
              <button
                type="button"
                className="icon-btn"
                onClick={onRetryHealth}
                aria-label="API ulanishini qayta tekshirish"
              >
                <RefreshCw size={14} aria-hidden="true" />
              </button>
            )}
          </div>
          <div className="rail-meta">PrimeGuard · Akademik laboratoriya</div>
        </div>
      </aside>

      {mobileOpen && (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="Menyuni yopish"
          onClick={onCloseMobile}
        />
      )}
    </>
  )
}
