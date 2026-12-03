import { type RefObject } from 'react'
import { ChevronRight, Menu } from 'lucide-react'
import type { AppPage } from './Sidebar'

interface TopBarProps {
  page: AppPage
  mobileOpen: boolean
  menuButtonRef?: RefObject<HTMLButtonElement | null>
  onOpenMobile: () => void
}

export function TopBar({ page, mobileOpen, menuButtonRef, onOpenMobile }: TopBarProps) {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          ref={menuButtonRef}
          type="button"
          className="menu-toggle"
          onClick={onOpenMobile}
          aria-label="Menyuni ochish"
          aria-expanded={mobileOpen}
          aria-controls="primary-navigation-drawer"
        >
          <Menu size={19} aria-hidden="true" />
        </button>
        <div className="breadcrumb">
          <span>PrimeGuard</span>
          <ChevronRight size={14} aria-hidden="true" />
          <strong>
            {page === 'check' ? 'Sonni tublikka tekshirish' : 'Algoritmlarni taqqoslash'}
          </strong>
        </div>
      </div>
      <div className="topbar-meta">Ehtimoliy tublik algoritmlari laboratoriyasi</div>
    </header>
  )
}
