import { ChevronRight, Menu } from 'lucide-react'
import type { AppPage } from './Sidebar'

interface TopBarProps {
  page: AppPage
  onOpenMobile: () => void
}

export function TopBar({ page, onOpenMobile }: TopBarProps) {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="menu-toggle"
          onClick={onOpenMobile}
          aria-label="Menyuni ochish"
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
