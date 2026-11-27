import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { errorText, supabase } from './supabase'
import { addDays, today } from './dates'
import { indexCompletions, type CompletionIndex } from './habits'
import type {
  Completion, Couple, DuckItem, Goal, Habit, HabitValue, LedgerEntry, Message, Profile, Reward, RewardPurchase, ShopItem,
} from './types'

type Data = {
  profiles: Profile[]
  couple: Couple | null
  habits: Habit[]
  goals: Goal[]
  values: HabitValue[]
  completions: Completion[]
  ledger: LedgerEntry[]
  shopItems: ShopItem[]
  duckItems: DuckItem[]
  rewards: Reward[]
  purchases: RewardPurchase[]
  messages: Message[]
}
type Table = keyof Data

const empty: Data = {
  profiles: [], couple: null, habits: [], goals: [], values: [], completions: [], ledger: [],
  shopItems: [], duckItems: [], rewards: [], purchases: [], messages: [],
}

const fetchers: Record<Table, () => PromiseLike<unknown>> = {
  profiles: () => supabase.from('profiles').select('*').then((r) => r.data ?? []),
  couple: () => supabase.from('couples').select('*').maybeSingle().then((r) => r.data),
  habits: () => supabase.from('habits').select('*').order('created_at').then((r) => r.data ?? []),
  goals: () => supabase.from('goals').select('*').order('created_at').then((r) => r.data ?? []),
  values: () => supabase.from('habit_values').select('*').then((r) => r.data ?? []),
  completions: () =>
    supabase.from('completions').select('*').gte('day', addDays(today(), -400)).then((r) => r.data ?? []),
  ledger: () => supabase.from('coin_ledger').select('*').order('created_at', { ascending: false }).then((r) => r.data ?? []),
  shopItems: () => supabase.from('shop_items').select('*').order('price').then((r) => r.data ?? []),
  duckItems: () => supabase.from('duck_items').select('*').then((r) => r.data ?? []),
  rewards: () => supabase.from('rewards').select('*').order('created_at').then((r) => r.data ?? []),
  purchases: () =>
    supabase.from('reward_purchases').select('*').order('created_at', { ascending: false }).then((r) => r.data ?? []),
  messages: () =>
    supabase.from('messages').select('*').order('created_at', { ascending: false }).limit(300).then((r) => r.data ?? []),
}

const dbTable: Record<string, Table> = {
  profiles: 'profiles', couples: 'couple', habits: 'habits', goals: 'goals', habit_values: 'values',
  completions: 'completions', coin_ledger: 'ledger', duck_items: 'duckItems', rewards: 'rewards',
  reward_purchases: 'purchases', messages: 'messages',
}

export type Toast = { id: number; text: string; tone: 'info' | 'error' | 'love' }
export type Celebration = { title: string; subtitle?: string }

type Ctx = Data & {
  session: Session | null | undefined
  loaded: boolean
  me: Profile | null
  partner: Profile | null
  idx: CompletionIndex
  balance: (user: string | undefined | null) => number
  refresh: (...tables: Table[]) => Promise<void>
  rpc: (fn: string, args: Record<string, unknown>, refresh?: Table[]) => Promise<boolean>
  toasts: Toast[]
  toast: (text: string, tone?: Toast['tone']) => void
  celebration: Celebration | null
  celebrate: (c: Celebration | null) => void
}

const AppContext = createContext<Ctx | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [data, setData] = useState<Data>(empty)
  const [loaded, setLoaded] = useState(false)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [celebration, celebrate] = useState<Celebration | null>(null)
  const dataRef = useRef(data)
  dataRef.current = data

  const toast = useCallback((text: string, tone: Toast['tone'] = 'info') => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, text, tone }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), tone === 'error' ? 4500 : 3500)
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  const uid = session?.user.id

  const notifyIncoming = useCallback(
    (table: Table, next: unknown) => {
      if (!uid) return
      const prev = dataRef.current
      const name = (id: string) => prev.profiles.find((p) => p.id === id)?.display_name ?? 'Your partner'
      if (table === 'messages') {
        const known = new Set(prev.messages.map((m) => m.id))
        for (const m of next as Message[]) {
          if (!known.has(m.id) && m.receiver_id === uid) toast(`💌 ${name(m.sender_id)}: ${m.body}`, 'love')
        }
      }
      if (table === 'purchases') {
        const known = new Set(prev.purchases.map((p) => p.id))
        for (const p of next as RewardPurchase[]) {
          if (!known.has(p.id) && p.buyer_id !== uid) toast(`🎁 ${name(p.buyer_id)} wants to redeem a reward — check Rewards!`, 'love')
        }
      }
    },
    [uid, toast],
  )

  const refresh = useCallback(
    async (...tables: Table[]) => {
      const list = tables.length ? tables : (Object.keys(fetchers) as Table[])
      const results = await Promise.all(list.map((t) => fetchers[t]()))
      setData((d) => {
        const n = { ...d }
        list.forEach((t, i) => {
          ;(n as Record<Table, unknown>)[t] = results[i]
        })
        return n
      })
      if (tables.length) list.forEach((t, i) => notifyIncoming(t, results[i]))
    },
    [notifyIncoming],
  )

  // initial load + realtime
  useEffect(() => {
    if (!uid) {
      setData(empty)
      setLoaded(false)
      return
    }
    let cancelled = false
    refresh().then(() => !cancelled && setLoaded(true))

    const pending = new Set<Table>()
    let timer: ReturnType<typeof setTimeout> | undefined
    const channel = supabase
      .channel('patoapp')
      .on('postgres_changes', { event: '*', schema: 'public' }, (payload) => {
        const t = dbTable[payload.table]
        if (!t) return
        pending.add(t)
        clearTimeout(timer)
        timer = setTimeout(() => {
          const ts = [...pending]
          pending.clear()
          refresh(...ts)
        }, 250)
      })
      .subscribe()

    // refetch when coming back to the app (iOS suspends PWAs)
    const onVisible = () => document.visibilityState === 'visible' && refresh()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelled = true
      clearTimeout(timer)
      supabase.removeChannel(channel)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [uid, refresh])

  const rpc = useCallback(
    async (fn: string, args: Record<string, unknown>, tables: Table[] = []) => {
      const { error } = await supabase.rpc(fn, args)
      if (error) {
        toast(errorText(error), 'error')
        return false
      }
      if (tables.length) await refresh(...tables)
      return true
    },
    [refresh, toast],
  )

  const me = data.profiles.find((p) => p.id === uid) ?? null
  const partner = (me?.couple_id && data.profiles.find((p) => p.id !== uid && p.couple_id === me.couple_id)) || null
  const idx = useMemo(() => indexCompletions(data.completions), [data.completions])
  const balance = useCallback(
    (user: string | undefined | null) =>
      user ? data.ledger.reduce((s, e) => (e.user_id === user ? s + (e.amount ?? 0) : s), 0) : 0,
    [data.ledger],
  )

  const value: Ctx = {
    ...data, session, loaded, me, partner, idx, balance, refresh, rpc, toasts, toast, celebration, celebrate,
  }
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): Ctx {
  const c = useContext(AppContext)
  if (!c) throw new Error('useApp outside provider')
  return c
}

/** Non-null me/partner/couple for pages rendered after onboarding. */
export function useCouple() {
  const app = useApp()
  if (!app.me || !app.couple) throw new Error('useCouple without couple')
  return { ...app, me: app.me, couple: app.couple }
}
