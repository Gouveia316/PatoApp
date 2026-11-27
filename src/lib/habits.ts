import type { Completion, Goal, Habit } from './types'
import { addDays, isoDay, range, today, weekStart, WEEKDAYS_SHORT } from './dates'

export type CompletionIndex = Map<string, Completion>

export const key = (habit: string, user: string, day: string) => `${habit}|${user}|${day}`

export function indexCompletions(list: Completion[]): CompletionIndex {
  const m: CompletionIndex = new Map()
  for (const c of list) m.set(key(c.habit_id, c.user_id, c.day), c)
  return m
}

export const createdDay = (h: { created_at: string }) => isoDay(new Date(h.created_at))

/** Who has to do this habit. */
export function participants(h: Habit, me: string, partner: string | null): string[] {
  if (h.owner_id) return [h.owner_id]
  return partner ? [me, partner] : [me]
}

export function isScheduled(h: Habit, day: string): boolean {
  if (h.schedule === 'days') return h.days.includes(new Date(day + 'T12:00:00Z').getUTCDay())
  return true
}

export function countOf(idx: CompletionIndex, h: Habit, user: string, day: string): number {
  return idx.get(key(h.id, user, day))?.count ?? 0
}
export function doneBy(idx: CompletionIndex, h: Habit, user: string, day: string): boolean {
  return idx.get(key(h.id, user, day))?.done ?? false
}
export function doneAll(idx: CompletionIndex, h: Habit, users: string[], day: string): boolean {
  return users.length > 0 && users.every((u) => doneBy(idx, h, u, day))
}

/** Days in the week of `day` (up to and including `upTo`) where all users completed. */
export function weekCount(idx: CompletionIndex, h: Habit, users: string[], day: string, upTo = today()): number {
  const start = weekStart(day)
  let n = 0
  for (let i = 0; i < 7; i++) {
    const d = addDays(start, i)
    if (d > upTo) break
    if (doneAll(idx, h, users, d)) n++
  }
  return n
}

export type Streak = { count: number; unit: 'days' | 'wk' }

export function streak(idx: CompletionIndex, h: Habit, users: string[]): Streak {
  const t = today()
  const born = createdDay(h)
  if (h.schedule === 'weekly') {
    let w = weekStart(t)
    if (weekCount(idx, h, users, w) < h.times_per_week) w = addDays(w, -7)
    let n = 0
    while (addDays(w, 6) >= born && weekCount(idx, h, users, w) >= h.times_per_week && n < 500) {
      n++
      w = addDays(w, -7)
    }
    return { count: n, unit: 'wk' }
  }
  let d = t
  if (isScheduled(h, t) && !doneAll(idx, h, users, t)) d = addDays(t, -1)
  let n = 0
  for (let i = 0; i < 1000 && d >= born; i++, d = addDays(d, -1)) {
    if (!isScheduled(h, d)) continue
    if (!doneAll(idx, h, users, d)) break
    n++
  }
  return { count: n, unit: 'days' }
}

export type Rate = { done: number; expected: number }
export const pct = (r: Rate) => (r.expected === 0 ? 0 : Math.round((100 * r.done) / r.expected))

/** Completion rate of a habit between two days (inclusive). Today only counts if already done. */
export function rate(idx: CompletionIndex, h: Habit, users: string[], from: string, to: string): Rate {
  const t = today()
  const start = from > createdDay(h) ? from : createdDay(h)
  const end = to < t ? to : t
  const r: Rate = { done: 0, expected: 0 }
  if (start > end) return r
  if (h.schedule !== 'weekly') {
    for (const d of range(start, end)) {
      if (!isScheduled(h, d)) continue
      const ok = doneAll(idx, h, users, d)
      if (d === t && !ok) continue
      r.expected++
      if (ok) r.done++
    }
    return r
  }
  for (let w = weekStart(start); w <= end; w = addDays(w, 7)) {
    const days = range(w, addDays(w, 6)).filter((d) => d >= start && d <= end)
    const did = Math.min(days.filter((d) => doneAll(idx, h, users, d)).length, h.times_per_week)
    const finished = addDays(w, 6) < t
    const exp = finished ? Math.min(h.times_per_week, days.length) : did
    r.expected += exp
    r.done += Math.min(did, exp)
  }
  return r
}

export function sumRates(rates: Rate[]): Rate {
  return rates.reduce((a, b) => ({ done: a.done + b.done, expected: a.expected + b.expected }), { done: 0, expected: 0 })
}

/** Habits a user is involved in. */
export function habitsOf(habits: Habit[], user: string): Habit[] {
  return habits.filter((h) => !h.archived && (h.owner_id === null || h.owner_id === user))
}

/** 0..1 score of a user's day for the calendar, or null when nothing was expected. */
export function dayScore(idx: CompletionIndex, habits: Habit[], user: string, day: string): number | null {
  let exp = 0
  let done = 0
  for (const h of habitsOf(habits, user)) {
    if (createdDay(h) > day) continue
    const ok = doneBy(idx, h, user, day)
    if (h.schedule === 'weekly') {
      if (ok) {
        exp++
        done++
      }
      continue
    }
    if (!isScheduled(h, day)) continue
    exp++
    if (ok) done++
  }
  return exp === 0 ? null : done / exp
}

/** Consecutive days (ending today/yesterday) where every user in `users` completed ≥1 habit. */
export function activityStreak(completions: Completion[], users: string[]): number {
  const byDay = new Map<string, Set<string>>()
  for (const c of completions) {
    if (!c.done) continue
    if (!byDay.has(c.day)) byDay.set(c.day, new Set())
    byDay.get(c.day)!.add(c.user_id)
  }
  const ok = (d: string) => users.every((u) => byDay.get(d)?.has(u))
  let d = today()
  if (!ok(d)) d = addDays(d, -1)
  let n = 0
  while (ok(d) && n < 2000) {
    n++
    d = addDays(d, -1)
  }
  return n
}

export function goalProgress(idx: CompletionIndex, goal: Goal, habits: Habit[], me: string, partner: string | null): number {
  const hs = habits.filter((h) => h.goal_id === goal.id && !h.archived)
  if (goal.completed_at) return 100
  if (hs.length === 0) return 0
  const from = createdDay(goal)
  return pct(sumRates(hs.map((h) => rate(idx, h, participants(h, me, partner), from, today()))))
}

export function scheduleLabel(h: Habit): string {
  if (h.schedule === 'daily') return 'Daily'
  if (h.schedule === 'weekly') return `${h.times_per_week}× / week`
  if (h.days.length === 7) return 'Daily'
  if (sameSet(h.days, [1, 2, 3, 4, 5])) return 'Weekdays'
  if (sameSet(h.days, [0, 6])) return 'Weekends'
  return [...h.days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((d) => WEEKDAYS_SHORT[d]).join(' ')
}
const sameSet = (a: number[], b: number[]) => a.length === b.length && b.every((x) => a.includes(x))

export function streakLabel(s: Streak): string {
  return s.unit === 'wk' ? `${s.count} wk` : `${s.count} ${s.count === 1 ? 'day' : 'days'}`
}
