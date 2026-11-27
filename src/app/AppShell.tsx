import { useEffect, useRef, type ReactNode } from 'react'
import { BackupActions } from '../features/backup/BackupActions'
import { PwaStatus } from '../components/ui/PwaStatus'

type AppRoute = 'today' | 'kanban'

interface AppShellProps {
  activeRoute: AppRoute
  children: ReactNode
  onNavigate: (route: AppRoute) => void
}

export function AppShell({ activeRoute, children, onNavigate }: AppShellProps) {
  const actionsMenuRef = useRef<HTMLDetailsElement>(null)

  useEffect(() => {
    function closeMenuWhenClickingOutside(event: PointerEvent) {
      const menu = actionsMenuRef.current
      if (menu?.open && event.target instanceof Node && !menu.contains(event.target)) {
        menu.open = false
      }
    }

    document.addEventListener('pointerdown', closeMenuWhenClickingOutside)
    return () => document.removeEventListener('pointerdown', closeMenuWhenClickingOutside)
  }, [])

  return (
    <div className="app-frame">
      <header className="topbar">
        <a
          className="brand"
          href="/hoje"
          onClick={(event) => {
            event.preventDefault()
            onNavigate('today')
          }}
          aria-label="Agenda Kambam — ir para Hoje"
        >
          <span className="brand-mark" aria-hidden="true">
            K
          </span>
          <span>
            Agenda <strong>Kambam</strong>
          </span>
        </a>

        <details className="actions-menu" ref={actionsMenuRef}>
          <summary aria-label="Abrir menu de ações">
            <span aria-hidden="true">•••</span>
          </summary>
          <div className="actions-popover">
            <p className="popover-title">Seus dados</p>
            <BackupActions />
          </div>
        </details>
      </header>

      <main className="main-content">{children}</main>

      <PwaStatus />

      <nav className="bottom-nav" aria-label="Navegação principal">
        <button
          className={`nav-item${activeRoute === 'today' ? ' is-active' : ''}`}
          type="button"
          aria-current={activeRoute === 'today' ? 'page' : undefined}
          onClick={() => onNavigate('today')}
        >
          <span className="nav-icon" aria-hidden="true">
            ◷
          </span>
          <span>Hoje</span>
        </button>
        <button
          className={`nav-item${activeRoute === 'kanban' ? ' is-active' : ''}`}
          type="button"
          aria-current={activeRoute === 'kanban' ? 'page' : undefined}
          onClick={() => onNavigate('kanban')}
        >
          <span className="nav-icon" aria-hidden="true">
            ▤
          </span>
          <span>Kanban</span>
        </button>
      </nav>
    </div>
  )
}
