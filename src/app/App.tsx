import { useEffect, useState } from 'react'
import { AppShell } from './AppShell'
import { TodayPage } from '../features/today/TodayPage'
import { KanbanPage } from '../features/kanban/KanbanPage'

type AppRoute = 'today' | 'kanban'

function routeFromPath(pathname: string): AppRoute {
  return pathname.replace(/\/+$/, '').endsWith('/kanban') ? 'kanban' : 'today'
}

function pathForRoute(route: AppRoute): string {
  return route === 'kanban' ? '/kanban' : '/hoje'
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    routeFromPath(window.location.pathname),
  )

  useEffect(() => {
    const syncRoute = () => setRoute(routeFromPath(window.location.pathname))
    window.addEventListener('popstate', syncRoute)
    return () => window.removeEventListener('popstate', syncRoute)
  }, [])

  function navigate(nextRoute: AppRoute) {
    const nextPath = pathForRoute(nextRoute)
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath)
      setRoute(nextRoute)
    }
  }

  return (
    <AppShell activeRoute={route} onNavigate={navigate}>
      {route === 'today' ? <TodayPage /> : <KanbanPage />}
    </AppShell>
  )
}
