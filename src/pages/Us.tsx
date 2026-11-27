import { useEffect, useState } from 'react'
import { supabase, errorText } from '../lib/supabase'
import { useCouple } from '../lib/store'
import { addDays, daysInMonth, formatDay, isoDay, monthStart, timeAgo, today, weekStart } from '../lib/dates'
import { activityStreak, dayScore, habitsOf, pct, rate, streak, streakLabel, sumRates } from '../lib/habits'
import { dueToday } from '../duck/mood'
import { doneBy } from '../lib/habits'
import { CATALOG } from '../lib/catalog'
import type { Profile } from '../lib/types'
import { Avatar, Button, Card, Coin, Field, SectionTitle, Segmented, Sheet, cx, inputCls } from '../components/ui'
import { CheerSheet } from '../components/habits'

const COLORS = ['#EC8366', '#F26A6C', '#2A9D8F', '#7B6FD6', '#E0A800', '#3D8BD9', '#D9487E', '#5FAE6A']

export function UsPage() {
  const { me, partner, couple, messages, idx, habits, completions, ledger } = useCouple()
  const [cheer, setCheer] = useState(false)
  const [settings, setSettings] = useState(false)
  const [calUser, setCalUser] = useState<'me' | 'partner'>('me')
  const [month, setMonth] = useState(monthStart(today()))
  const [showAllCoins, setShowAllCoins] = useState(false)

  // mark incoming messages read
  useEffect(() => {
    const unread = messages.filter((m) => m.receiver_id === me.id && !m.read_at).map((m) => m.id)
    if (unread.length) supabase.from('messages').update({ read_at: new Date().toISOString() }).in('id', unread).then(() => {})
  }, [messages, me.id])

  const people = [me, ...(partner ? [partner] : [])]
  const t = today()
  const stats = (p: Profile) => {
    const hs = habitsOf(habits, p.id)
    const week = pct(sumRates(hs.map((h) => rate(idx, h, [p.id], weekStart(t), t))))
    const monthPct = pct(sumRates(hs.map((h) => rate(idx, h, [p.id], monthStart(t), t))))
    const due = dueToday(idx, habits, p.id)
    const doneToday = due.filter((h) => doneBy(idx, h, p.id, t)).length
    const best = hs
      .map((h) => ({ h, s: streak(idx, h, h.owner_id ? [p.id] : people.map((x) => x.id)) }))
      .sort((a, b) => b.s.count - a.s.count)[0]
    return { week, month: monthPct, active: activityStreak(completions, [p.id]), doneToday, due: due.length, best }
  }
  const coupleStreak = partner ? activityStreak(completions, [me.id, partner.id]) : 0
  const calProfile = calUser === 'me' || !partner ? me : partner
  const myLedger = ledger.filter((e) => e.user_id === me.id)

  return (
    <div className="px-4">
      <header className="flex items-center justify-between pt-2">
        <h1 className="text-[32px] font-black">Us</h1>
        <button onClick={() => setSettings(true)} className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-xl">
          ⚙️
        </button>
      </header>

      <Card className="mt-3 flex flex-col items-center py-5 text-center">
        <div className="flex items-center gap-3">
          <Avatar profile={me} size={56} />
          <span className="text-3xl">💞</span>
          {partner ? (
            <Avatar profile={partner} size={56} />
          ) : (
            <span className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-dashed border-muted/40 text-2xl text-muted">?</span>
          )}
        </div>
        <p className="mt-2 text-xl font-black">
          {me.display_name} {partner ? `& ${partner.display_name}` : ''}
        </p>
        <p className="font-bold text-muted">parents of {couple.duck_name} 🐤</p>
        {partner ? (
          <div className="mt-3 rounded-2xl bg-streak px-4 py-2 font-black text-streak-ink">🔥 {coupleStreak} day couple streak</div>
        ) : (
          <div className="mt-4 w-full rounded-2xl bg-ivory p-4">
            <p className="font-bold text-muted">Invite code</p>
            <p className="text-3xl font-black tracking-[0.3em] text-coral-dark">{couple.invite_code}</p>
            <Button
              size="sm"
              className="mt-2"
              onClick={() =>
                navigator.share
                  ? navigator.share({ text: `Join me on PatoApp 🐤 Code: ${couple.invite_code}`, url: location.origin })
                  : navigator.clipboard.writeText(couple.invite_code)
              }
            >
              Share
            </Button>
          </div>
        )}
      </Card>

      {/* messages */}
      {partner && (
        <>
          <SectionTitle
            right={
              <button className="font-extrabold text-teal" onClick={() => setCheer(true)}>
                + Send love
              </button>
            }
          >
            Messages
          </SectionTitle>
          <Card className="max-h-80 space-y-2 overflow-y-auto">
            {messages.filter((m) => m.kind !== 'reaction').length === 0 && <p className="py-4 text-center font-bold text-muted">No messages yet — be the first 💌</p>}
            {messages
              .filter((m) => m.kind !== 'reaction')
              .slice(0, 40)
              .map((m) => {
                const mine = m.sender_id === me.id
                const h = habits.find((x) => x.id === m.habit_id)
                return (
                  <div key={m.id} className={cx('flex', mine ? 'justify-end' : 'justify-start')}>
                    <div className={cx('max-w-[80%] rounded-2xl px-3 py-2', mine ? 'rounded-br-md bg-coral text-white' : 'rounded-bl-md bg-teal/12 text-ink')}>
                      {h && <p className={cx('text-xs font-extrabold', mine ? 'text-white/80' : 'text-teal')}>{h.icon} {h.title}</p>}
                      <p className="font-bold">{m.body}</p>
                      <p className={cx('text-right text-[11px] font-bold', mine ? 'text-white/70' : 'text-muted')}>{timeAgo(m.created_at)}</p>
                    </div>
                  </div>
                )
              })}
          </Card>
        </>
      )}

      {/* stats */}
      <SectionTitle>Progress</SectionTitle>
      <div className={cx('grid gap-3', partner ? 'grid-cols-2' : 'grid-cols-1')}>
        {people.map((p) => {
          const s = stats(p)
          return (
            <Card key={p.id}>
              <div className="mb-3 flex items-center gap-2">
                <Avatar profile={p} size={26} />
                <span className="font-black">{p.id === me.id ? 'You' : p.display_name}</span>
              </div>
              <Ring value={s.due ? (100 * s.doneToday) / s.due : 0} color={p.color} label={`${s.doneToday}/${s.due}`} sub="today" />
              <div className="mt-3 space-y-1 text-sm font-bold">
                <Row k="This week" v={`${s.week}%`} />
                <Row k="This month" v={`${s.month}%`} />
                <Row k="Active streak" v={`🔥 ${s.active}d`} />
                {s.best && s.best.s.count > 0 && <Row k={`Best: ${s.best.h.icon}`} v={streakLabel(s.best.s)} />}
              </div>
            </Card>
          )
        })}
      </div>

      {/* calendar */}
      <SectionTitle
        right={
          partner && (
            <div className="w-40">
              <Segmented
                value={calUser}
                onChange={setCalUser}
                options={[
                  { value: 'me', label: 'Me' },
                  { value: 'partner', label: partner.display_name },
                ]}
              />
            </div>
          )
        }
      >
        Calendar
      </SectionTitle>
      <Card>
        <div className="mb-3 flex items-center justify-between">
          <button className="h-9 w-9 rounded-full bg-ivory font-black" onClick={() => setMonth(monthStart(addDays(month, -1)))}>
            ‹
          </button>
          <p className="font-black">{formatDay(month, { month: 'long', year: 'numeric' })}</p>
          <button
            className="h-9 w-9 rounded-full bg-ivory font-black disabled:opacity-30"
            disabled={month >= monthStart(t)}
            onClick={() => setMonth(addDays(month, daysInMonth(month)))}
          >
            ›
          </button>
        </div>
        <div className="grid grid-cols-7 gap-1.5 text-center">
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((l, i) => (
            <span key={i} className="text-xs font-extrabold text-muted">
              {l}
            </span>
          ))}
          {Array.from({ length: (new Date(month + 'T12:00:00Z').getUTCDay() + 6) % 7 }, (_, i) => (
            <span key={'e' + i} />
          ))}
          {Array.from({ length: daysInMonth(month) }, (_, i) => {
            const d = addDays(month, i)
            const score = d > t ? null : dayScore(idx, habits, calProfile.id, d)
            return (
              <div
                key={d}
                className={cx('flex aspect-square items-center justify-center rounded-xl text-sm font-extrabold', d === t && 'ring-2 ring-ink/70')}
                style={{
                  background: score === null ? '#F7F2EE' : score === 0 ? '#F6E2DA' : calProfile.color + Math.round(40 + score * 215).toString(16).padStart(2, '0'),
                  color: score !== null && score > 0.5 ? '#fff' : '#8C7B76',
                }}
              >
                {i + 1}
              </div>
            )
          })}
        </div>
      </Card>

      {/* coins */}
      <SectionTitle>Your coins</SectionTitle>
      <Card className="divide-y divide-line py-1">
        {myLedger.length === 0 && <p className="py-3 text-center font-bold text-muted">Complete habits to earn coins 🪙</p>}
        {myLedger.slice(0, showAllCoins ? 100 : 8).map((e) => (
          <div key={e.id} className="flex items-center justify-between py-2.5">
            <div className="min-w-0">
              <p className="truncate font-extrabold">{e.reason === 'shop' ? `${CATALOG[e.label]?.emoji ?? ''} ${CATALOG[e.label]?.name ?? e.label}` : e.label}</p>
              <p className="text-xs font-bold text-muted">
                {{ habit: 'Habit', goal: 'Goal bonus', shop: 'Duck shop', reward: 'Reward', reward_refund: 'Refund', message: 'Message' }[e.reason]} ·{' '}
                {formatDay(e.day ?? isoDay(new Date(e.created_at)))}
              </p>
            </div>
            <span className={cx('flex shrink-0 items-center gap-1 font-black', (e.amount ?? 0) < 0 ? 'text-rose' : 'text-[#2E9E5B]')}>
              {e.amount === null ? (
                <span className="text-sm text-muted">⏳ pending</span>
              ) : (
                <>
                  {e.amount > 0 ? '+' : ''}
                  {e.amount} <Coin size={14} />
                </>
              )}
            </span>
          </div>
        ))}
        {myLedger.length > 8 && (
          <button className="w-full py-2.5 font-extrabold text-coral-dark" onClick={() => setShowAllCoins(!showAllCoins)}>
            {showAllCoins ? 'Show less' : 'Show all'}
          </button>
        )}
      </Card>

      <CheerSheet open={cheer} onClose={() => setCheer(false)} />
      <SettingsSheet open={settings} onClose={() => setSettings(false)} />
    </div>
  )
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted">{k}</span>
      <span>{v}</span>
    </div>
  )
}

function Ring({ value, color, label, sub }: { value: number; color: string; label: string; sub: string }) {
  const r = 34
  const c = 2 * Math.PI * r
  return (
    <div className="relative mx-auto h-24 w-24">
      <svg viewBox="0 0 80 80" className="h-full w-full -rotate-90">
        <circle cx="40" cy="40" r={r} fill="none" stroke={color + '22'} strokeWidth="9" />
        <circle cx="40" cy="40" r={r} fill="none" stroke={color} strokeWidth="9" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} className="transition-all duration-700" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-black">{label}</span>
        <span className="text-[11px] font-extrabold text-muted uppercase">{sub}</span>
      </div>
    </div>
  )
}

function SettingsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { me, refresh, toast } = useCouple()
  const [name, setName] = useState(me.display_name)
  const [color, setColor] = useState(me.color)
  async function save() {
    const { error } = await supabase.from('profiles').update({ display_name: name.trim() || me.display_name, color }).eq('id', me.id)
    if (error) return toast(errorText(error), 'error')
    await refresh('profiles')
    onClose()
  }
  return (
    <Sheet open={open} onClose={onClose} title="Settings">
      <Field label="Your name">
        <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} maxLength={24} />
      </Field>
      <Field label="Your color">
        <div className="flex flex-wrap gap-2">
          {COLORS.map((c) => (
            <button key={c} onClick={() => setColor(c)} className={cx('h-11 w-11 rounded-full', color === c && 'ring-4 ring-ink/30 ring-offset-2')} style={{ background: c }} />
          ))}
        </div>
      </Field>
      <Button block onClick={save}>
        Save
      </Button>
      <Button variant="secondary" block className="mt-3" onClick={() => supabase.auth.signOut()}>
        Sign out
      </Button>
      <p className="mt-4 text-center text-xs font-semibold text-muted">
        Tip: on iPhone, open in Safari → Share → “Add to Home Screen” to install PatoApp.
      </p>
    </Sheet>
  )
}
