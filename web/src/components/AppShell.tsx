import { useEffect } from 'react'
import { Link, NavLink, Outlet, ScrollRestoration, useLocation, useMatches, useNavigate } from 'react-router'
import { onUnauthenticated, client } from '../lib/apollo'
import { isStaffPath, MeQuery, roleLabel, signInPath, useMe, useSignOut } from '../lib/auth'
import { cn } from '../lib/cn'
import { Icon, type IconName } from './Icon'
import { Logo } from './Logo'
import { ThemeToggle } from './ThemeToggle'
import { ButtonLink, Button } from './ui'

export type RouteHandle = { chrome?: false }

export function AppShell() {
  const navigate = useNavigate()
  const matches = useMatches()
  const hideChrome = matches.some((match) => (match.handle as RouteHandle | undefined)?.chrome === false)

  // A session can expire mid-shift: on UNAUTHENTICATED inside a staff screen,
  // go to Sign in and come back afterwards. Public screens ignore it.
  useEffect(
    () =>
      onUnauthenticated(() => {
        const { pathname, search } = window.location
        if (!isStaffPath(pathname)) return
        client.cache.writeQuery({ query: MeQuery, data: { __typename: 'Query', me: null } })
        navigate(signInPath(pathname + search), { replace: true })
      }),
    [navigate],
  )

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-[10px] focus:bg-ink focus:px-4 focus:py-2 focus:text-bg">
        Skip to content
      </a>
      {!hideChrome && (
        <>
          <PhoneHeader />
          <TopNav />
        </>
      )}
      <main
        id="main"
        className={cn(
          'mx-auto w-full max-w-[1200px] flex-1',
          hideChrome ? 'px-0' : 'px-4 pt-5 pb-[calc(96px+env(safe-area-inset-bottom))] nav:px-10 nav:pt-10 nav:pb-20',
        )}
      >
        <Outlet />
      </main>
      {!hideChrome && <BottomTabBar />}
      <ScrollRestoration />
    </div>
  )
}

function PhoneHeader() {
  return (
    // The page runs under the status bar (viewport-fit=cover), so the top bars pad down past it.
    <header className="no-print flex h-[calc(68px+env(safe-area-inset-top))] items-center justify-between border-b border-line px-4 pt-[env(safe-area-inset-top)] nav:hidden">
      <Link to="/" aria-label="Bar Novela, The Book">
        <Logo />
      </Link>
      <ThemeToggle />
    </header>
  )
}

const navLinkClasses = ({ isActive }: { isActive: boolean }) =>
  cn(
    'inline-flex h-11 items-center gap-2 border-b-2 px-1 font-medium',
    isActive ? 'border-ink text-ink' : 'border-transparent text-muted hover:text-ink',
  )

function TopNav() {
  const { me, isStaff } = useMe()
  const [signOut, signingOut] = useSignOut()
  const location = useLocation()

  return (
    <header className="no-print hidden border-b border-line pt-[env(safe-area-inset-top)] nav:block">
      <div className="mx-auto flex h-[84px] max-w-[1200px] items-center gap-10 px-10">
        <Link to="/" aria-label="Bar Novela, The Book">
          <Logo />
        </Link>
        <nav aria-label="Main" className="flex flex-1 items-center gap-7">
          <NavLink to="/" end className={navLinkClasses}>
            The Book
          </NavLink>
          <NavLink to="/batches" className={navLinkClasses}>
            Batches &amp; preps
          </NavLink>
          <NavLink to={isStaff ? '/inventory' : signInPath('/inventory')} className={navLinkClasses}>
            {!isStaff && <Icon name="lock" size={16} />}
            Inventory
          </NavLink>
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {me ? (
            <>
              <Link to="/account" className="inline-flex h-11 items-center rounded-full border border-line px-4 text-sm hover:bg-surface-2">
                <span className="font-bold">{me.name}</span>
                <span className="text-muted">&nbsp;·&nbsp;{roleLabel(me.role)}</span>
              </Link>
              <Button variant="ghost" size="sm" onClick={signOut} disabled={signingOut}>
                Sign out
              </Button>
            </>
          ) : (
            location.pathname !== '/sign-in' && (
              <ButtonLink to={signInPath(location.pathname + location.search)} variant="secondary" size="sm">
                Staff sign in
              </ButtonLink>
            )
          )}
        </div>
      </div>
    </header>
  )
}

function BottomTabBar() {
  const { isStaff } = useMe()
  const tabs: { to: string; label: string; icon: IconName; end?: boolean; locked?: boolean }[] = [
    { to: '/', label: 'Book', icon: 'book', end: true },
    { to: '/batches', label: 'Batches', icon: 'flask' },
    isStaff
      ? { to: '/inventory', label: 'Inventory', icon: 'box' }
      : { to: signInPath('/inventory'), label: 'Inventory', icon: 'lock', locked: true },
    isStaff ? { to: '/account', label: 'Account', icon: 'user' } : { to: '/sign-in', label: 'Sign in', icon: 'user' },
  ]

  return (
    <nav
      aria-label="Main"
      className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg pb-[env(safe-area-inset-bottom)] nav:hidden"
    >
      <ul className="grid grid-cols-4">
        {tabs.map((tab) => (
          <li key={tab.label}>
            <NavLink
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                cn(
                  'flex h-16 flex-col items-center justify-center gap-1 text-[12px] font-bold tracking-[1px] uppercase',
                  isActive && !tab.locked ? 'text-ink' : 'text-muted',
                )
              }
              aria-label={tab.locked ? `${tab.label} (staff only, sign in)` : undefined}
            >
              <Icon name={tab.icon} size={22} />
              {tab.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
