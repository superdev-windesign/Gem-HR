import { useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  RiBankCardLine, RiBarChartBoxLine, RiBillLine, RiBuilding2Line, RiDashboardLine, RiFileTextLine, RiGroupLine,
  RiHandCoinLine, RiLineChartLine, RiLogoutBoxRLine, RiMenuLine, RiMoonLine, RiNotification3Line, RiSearchLine,
  RiSettings3Line, RiSunLine, RiWallet3Line,
} from '@remixicon/react'
import {
  Button, Chip, Dialog, DialogTrigger, Drawer, IconButton, Kbd, Popover, SegmentedControl, SegmentedControlItem,
  SideNavigation, StatusDot,
} from '@windesign-ds/react'
import ErrorBoundary from './ErrorBoundary'
import GlobalSearch from './GlobalSearch'
import { Avatar, PageSkeleton } from './ui'
import { useTheme } from '../store/ThemeContext'
import { useStore } from '../store/StoreContext'
import { useAuth } from '../store/AuthContext'
import { relativeTime } from '../lib/format'

const NAV = [
  { id: '/', label: 'Dashboard', icon: RiDashboardLine },
  { id: '/employees', label: 'Employees', icon: RiGroupLine },
  { id: '/payroll', label: 'Payroll', icon: RiWallet3Line },
  { id: '/documents', label: 'Documents', icon: RiFileTextLine },
  { id: '/invoices', label: 'Invoices', icon: RiBillLine },
  { id: '/clients', label: 'Clients', icon: RiBuilding2Line },
  { id: '/expenses', label: 'Expenses', icon: RiBankCardLine },
  { id: '/custom-payments', label: 'Custom Payments', icon: RiHandCoinLine },
  { id: '/finance', label: 'Finance', icon: RiLineChartLine },
  { id: '/reports', label: 'Reports', icon: RiBarChartBoxLine },
  { id: '/settings', label: 'Settings', icon: RiSettings3Line },
].map((n) => ({ ...n, href: n.id }))

const SECTIONS = [{ items: NAV }]

// The nav item that owns the current path ("/employees/abc" → "/employees").
const currentNav = (path) => (path === '/' ? '/' : NAV.find((n) => n.id !== '/' && path.startsWith(n.id))?.id)

// Pick a skeleton shape that matches the page being loaded.
function skeletonVariant(path) {
  if (path === '/' || path === '/finance') return 'dashboard'
  if (/^\/employees\/.+/.test(path) || /^\/clients\/.+/.test(path)) return 'profile'
  if (path === '/clients' || path === '/settings') return 'cards'
  if (['/payroll', '/invoices', '/expenses', '/custom-payments'].includes(path)) return 'stats'
  return 'table'
}

function Logo() {
  return (
    <div className="flex min-w-0 items-center gap-2.5 px-2.5">
      <div className="grid size-9 shrink-0 place-items-center rounded-control-md bg-accent-600 text-body-md-strong text-on-action shadow-raised">W</div>
      <div className="min-w-0 leading-tight">
        <p className="truncate text-body-md-strong text-fg">Windesign OS</p>
        <p className="truncate text-caption text-fg-tertiary">Business OS</p>
      </div>
    </div>
  )
}

const STATUS = {
  online: { dot: 'green', label: 'Connected' },
  offline: { dot: 'red', label: 'Offline' },
  saving: { dot: 'yellow', label: 'Saving', pulse: true },
  connecting: { dot: 'yellow', label: 'Syncing', pulse: true },
}

export default function AppLayout() {
  const { theme, setTheme } = useTheme()
  const { settings, activity, status, loading } = useStore()
  const { user, logout, authEnabled } = useAuth()
  const [searchOpen, setSearchOpen] = useState(false)
  const [mobileNav, setMobileNav] = useState(false)
  const nav = useNavigate()
  const location = useLocation()
  const s = STATUS[status] || STATUS.connecting

  const onNavigate = (id, event) => {
    event.preventDefault()
    setMobileNav(false)
    nav(id)
  }

  const sidebar = (
    <div className="flex h-full min-h-0 flex-col gap-4 px-3 pt-4 pb-3">
      <Logo />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <SideNavigation aria-label="Main" sections={SECTIONS} currentId={currentNav(location.pathname)} onNavigate={onNavigate} />
      </div>
      <div className="flex min-w-0 items-center gap-3 rounded-control-md border border-line bg-surface py-2 ps-2 pe-3 shadow-raised">
        <Avatar name={user?.name || settings.company.name} src={user?.picture} size={32} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-body-sm-strong text-fg" title={user?.name || settings.company.name}>{user?.name || settings.company.name}</p>
          <p className="truncate text-caption text-fg-tertiary">{user?.email || 'Admin · CEO'}</p>
        </div>
        {authEnabled && user && <IconButton icon={RiLogoutBoxRLine} variant="ghost" size="sm" aria-label="Sign out" onPress={logout} />}
      </div>
    </div>
  )

  return (
    <div className="min-h-dvh bg-canvas lg:flex">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 border-e border-line bg-muted lg:block">{sidebar}</aside>

      {/* Mobile sidebar */}
      <Drawer isOpen={mobileNav} onOpenChange={setMobileNav} placement="start" size="sm">
        <Dialog aria-label="Menu" showClose={false} bodyClassName="!p-0 bg-muted">{sidebar}</Dialog>
      </Drawer>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-line bg-canvas/85 px-4 backdrop-blur sm:gap-3 sm:px-6">
          <IconButton className="lg:hidden" icon={RiMenuLine} variant="ghost" aria-label="Open menu" onPress={() => setMobileNav(true)} />
          <Button variant="secondary" leadingIcon={RiSearchLine} onPress={() => setSearchOpen(true)} className="min-w-0 flex-1 justify-start sm:max-w-md [&>span]:flex [&>span]:flex-1 [&>span]:items-center [&>span]:justify-between [&>span]:text-fg-tertiary">
            <span className="truncate">Search anything…</span>
            <Kbd className="max-sm:hidden">⌘K</Kbd>
          </Button>
          <div className="flex-1" />
          <Chip variant="compact" color="soft" className="gap-1.5 max-sm:hidden" title={`Database: ${s.label}`}>
            <StatusDot color={s.dot} pulse={s.pulse} />
            {s.label}
          </Chip>
          <DialogTrigger>
            <span className="relative inline-flex">
              <IconButton icon={RiNotification3Line} variant="ghost" aria-label="Recent activity" />
              {activity.length > 0 && <StatusDot color="red" className="pointer-events-none absolute end-1 top-1 size-2" />}
            </span>
            <Popover title="Recent activity" placement="bottom end" className="w-80 max-w-[calc(100vw-2rem)]">
              {({ close }) => (
                <div className="-mx-1 flex flex-col">
                  <ul className="flex max-h-80 flex-col overflow-y-auto">
                    {activity.slice(0, 12).map((a) => (
                      <li key={a.id} className="border-b border-line px-1 py-2.5 last:border-0">
                        <p className="line-clamp-2 break-words text-body-sm text-fg" title={a.message}>{a.message}</p>
                        <p className="mt-0.5 text-caption text-fg-tertiary">{a.type} · {relativeTime(a.date)}</p>
                      </li>
                    ))}
                    {activity.length === 0 && <li className="py-6 text-center text-body-sm text-fg-tertiary">Nothing yet.</li>}
                  </ul>
                  <Button variant="tertiary" size="sm" className="mt-1 self-start" onPress={() => { close(); nav('/reports') }}>View activity log</Button>
                </div>
              )}
            </Popover>
          </DialogTrigger>
          <SegmentedControl aria-label="Theme" selectedKeys={[theme]} onSelectionChange={(k) => { const v = [...k][0]; if (v) setTheme(v) }}>
            <SegmentedControlItem id="light" aria-label="Light theme"><RiSunLine className="size-4" /></SegmentedControlItem>
            <SegmentedControlItem id="dark" aria-label="Dark theme"><RiMoonLine className="size-4" /></SegmentedControlItem>
          </SegmentedControl>
        </header>

        <main className="mx-auto w-full max-w-[1400px] flex-1 p-4 sm:p-6">
          {loading ? (
            <PageSkeleton variant={skeletonVariant(location.pathname)} />
          ) : (
            <ErrorBoundary key={location.pathname}>
              <div className="animate-reveal">
                <Outlet />
              </div>
            </ErrorBoundary>
          )}
        </main>
      </div>

      <GlobalSearch open={searchOpen} onClose={() => setSearchOpen(false)} onOpenChange={setSearchOpen} />
    </div>
  )
}
