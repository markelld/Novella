import type { ReactNode } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router'
import { signInPath, useMe } from '../lib/auth'
import { EmptyState, Loading } from './ui'

/** Staff routes: signed-out visitors go to Sign in, then come back. */
export function RequireStaff() {
  const { me, loading } = useMe()
  const location = useLocation()
  if (loading) return <Loading />
  // A temporary password has to be replaced first; Sign in handles that step.
  if (!me || me.mustChangePassword) return <Navigate to={signInPath(location.pathname + location.search)} replace />
  return <Outlet />
}

export function ManagersOnly({ children }: { children?: ReactNode }) {
  const { isManager, loading } = useMe()
  if (loading) return <Loading />
  if (!isManager) return <EmptyState>Head bartender and up only. Ask your head bartender if you need this changed.</EmptyState>
  return children ?? <Outlet />
}
