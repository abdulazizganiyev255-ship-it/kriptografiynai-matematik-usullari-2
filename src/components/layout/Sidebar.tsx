import { BarChart3, ChevronRight, RefreshCw, Search, ShieldCheck, Wifi, WifiOff, X } from 'lucide-react'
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
  onSelectPage: (page: AppPage) => void
  onSelectPreset: (value: string) => void
  onRetryHealth: () => void
  onCloseMobile: () => void
}

export function Sidebar({
  page,
  mobileOpen,
  health,
  onSelectPage,
  onSelectPreset,
  onRetryHealth,
  onCloseMobile,
}: SidebarProps) {
  return (
    <>
      <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`} aria-label="Yon navigatsiya">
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

        <div className="rail-divider" />
        <div className="rail-heading">Namuna sonlar</div>
        <div className="preset-rail">
          {PRESET_CANDIDATES.map(item => (
            <button
              key={item.value}
              type="button"
              className="preset-rail-btn"
              onClick={() => onSelectPreset(item.value)}
            >
              <span>
                {item.label} <span className="preset-val">· {item.note}</span>
              </span>
              <ChevronRight size={15} aria-hidden="true" />
            </button>
          ))}
        </div>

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
