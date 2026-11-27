import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { today, yesterday, formatDay } from '../lib/dates'
import { doneAll, doneBy, participants } from '../lib/habits'
import { useWeather } from '../lib/weather'
import { Duck } from '../duck/Duck'
import { dueToday, useDuckMood } from '../duck/mood'
import { useOutfit } from '../duck/outfit'
import { HabitCard, HabitDetail, HabitForm, useHabitHelpers } from '../components/habits'
import { Card, CoinPill, Empty, SectionTitle, Segmented, Button } from '../components/ui'
import type { Habit } from '../lib/types'

export function TodayPage() {
  const { me, partner, idx, habits, balance, valuesToSet, rewards, purchases, couple } = useHabitHelpers()
  const nav = useNavigate()
  const weather = useWeather()
  const { mood, line } = useDuckMood(weather)
  const outfit = useOutfit()
  const [who, setWho] = useState<'me' | 'partner'>('me')
  const [dayKind, setDayKind] = useState<'today' | 'yesterday'>('today')
  const [form, setForm] = useState<{ open: boolean; habit?: Habit | null }>({ open: false })
  const [detail, setDetail] = useState<Habit | null>(null)

  const day = dayKind === 'today' ? today() : yesterday()
  const viewer = who === 'me' || !partner ? me : partner
  const list = dueToday(idx, habits, viewer.id, day)
  const isFinished = (h: Habit) =>
    h.owner_id === null ? doneAll(idx, h, participants(h, me.id, partner?.id ?? null), day) || doneBy(idx, h, viewer.id, day) : doneBy(idx, h, viewer.id, day)
  const todo = list.filter((h) => !isFinished(h))
  const done = list.filter(isFinished)

  const toPrice = partner ? rewards.filter((r) => !r.archived && r.price === null && (r.for_user ? r.for_user !== me.id : r.created_by !== me.id)) : []
  const toApprove = purchases.filter((p) => p.status === 'pending' && p.buyer_id !== me.id)
  const openHabit = detail ? habits.find((h) => h.id === detail.id) ?? null : null

  return (
    <div className="px-4">
      <header className="flex items-center justify-between pt-2">
        <div>
          <p className="text-sm font-extrabold tracking-wider text-muted uppercase">{formatDay(today(), { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1 className="text-[32px] leading-tight font-black">Hi, {me.display_name}!</h1>
        </div>
        <CoinPill amount={balance(me.id)} />
      </header>

      {/* duck */}
      <Card className="mt-4 flex items-center gap-3 overflow-visible py-3" onClick={() => nav('/duck')}>
        <Duck mood={mood} outfit={outfit} size={92} className="shrink-0" />
        <div className="relative flex-1 rounded-2xl bg-ivory px-4 py-3 font-bold">
          <span className="absolute top-1/2 -left-2 h-4 w-4 -translate-y-1/2 rotate-45 bg-ivory" />
          <span className="relative text-[15px] leading-snug">{line}</span>
          <p className="relative mt-1 text-xs font-extrabold text-muted uppercase">— {couple.duck_name}</p>
        </div>
      </Card>

      {/* pending things */}
      {!partner && (
        <Card className="mt-3 border-2 border-dashed border-coral/40 bg-white/60">
          <p className="font-extrabold">💞 Invite your partner</p>
          <p className="text-muted">
            Share the code <b className="tracking-widest text-coral-dark">{couple.invite_code}</b> so they can join {couple.duck_name}.
          </p>
        </Card>
      )}
      {valuesToSet.length > 0 && (
        <Card className="mt-3 bg-[#FFF4CC]" onClick={() => setDetail(valuesToSet[0])}>
          <p className="font-extrabold">🪙 {partner?.display_name} needs you!</p>
          <p className="font-semibold text-[#7A5A00]">
            Decide how many coins {valuesToSet.length === 1 ? `“${valuesToSet[0].title}” is` : `${valuesToSet.length} habits are`} worth. Tap to set.
          </p>
        </Card>
      )}
      {(toPrice.length > 0 || toApprove.length > 0) && (
        <Card className="mt-3 bg-teal/10" onClick={() => nav('/rewards')}>
          <p className="font-extrabold text-teal">🎁 Rewards waiting for you</p>
          <p className="font-semibold text-teal/80">
            {[toApprove.length && `${toApprove.length} to approve`, toPrice.length && `${toPrice.length} to price`].filter(Boolean).join(' · ')}
          </p>
        </Card>
      )}

      <div className="mt-5 flex gap-2">
        {partner && (
          <div className="flex-1">
            <Segmented
              value={who}
              onChange={setWho}
              options={[
                { value: 'me', label: 'Me' },
                { value: 'partner', label: partner.display_name },
              ]}
            />
          </div>
        )}
        <div className={partner ? 'w-[46%]' : 'flex-1'}>
          <Segmented
            value={dayKind}
            onChange={setDayKind}
            options={[
              { value: 'today', label: 'Today' },
              { value: 'yesterday', label: 'Yesterday' },
            ]}
          />
        </div>
      </div>

      {list.length === 0 ? (
        <div className="mt-5">
          {who === 'me' ? (
            <Empty
              title={habits.some((h) => !h.archived) ? 'Nothing due today 🌿' : 'No habits yet'}
              text={habits.some((h) => !h.archived) ? 'Enjoy the rest, you deserve it.' : 'Start with something tiny — like drinking a glass of water.'}
              action={<Button onClick={() => setForm({ open: true })}>Create a habit</Button>}
            />
          ) : (
            <Empty title={`${partner?.display_name} has nothing due`} text="Maybe send a cute message anyway? 💌" />
          )}
        </div>
      ) : (
        <>
          <SectionTitle>To do {todo.length > 0 && `· ${todo.length}`}</SectionTitle>
          <div className="space-y-3">
            {todo.map((h) => (
              <HabitCard key={h.id} habit={h} viewer={viewer} day={day} onOpen={() => setDetail(h)} />
            ))}
            {todo.length === 0 && <p className="px-1 font-bold text-muted">All done! 🎉</p>}
          </div>
          {done.length > 0 && (
            <>
              <SectionTitle>Done</SectionTitle>
              <div className="space-y-3">
                {done.map((h) => (
                  <HabitCard key={h.id} habit={h} viewer={viewer} day={day} onOpen={() => setDetail(h)} />
                ))}
              </div>
            </>
          )}
        </>
      )}

      <button
        onClick={() => setForm({ open: true })}
        className="btn-3d fixed right-5 bottom-[calc(env(safe-area-inset-bottom)+86px)] z-30 flex h-16 w-16 items-center justify-center rounded-full bg-coral text-4xl font-black text-white"
        aria-label="New habit"
      >
        +
      </button>

      <HabitForm open={form.open} habit={form.habit} onClose={() => setForm({ open: false })} />
      <HabitDetail
        habit={openHabit}
        open={!!openHabit}
        day={day}
        onClose={() => setDetail(null)}
        onEdit={(h) => {
          setDetail(null)
          setForm({ open: true, habit: h })
        }}
      />
    </div>
  )
}
