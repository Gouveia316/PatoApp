import { BrowserRouter, NavLink, Navigate, Route, Routes } from 'react-router-dom'
import { AppProvider, useApp } from './lib/store'
import { isConfigured } from './lib/supabase'
import { AuthPage } from './pages/Auth'
import { Onboarding } from './pages/Onboarding'
import { TodayPage } from './pages/Today'
import { GoalsPage } from './pages/Goals'
import { DuckPage } from './pages/DuckPage'
import { RewardsPage } from './pages/Rewards'
import { UsPage } from './pages/Us'
import { CelebrationOverlay, Spinner, Toasts, cx } from './components/ui'
import { Duck } from './duck/Duck'

export default function App() {
  if (!isConfigured) return <NotConfigured />
  return (
    <AppProvider>
      <BrowserRouter>
        <Shell />
        <Toasts />
        <CelebrationOverlay />
      </BrowserRouter>
    </AppProvider>
  )
}

function Shell() {
  const { session, loaded, me, couple } = useApp()
  if (session === undefined) return <Spinner />
  if (!session) return <AuthPage />
  if (!loaded) return <Spinner />
  if (!me?.couple_id || !couple) return <Onboarding />

  return (
    <div className="mx-auto min-h-full max-w-lg">
      <main className="pt-safe pb-[calc(env(safe-area-inset-bottom)+96px)]">
        <Routes>
          <Route path="/" element={<TodayPage />} />
          <Route path="/goals" element={<GoalsPage />} />
          <Route path="/duck" element={<DuckPage />} />
          <Route path="/rewards" element={<RewardsPage />} />
          <Route path="/us" element={<UsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <TabBar />
    </div>
  )
}

function TabBar() {
  const { me, messages, purchases, rewards, partner } = useApp()
  const unread = messages.filter((m) => m.receiver_id === me?.id && !m.read_at && m.kind !== 'reaction').length
  const rewardsBadge =
    purchases.filter((p) => p.status === 'pending' && p.buyer_id !== me?.id).length +
    (partner ? rewards.filter((r) => !r.archived && r.price === null && (r.for_user ? r.for_user !== me?.id : r.created_by !== me?.id)).length : 0)

  const tabs = [
    { to: '/', label: 'Today', icon: '🏠' },
    { to: '/goals', label: 'Goals', icon: '🎯' },
    { to: '/duck', label: 'Duck', icon: null },
    { to: '/rewards', label: 'Rewards', icon: '🎁', badge: rewardsBadge },
    { to: '/us', label: 'Us', icon: '💞', badge: unread },
  ]
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t-2 border-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-lg justify-around px-2 pt-2">
        {tabs.map((t) => (
          <NavLink
            key={t.to}
            to={t.to}
            end
            className={({ isActive }) =>
              cx('relative flex w-16 flex-col items-center rounded-2xl py-1 transition', isActive ? 'bg-coral/12 text-coral-dark' : 'text-muted grayscale-[60%]')
            }
          >
            <span className="flex h-8 items-center text-[26px] leading-none">{t.icon ?? <Duck size={30} still />}</span>
            <span className="text-[11px] font-extrabold tracking-wide uppercase">{t.label}</span>
            {!!t.badge && (
              <span className="absolute -top-0.5 right-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose px-1 text-[11px] font-black text-white">
                {t.badge}
              </span>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

function NotConfigured() {
  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col items-center justify-center px-6 text-center">
      <Duck mood="sad" size={160} />
      <h1 className="mt-4 text-2xl font-black">Almost there!</h1>
      <p className="mt-2 font-semibold text-muted">
        Copy <code>.env.example</code> to <code>.env</code> and fill in your Supabase URL and anon key, then restart <code>npm run dev</code>.
      </p>
    </div>
  )
}
