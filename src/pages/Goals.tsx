import { useState } from 'react'
import { errorText, supabase } from '../lib/supabase'
import { useCouple } from '../lib/store'
import { diffDays, formatDay, today } from '../lib/dates'
import { goalProgress, participants, scheduleLabel, streak, streakLabel } from '../lib/habits'
import { GOAL_ICONS } from '../lib/catalog'
import type { Goal, Habit } from '../lib/types'
import { Avatar, Button, Card, Chip, Choice, Empty, Field, IconBox, IconPicker, Progress, SectionTitle, Sheet, inputCls } from '../components/ui'
import { HabitDetail, HabitForm } from '../components/habits'

export function GoalsPage() {
  const { goals, me, partner, idx, habits } = useCouple()
  const [form, setForm] = useState<{ open: boolean; goal?: Goal | null }>({ open: false })
  const [openId, setOpenId] = useState<string | null>(null)

  const active = goals.filter((g) => !g.archived && !g.completed_at)
  const achieved = goals.filter((g) => !g.archived && g.completed_at)
  const groups = [
    { title: 'Together', list: active.filter((g) => g.owner_id === null) },
    { title: 'Mine', list: active.filter((g) => g.owner_id === me.id) },
    ...(partner ? [{ title: `${partner.display_name}'s`, list: active.filter((g) => g.owner_id === partner.id) }] : []),
  ]
  const loose = habits.filter((h) => !h.archived && !h.goal_id).length

  return (
    <div className="px-4">
      <header className="flex items-center justify-between pt-2">
        <h1 className="text-[32px] font-black">Goals</h1>
        <Button size="sm" onClick={() => setForm({ open: true })}>
          + New
        </Button>
      </header>

      {active.length === 0 && achieved.length === 0 ? (
        <div className="mt-4">
          <Empty
            title="Dream big, together"
            text="A goal groups habits — e.g. “Healthier life” with water, gym and sleep."
            action={<Button onClick={() => setForm({ open: true })}>Create a goal</Button>}
          />
        </div>
      ) : (
        groups.map(
          (g) =>
            g.list.length > 0 && (
              <div key={g.title}>
                <SectionTitle>{g.title}</SectionTitle>
                <div className="space-y-3">
                  {g.list.map((goal) => (
                    <GoalCard key={goal.id} goal={goal} progress={goalProgress(idx, goal, habits, me.id, partner?.id ?? null)} onOpen={() => setOpenId(goal.id)} />
                  ))}
                </div>
              </div>
            ),
        )
      )}

      {achieved.length > 0 && (
        <>
          <SectionTitle>Achieved 🏆</SectionTitle>
          <div className="space-y-3">
            {achieved.map((goal) => (
              <GoalCard key={goal.id} goal={goal} progress={100} onOpen={() => setOpenId(goal.id)} />
            ))}
          </div>
        </>
      )}
      {loose > 0 && <p className="mt-6 text-center text-sm font-bold text-muted">+ {loose} habit{loose > 1 ? 's' : ''} without a goal</p>}

      <GoalForm open={form.open} goal={form.goal} onClose={() => setForm({ open: false })} />
      <GoalDetail
        goal={goals.find((g) => g.id === openId) ?? null}
        onClose={() => setOpenId(null)}
        onEdit={(g) => {
          setOpenId(null)
          setForm({ open: true, goal: g })
        }}
      />
    </div>
  )
}

function GoalCard({ goal, progress, onOpen }: { goal: Goal; progress: number; onOpen: () => void }) {
  const { habits, profiles } = useCouple()
  const n = habits.filter((h) => h.goal_id === goal.id && !h.archived).length
  const owner = profiles.find((p) => p.id === goal.owner_id)
  const daysLeft = goal.target_date ? diffDays(goal.target_date, today()) : null
  return (
    <Card onClick={onOpen} className="flex items-center gap-3">
      <IconBox icon={goal.icon} muted={!!goal.completed_at} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[19px] font-black">{goal.title}</p>
        <div className="mt-1 mb-2 flex flex-wrap gap-1.5">
          {owner ? (
            <Chip>
              <Avatar profile={owner} size={18} /> {owner.display_name}
            </Chip>
          ) : (
            <Chip tone="violet">💞 Together</Chip>
          )}
          <Chip>
            {n} habit{n === 1 ? '' : 's'}
          </Chip>
          {daysLeft !== null && !goal.completed_at && (
            <Chip tone={daysLeft < 0 ? 'coral' : 'grey'}>⏳ {daysLeft < 0 ? 'overdue' : daysLeft === 0 ? 'today' : `${daysLeft}d left`}</Chip>
          )}
          {goal.completed_at && <Chip tone="streak">🏆 Done</Chip>}
        </div>
        <div className="flex items-center gap-2">
          <Progress value={progress} color={goal.owner_id ? owner?.color : '#7B6FD6'} track="#F1E9F7" />
          <span className="w-10 text-right text-sm font-extrabold">{progress}%</span>
        </div>
      </div>
    </Card>
  )
}

function GoalDetail({ goal, onClose, onEdit }: { goal: Goal | null; onClose: () => void; onEdit: (g: Goal) => void }) {
  const { habits, idx, me, partner, rpc, celebrate, refresh, toast, profiles } = useCouple()
  const [habitForm, setHabitForm] = useState<{ open: boolean; habit?: Habit | null }>({ open: false })
  const [habitOpen, setHabitOpen] = useState<string | null>(null)
  if (!goal) return null
  const hs = habits.filter((h) => h.goal_id === goal.id && !h.archived)
  const progress = goalProgress(idx, goal, habits, me.id, partner?.id ?? null)
  const canComplete = goal.owner_id === null || goal.owner_id === me.id
  const owner = profiles.find((p) => p.id === goal.owner_id)

  async function complete() {
    if (!goal) return
    const ok = await rpc('complete_goal', { p_goal: goal.id }, ['goals', 'ledger'])
    if (ok) {
      onClose()
      celebrate({ title: `${goal.icon} Goal achieved!`, subtitle: `“${goal.title}” — +100 coins${goal.owner_id ? '' : ' each'}! I'm so proud 🥹` })
    }
  }
  async function archive() {
    if (!goal || !confirm(`Delete goal “${goal.title}”? Its habits are kept.`)) return
    const { error } = await supabase.from('goals').update({ archived: true }).eq('id', goal.id)
    if (error) return toast(errorText(error), 'error')
    await supabase.from('habits').update({ goal_id: null }).eq('goal_id', goal.id)
    await refresh('goals', 'habits')
    onClose()
  }

  return (
    <>
      <Sheet open={!!goal && !habitForm.open && !habitOpen} onClose={onClose}>
        <div className="flex items-center gap-4">
          <IconBox icon={goal.icon} size={68} />
          <div>
            <h2 className="text-2xl leading-tight font-black">{goal.title}</h2>
            <p className="font-bold text-muted">
              {owner ? owner.display_name : 'Together'}
              {goal.target_date && ` · by ${formatDay(goal.target_date, { day: 'numeric', month: 'short', year: 'numeric' })}`}
            </p>
          </div>
        </div>
        {goal.description && <p className="mt-3 font-semibold text-ink/80">{goal.description}</p>}
        <Card className="mt-4">
          <div className="mb-2 flex justify-between font-extrabold">
            <span>Progress</span>
            <span>{progress}%</span>
          </div>
          <Progress value={progress} color="#7B6FD6" track="#F1E9F7" height={14} />
          <p className="mt-2 text-sm font-semibold text-muted">Based on how consistently the habits below were done since the goal started.</p>
        </Card>

        <div className="mt-5 mb-2 flex items-center justify-between">
          <h3 className="text-[13px] font-extrabold tracking-[0.12em] text-muted uppercase">Habits</h3>
          {!goal.completed_at && (
            <button className="font-extrabold text-coral-dark" onClick={() => setHabitForm({ open: true })}>
              + Add habit
            </button>
          )}
        </div>
        <div className="space-y-2">
          {hs.length === 0 && <p className="font-semibold text-muted">No habits yet. Add the small steps that lead here.</p>}
          {hs.map((h) => {
            const st = streak(idx, h, participants(h, me.id, partner?.id ?? null))
            return (
              <Card key={h.id} onClick={() => setHabitOpen(h.id)} className="flex items-center gap-3 py-3">
                <IconBox icon={h.icon} size={44} />
                <div className="flex-1">
                  <p className="font-black">{h.title}</p>
                  <p className="text-sm font-bold text-muted">{scheduleLabel(h)}</p>
                </div>
                {st.count > 0 && <Chip tone="streak">🔥 {streakLabel(st)}</Chip>}
              </Card>
            )
          })}
        </div>

        <div className="mt-6 space-y-3">
          {!goal.completed_at && canComplete && (
            <Button variant="duck" size="lg" block onClick={complete}>
              🏆 I did it!
            </Button>
          )}
          {goal.completed_at && canComplete && (
            <Button variant="secondary" block onClick={() => rpc('reopen_goal', { p_goal: goal.id }, ['goals', 'ledger'])}>
              Reopen goal
            </Button>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Button variant="secondary" onClick={() => onEdit(goal)}>
              Edit
            </Button>
            <Button variant="secondary" className="text-rose!" onClick={archive}>
              Delete
            </Button>
          </div>
        </div>
      </Sheet>
      <HabitForm open={habitForm.open} habit={habitForm.habit} goalId={goal.id} onClose={() => setHabitForm({ open: false })} />
      <HabitDetail
        habit={habits.find((h) => h.id === habitOpen) ?? null}
        open={!!habitOpen}
        onClose={() => setHabitOpen(null)}
        onEdit={(h) => {
          setHabitOpen(null)
          setHabitForm({ open: true, habit: h })
        }}
      />
    </>
  )
}

function GoalForm({ open, onClose, goal }: { open: boolean; onClose: () => void; goal?: Goal | null }) {
  const { me, partner, couple, refresh, toast } = useCouple()
  const [title, setTitle] = useState('')
  const [icon, setIcon] = useState('🎯')
  const [description, setDescription] = useState('')
  const [owner, setOwner] = useState<'me' | 'joint'>('me')
  const [target, setTarget] = useState('')
  const [busy, setBusy] = useState(false)
  const [lastKey, setLastKey] = useState('')
  const k = `${open}-${goal?.id}`
  if (k !== lastKey) {
    setLastKey(k)
    if (open) {
      setTitle(goal?.title ?? '')
      setIcon(goal?.icon ?? '🎯')
      setDescription(goal?.description ?? '')
      setOwner(goal ? (goal.owner_id ? 'me' : 'joint') : 'me')
      setTarget(goal?.target_date ?? '')
    }
  }

  async function save() {
    setBusy(true)
    const row = {
      title: title.trim(), icon, description: description.trim(), target_date: target || null,
      ...(goal ? {} : { owner_id: owner === 'joint' ? null : me.id }),
    }
    const res = goal
      ? await supabase.from('goals').update(row).eq('id', goal.id)
      : await supabase.from('goals').insert({ ...row, couple_id: couple.id, created_by: me.id })
    setBusy(false)
    if (res.error) return toast(errorText(res.error), 'error')
    await refresh('goals')
    onClose()
  }

  return (
    <Sheet open={open} onClose={onClose} title={goal ? 'Edit goal' : 'New goal'}>
      <Field label="Goal">
        <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Live a healthier life" maxLength={50} />
      </Field>
      <Field label="Icon">
        <IconPicker icons={GOAL_ICONS} value={icon} onChange={setIcon} />
      </Field>
      <Field label="Description (optional)">
        <input className={inputCls} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={160} />
      </Field>
      {!goal && (
        <Field label="Who">
          <Choice
            value={owner}
            onChange={setOwner}
            options={[
              { value: 'me', label: '🙋 Just me' },
              { value: 'joint', label: `💞 Together${partner ? ` with ${partner.display_name}` : ''}` },
            ]}
          />
        </Field>
      )}
      <Field label="Target date (optional)">
        <input type="date" className={inputCls} value={target} onChange={(e) => setTarget(e.target.value)} />
      </Field>
      <Button block size="lg" disabled={busy || !title.trim()} onClick={save}>
        {goal ? 'Save' : 'Create goal'}
      </Button>
    </Sheet>
  )
}
