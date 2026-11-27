import { useMemo, useState } from 'react'
import { supabase, errorText } from '../lib/supabase'
import { useCouple } from '../lib/store'
import { addDays, formatDay, isoDay, today, weekStart, WEEKDAYS_LETTER } from '../lib/dates'
import {
  countOf, createdDay, doneBy, isScheduled, participants, scheduleLabel, streak, streakLabel, weekCount,
} from '../lib/habits'
import { HABIT_ICONS, PRESET_MESSAGES, REACTIONS } from '../lib/catalog'
import type { Habit, Profile, Schedule } from '../lib/types'
import {
  Avatar, Button, Card, Chip, Choice, Coin, Field, IconBox, IconPicker, Progress, Segments, Sheet, cx, inputCls,
} from './ui'
import { dueToday } from '../duck/mood'

/* ───────────── helpers ───────────── */

export function useHabitHelpers() {
  const app = useCouple()
  const { me, partner, values, profiles } = app
  const person = (id: string | null | undefined): Profile | undefined => profiles.find((p) => p.id === id)
  const valueFor = (h: Habit, user: string) => values.find((v) => v.habit_id === h.id && v.user_id === user)
  const receivers = (h: Habit) => participants(h, me.id, partner?.id ?? null)
  /** habits whose value *I* still have to set for my partner */
  const valuesToSet = partner
    ? app.habits.filter((h) => !h.archived && receivers(h).includes(partner.id) && !valueFor(h, partner.id))
    : []
  return { ...app, person, valueFor, receivers, valuesToSet }
}

function useToggle() {
  const { rpc, idx, habits, me, celebrate } = useCouple()
  return async (h: Habit, day: string, nextCount: number) => {
    const wasDone = doneBy(idx, h, me.id, day)
    const willBeDone = nextCount >= h.target
    const othersLeft = dueToday(idx, habits, me.id, day).filter((x) => x.id !== h.id && !doneBy(idx, x, me.id, day)).length
    const ok = await rpc('set_completion', { p_habit: h.id, p_day: day, p_count: nextCount }, ['completions', 'ledger'])
    if (ok && !wasDone && willBeDone && othersLeft === 0 && day === today()) {
      celebrate({ title: 'All done for today! 🎉', subtitle: "You're the best. I'm doing my happy dance 💃" })
    }
  }
}

/* ───────────── card ───────────── */

export function HabitCard({ habit: h, viewer, day, onOpen }: { habit: Habit; viewer: Profile; day: string; onOpen: () => void }) {
  const { me, partner, idx, messages, person, valueFor, rpc } = useHabitHelpers()
  const toggle = useToggle()
  const users = participants(h, me.id, partner?.id ?? null)
  const joint = h.owner_id === null
  const mine = viewer.id === me.id
  const viewerDone = doneBy(idx, h, viewer.id, day)
  const allDone = users.every((u) => doneBy(idx, h, u, day))
  const st = streak(idx, h, joint ? users : [viewer.id])
  const val = valueFor(h, viewer.id)
  const count = countOf(idx, h, viewer.id, day)
  const [pop, setPop] = useState(false)

  const lastMsg = useMemo(
    () =>
      messages.find(
        (m) => m.habit_id === h.id && m.receiver_id === viewer.id && m.kind !== 'reaction' && isoDay(new Date(m.created_at)) === day,
      ),
    [messages, h.id, viewer.id, day],
  )
  const reactions = messages.filter((m) => m.habit_id === h.id && m.kind === 'reaction' && isoDay(new Date(m.created_at)) === day && m.receiver_id === viewer.id)

  const check = (e: React.MouseEvent) => {
    e.stopPropagation()
    setPop(true)
    setTimeout(() => setPop(false), 400)
    if (h.kind === 'count') toggle(h, day, viewerDone ? 0 : count + 1)
    else toggle(h, day, viewerDone ? 0 : 1)
  }

  const finished = joint ? allDone : viewerDone
  return (
    <Card onClick={onOpen} className={cx('flex items-center gap-3', finished && 'bg-white/70')}>
      <IconBox icon={h.icon} muted={finished} />
      <div className="min-w-0 flex-1">
        <p className={cx('truncate text-[19px] leading-tight font-black', finished && 'text-ink/60')}>{h.title}</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {joint ? (
            <Chip>
              <span className="-mr-0.5 flex">
                <Avatar profile={me} size={18} />
                <span className="-ml-1">
                  <Avatar profile={partner} size={18} />
                </span>
              </span>
              Together
            </Chip>
          ) : (
            <Chip>
              <Avatar profile={person(h.owner_id)} size={18} /> Personal
            </Chip>
          )}
          <Chip>🗓 {scheduleLabel(h)}</Chip>
          {h.time_of_day && <Chip>⏰ {h.time_of_day}</Chip>}
          {st.count > 0 && <Chip tone="streak">🔥 {streakLabel(st)}</Chip>}
          {val ? (
            <Chip tone="coin">
              <Coin size={13} /> {val.coins}
            </Chip>
          ) : (
            <Chip tone="coin">⏳ value?</Chip>
          )}
        </div>

        {h.kind === 'count' && (
          <div className="mt-2 flex items-center gap-2">
            <Progress value={(100 * count) / h.target} color={viewer.color} track={viewer.color + '22'} height={8} />
            <span className="shrink-0 text-sm font-extrabold">
              {count}/{h.target} {h.unit}
            </span>
          </div>
        )}

        {joint && h.schedule !== 'weekly' && (
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
            {users.map((u) => {
              const p = person(u)
              return (
                <span key={u} className="flex items-center gap-1.5 text-[15px] font-bold text-ink/80">
                  <Avatar profile={p} size={24} check={doneBy(idx, h, u, day)} />
                  {u === me.id ? 'You' : p?.display_name}
                </span>
              )
            })}
          </div>
        )}

        {h.schedule === 'weekly' && (
          <div className="mt-2 space-y-1.5">
            {(joint ? users : [viewer.id]).map((u) => {
              const p = person(u)
              const n = Math.min(weekCount(idx, h, [u], day, day), h.times_per_week)
              return (
                <div key={u} className="flex items-center gap-2">
                  <Avatar profile={p} size={22} />
                  <Segments done={n} total={h.times_per_week} color={p?.color ?? '#EC8366'} />
                  <span className="text-sm font-extrabold">
                    {n}/{h.times_per_week}
                  </span>
                </div>
              )
            })}
          </div>
        )}

        {lastMsg && (
          <div className="mt-2 inline-flex max-w-full items-center gap-2 rounded-full border-2 border-teal/30 bg-teal/8 py-1 pr-3 pl-1">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-teal text-xs text-white">💌</span>
            <span className="truncate text-sm font-extrabold text-teal">
              {person(lastMsg.sender_id)?.display_name}: “{lastMsg.body}”
            </span>
          </div>
        )}
        {reactions.length > 0 && <div className="mt-1.5 text-lg">{reactions.map((r) => r.body).join(' ')}</div>}

        {!mine && viewerDone && (
          <div className="mt-2 flex gap-1.5" onClick={(e) => e.stopPropagation()}>
            {REACTIONS.map((r) => (
              <button
                key={r}
                className="press rounded-full bg-[#F4EEEA] px-2.5 py-1 text-lg"
                onClick={() => rpc('send_message', { p_kind: 'reaction', p_body: r, p_habit: h.id }, ['messages'])}
              >
                {r}
              </button>
            ))}
          </div>
        )}
      </div>

      {mine && (
        <button
          onClick={check}
          aria-label={viewerDone ? 'Mark as not done' : 'Mark as done'}
          className={cx(
            'flex h-[60px] w-[60px] shrink-0 items-center justify-center rounded-[20px] border-[3px] text-3xl font-black transition',
            viewerDone ? 'border-[#BFE5CC] bg-[#DDF3E4] text-[#2E9E5B]' : 'border-[#CFC7DD] bg-white shadow-[0_4px_0_0_#CFC7DD]',
            pop && 'animate-check',
          )}
        >
          {viewerDone ? '✓' : h.kind === 'count' ? <span className="text-2xl text-[#A79CC0]">+</span> : ''}
        </button>
      )}
    </Card>
  )
}

/* ───────────── detail ───────────── */

export function HabitDetail({ habit: h, open, onClose, onEdit, day = today() }: { habit: Habit | null; open: boolean; onClose: () => void; onEdit: (h: Habit) => void; day?: string }) {
  const helpers = useHabitHelpers()
  const { me, partner, idx, goals, person, valueFor, receivers, rpc, refresh, toast } = helpers
  const toggle = useToggle()
  const [cheer, setCheer] = useState(false)
  const [valInput, setValInput] = useState<Record<string, string>>({})
  if (!h) return null

  const joint = h.owner_id === null
  const users = receivers(h)
  const canAct = users.includes(me.id)
  const goal = goals.find((g) => g.id === h.goal_id)
  const st = streak(idx, h, users)
  const count = countOf(idx, h, me.id, day)

  // 5-week history grid
  const start = addDays(weekStart(today()), -28)
  const weeks = Array.from({ length: 5 }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)))

  async function remove() {
    if (!h || !confirm(`Delete “${h.title}”? Its history and coins are kept.`)) return
    const { error } = await supabase.from('habits').update({ archived: true }).eq('id', h.id)
    if (error) return toast(errorText(error), 'error')
    await refresh('habits')
    onClose()
  }

  return (
    <>
      <Sheet open={open} onClose={onClose}>
        <div className="flex items-center gap-4">
          <IconBox icon={h.icon} size={68} />
          <div className="min-w-0">
            <h2 className="text-2xl leading-tight font-black">{h.title}</h2>
            <p className="font-bold text-muted">
              {joint ? 'Together' : person(h.owner_id)?.display_name} · {scheduleLabel(h)}
              {h.time_of_day ? ` · ${h.time_of_day}` : ''}
            </p>
          </div>
        </div>
        {h.description && <p className="mt-3 font-semibold text-ink/80">{h.description}</p>}
        {goal && (
          <div className="mt-3">
            <Chip tone="violet">
              {goal.icon} {goal.title}
            </Chip>
          </div>
        )}

        {canAct && h.kind === 'count' && (
          <Card className="mt-4 flex items-center justify-between">
            <button className="h-12 w-12 rounded-2xl bg-[#F4EEEA] text-2xl font-black" onClick={() => toggle(h, day, Math.max(0, count - 1))}>
              −
            </button>
            <div className="text-center">
              <p className="text-3xl font-black">
                {count}
                <span className="text-muted">/{h.target}</span>
              </p>
              <p className="text-sm font-bold text-muted">
                {h.unit || 'times'} · {day === today() ? 'today' : 'yesterday'}
              </p>
            </div>
            <button className="h-12 w-12 rounded-2xl bg-coral text-2xl font-black text-white" onClick={() => toggle(h, day, count + 1)}>
              +
            </button>
          </Card>
        )}

        <div className="mt-4 grid grid-cols-2 gap-3">
          <Card className="text-center">
            <p className="text-3xl font-black">🔥 {st.count}</p>
            <p className="text-sm font-bold text-muted">{st.unit === 'wk' ? 'week streak' : 'day streak'}{joint ? ' (together)' : ''}</p>
          </Card>
          <Card className="text-center">
            <p className="text-3xl font-black">{helpers.completions.filter((c) => c.habit_id === h.id && c.done).length}</p>
            <p className="text-sm font-bold text-muted">total check-ins</p>
          </Card>
        </div>

        {/* coins */}
        <h3 className="mt-5 mb-2 text-[13px] font-extrabold tracking-[0.12em] text-muted uppercase">Coins</h3>
        <Card className="space-y-3">
          {users.map((u) => {
            const p = person(u)
            const v = valueFor(h, u)
            const iSet = partner && u === partner.id
            return (
              <div key={u} className="flex items-center gap-3">
                <Avatar profile={p} size={30} />
                <div className="min-w-0 flex-1">
                  <p className="font-extrabold">{u === me.id ? 'You earn' : `${p?.display_name} earns`}</p>
                  <p className="text-sm font-semibold text-muted">
                    {v ? (
                      <>
                        <Coin size={12} /> {v.coins} per check-in
                      </>
                    ) : iSet ? (
                      'You decide this one!'
                    ) : (
                      `Waiting for ${partner?.display_name ?? 'your partner'} to set it`
                    )}
                  </p>
                </div>
                {iSet && (
                  <div className="flex items-center gap-1.5">
                    <input
                      className="w-20 rounded-xl border-2 border-line bg-white px-2 py-1.5 text-center font-extrabold outline-none focus:border-coral"
                      inputMode="numeric"
                      placeholder={v ? String(v.coins) : '10'}
                      value={valInput[u] ?? ''}
                      onChange={(e) => setValInput({ ...valInput, [u]: e.target.value.replace(/\D/g, '') })}
                    />
                    <Button
                      size="sm"
                      variant="duck"
                      disabled={!valInput[u]}
                      onClick={async () => {
                        const ok = await rpc('set_habit_value', { p_habit: h.id, p_receiver: u, p_coins: Number(valInput[u]) }, ['values', 'ledger'])
                        if (ok) {
                          setValInput({ ...valInput, [u]: '' })
                          toast(`Set to ${valInput[u]} coins 🪙`)
                        }
                      }}
                    >
                      Set
                    </Button>
                  </div>
                )}
              </div>
            )
          })}
        </Card>

        {/* history */}
        <h3 className="mt-5 mb-2 text-[13px] font-extrabold tracking-[0.12em] text-muted uppercase">Last 5 weeks</h3>
        <Card>
          <div className="grid grid-cols-7 gap-1.5 text-center">
            {WEEKDAYS_LETTER.slice(1).concat(WEEKDAYS_LETTER[0]).map((l, i) => (
              <span key={i} className="text-xs font-extrabold text-muted">
                {l}
              </span>
            ))}
            {weeks.flat().map((d) => {
              const future = d > today() || d < createdDay(h)
              const sched = isScheduled(h, d)
              const marks = users.map((u) => doneBy(idx, h, u, d))
              const all = marks.every(Boolean)
              const some = marks.some(Boolean)
              return (
                <div
                  key={d}
                  title={formatDay(d)}
                  className={cx(
                    'flex aspect-square items-center justify-center rounded-lg text-[11px] font-extrabold',
                    future ? 'bg-transparent text-ink/20' : all ? 'bg-[#2E9E5B] text-white' : some ? 'bg-[#BFE5CC] text-[#2E9E5B]' : sched && h.schedule !== 'weekly' ? 'bg-[#F6E2DA] text-ink/40' : 'bg-[#F7F2EE] text-ink/30',
                    d === today() && 'ring-2 ring-coral',
                  )}
                >
                  {Number(d.slice(8))}
                </div>
              )
            })}
          </div>
        </Card>

        <div className="mt-5 space-y-3">
          {partner && (joint || h.owner_id === partner.id) && (
            <Button variant="teal" block onClick={() => setCheer(true)}>
              💌 Send {partner.display_name} some love
            </Button>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Button variant="secondary" onClick={() => onEdit(h)}>
              Edit
            </Button>
            <Button variant="secondary" className="text-rose!" onClick={remove}>
              Delete
            </Button>
          </div>
        </div>
      </Sheet>
      <CheerSheet open={cheer} onClose={() => setCheer(false)} habit={h} />
    </>
  )
}

/* ───────────── cheer ───────────── */

export function CheerSheet({ open, onClose, habit }: { open: boolean; onClose: () => void; habit?: Habit | null }) {
  const { partner, rpc, balance, me, toast } = useCouple()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  if (!partner) return null
  async function send(kind: 'preset' | 'custom', body: string) {
    setBusy(true)
    const ok = await rpc('send_message', { p_kind: kind, p_body: body, p_habit: habit?.id ?? null }, ['messages', 'ledger'])
    setBusy(false)
    if (ok) {
      toast(`Sent to ${partner!.display_name} 💌`)
      setText('')
      onClose()
    }
  }
  return (
    <Sheet open={open} onClose={onClose} title={`Cheer ${partner.display_name}`}>
      {habit && (
        <p className="-mt-2 mb-4 font-bold text-muted">
          about {habit.icon} {habit.title}
        </p>
      )}
      <p className="mb-2 text-[13px] font-extrabold tracking-[0.12em] text-muted uppercase">Quick (free)</p>
      <div className="flex flex-wrap gap-2">
        {PRESET_MESSAGES.map((m) => (
          <button key={m} disabled={busy} className="press rounded-2xl border-2 border-teal/30 bg-white px-3 py-2 font-extrabold text-teal" onClick={() => send('preset', m)}>
            {m}
          </button>
        ))}
      </div>
      <p className="mt-6 mb-2 flex items-center gap-1 text-[13px] font-extrabold tracking-[0.12em] text-muted uppercase">
        Your own words · <Coin size={13} /> 5
      </p>
      <textarea className={`${inputCls} min-h-24`} maxLength={280} placeholder="Write something sweet…" value={text} onChange={(e) => setText(e.target.value)} />
      <div className="mt-1 mb-3 text-right text-sm font-bold text-muted">You have {balance(me.id)} coins</div>
      <Button variant="teal" block disabled={busy || !text.trim()} onClick={() => send('custom', text)}>
        Send for 5 coins
      </Button>
    </Sheet>
  )
}

/* ───────────── form ───────────── */

type Draft = {
  title: string
  icon: string
  description: string
  owner: 'me' | 'joint'
  goal_id: string | null
  kind: 'check' | 'count'
  target: number
  unit: string
  schedule: Schedule
  days: number[]
  times_per_week: number
  time_of_day: string
}

export function HabitForm({ open, onClose, habit, goalId }: { open: boolean; onClose: () => void; habit?: Habit | null; goalId?: string | null }) {
  const { me, partner, couple, goals, refresh, toast } = useCouple()
  const initial = (): Draft =>
    habit
      ? {
          title: habit.title, icon: habit.icon, description: habit.description, owner: habit.owner_id ? 'me' : 'joint',
          goal_id: habit.goal_id, kind: habit.kind, target: habit.target, unit: habit.unit, schedule: habit.schedule,
          days: habit.days, times_per_week: habit.times_per_week, time_of_day: habit.time_of_day ?? '',
        }
      : {
          title: '', icon: '✨', description: '', owner: goalOwner(goalId) ?? 'me', goal_id: goalId ?? null, kind: 'check', target: 1,
          unit: '', schedule: 'daily', days: [1, 3, 5], times_per_week: 3, time_of_day: '',
        }
  function goalOwner(id?: string | null): 'me' | 'joint' | null {
    const g = goals.find((x) => x.id === id)
    return g ? (g.owner_id ? 'me' : 'joint') : null
  }
  const [d, setD] = useState<Draft>(initial)
  const [busy, setBusy] = useState(false)
  const [lastKey, setLastKey] = useState<string>('')
  const k = `${open}-${habit?.id}-${goalId}`
  if (k !== lastKey) {
    setLastKey(k)
    if (open) setD(initial())
  }
  const set = <K extends keyof Draft>(key: K, v: Draft[K]) => setD((x) => ({ ...x, [key]: v }))
  const editingOthers = habit && habit.owner_id && habit.owner_id !== me.id

  const availableGoals = goals.filter(
    (g) => !g.archived && !g.completed_at && (d.owner === 'joint' ? g.owner_id === null : g.owner_id === (editingOthers ? habit!.owner_id : me.id)),
  )

  async function save() {
    if (!d.title.trim()) return
    if (d.schedule === 'days' && d.days.length === 0) return toast('Pick at least one day', 'error')
    setBusy(true)
    const row = {
      title: d.title.trim(), icon: d.icon, description: d.description.trim(),
      owner_id: d.owner === 'joint' ? null : editingOthers ? habit!.owner_id : me.id,
      goal_id: d.goal_id, kind: d.kind, target: d.kind === 'count' ? Math.max(1, d.target) : 1, unit: d.kind === 'count' ? d.unit.trim() : '',
      schedule: d.schedule, days: d.days, times_per_week: d.times_per_week, time_of_day: d.time_of_day || null,
    }
    const res = habit
      ? await supabase.from('habits').update(row).eq('id', habit.id)
      : await supabase.from('habits').insert({ ...row, couple_id: couple.id, created_by: me.id })
    setBusy(false)
    if (res.error) return toast(errorText(res.error), 'error')
    await refresh('habits')
    if (!habit && partner) toast(`${partner.display_name} will decide how many coins it's worth 🪙`)
    onClose()
  }

  return (
    <Sheet open={open} onClose={onClose} title={habit ? 'Edit habit' : 'New habit'}>
      <Field label="Name">
        <input className={inputCls} value={d.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Drink water" maxLength={40} />
      </Field>
      <Field label="Icon">
        <IconPicker icons={HABIT_ICONS.includes(d.icon) ? HABIT_ICONS : [d.icon, ...HABIT_ICONS]} value={d.icon} onChange={(v) => set('icon', v)} />
      </Field>
      <Field label="Description (optional)">
        <input className={inputCls} value={d.description} onChange={(e) => set('description', e.target.value)} placeholder="Why does it matter?" maxLength={140} />
      </Field>
      {!editingOthers && (
        <Field label="Who">
          <Choice
            value={d.owner}
            onChange={(v) => {
              set('owner', v)
              set('goal_id', null)
            }}
            options={[
              { value: 'me', label: '🙋 Just me' },
              { value: 'joint', label: `💞 Together${partner ? ` with ${partner.display_name}` : ''}` },
            ]}
          />
        </Field>
      )}
      <Field label="Goal (optional)">
        <select className={inputCls} value={d.goal_id ?? ''} onChange={(e) => set('goal_id', e.target.value || null)}>
          <option value="">No goal</option>
          {availableGoals.map((g) => (
            <option key={g.id} value={g.id}>
              {g.icon} {g.title}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Type">
        <Choice
          value={d.kind}
          onChange={(v) => set('kind', v)}
          options={[
            { value: 'check', label: '✅ Done / not done' },
            { value: 'count', label: '🔢 Count' },
          ]}
        />
      </Field>
      {d.kind === 'count' && (
        <div className="flex gap-3">
          <Field label="Target">
            <input className={inputCls} inputMode="numeric" value={d.target || ''} onChange={(e) => set('target', Number(e.target.value.replace(/\D/g, '')))} placeholder="8" />
          </Field>
          <Field label="Unit">
            <input className={inputCls} value={d.unit} onChange={(e) => set('unit', e.target.value)} placeholder="glasses" maxLength={14} />
          </Field>
        </div>
      )}
      <Field label="How often">
        <Choice
          value={d.schedule}
          onChange={(v) => set('schedule', v)}
          options={[
            { value: 'daily', label: 'Every day' },
            { value: 'days', label: 'Specific days' },
            { value: 'weekly', label: 'X per week' },
          ]}
        />
      </Field>
      {d.schedule === 'days' && (
        <div className="-mt-2 mb-4 flex justify-between">
          {[1, 2, 3, 4, 5, 6, 0].map((wd) => (
            <button
              type="button"
              key={wd}
              onClick={() => set('days', d.days.includes(wd) ? d.days.filter((x) => x !== wd) : [...d.days, wd])}
              className={cx('h-11 w-11 rounded-full font-black', d.days.includes(wd) ? 'bg-coral text-white' : 'bg-white text-muted')}
            >
              {WEEKDAYS_LETTER[wd]}
            </button>
          ))}
        </div>
      )}
      {d.schedule === 'weekly' && (
        <div className="-mt-2 mb-4 flex justify-between">
          {[1, 2, 3, 4, 5, 6, 7].map((n) => (
            <button
              type="button"
              key={n}
              onClick={() => set('times_per_week', n)}
              className={cx('h-11 w-11 rounded-full font-black', d.times_per_week === n ? 'bg-coral text-white' : 'bg-white text-muted')}
            >
              {n}×
            </button>
          ))}
        </div>
      )}
      <Field label="Time (optional)">
        <input type="time" className={inputCls} value={d.time_of_day} onChange={(e) => set('time_of_day', e.target.value)} />
      </Field>
      <Button block size="lg" disabled={busy || !d.title.trim()} onClick={save}>
        {habit ? 'Save' : 'Create habit'}
      </Button>
    </Sheet>
  )
}

