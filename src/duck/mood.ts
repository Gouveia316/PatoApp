import { useMemo } from 'react'
import { useCouple } from '../lib/store'
import { addDays, today } from '../lib/dates'
import { createdDay, doneBy, habitsOf, isScheduled, weekCount, type CompletionIndex } from '../lib/habits'
import type { Habit } from '../lib/types'
import type { Mood } from './Duck'
import type { Weather } from '../lib/weather'

/** Habits a user should see in today's list (weekly ones disappear once the quota is met, unless done today). */
export function dueToday(idx: CompletionIndex, habits: Habit[], user: string, day = today()): Habit[] {
  return habitsOf(habits, user).filter((h) => {
    if (createdDay(h) > day) return false
    if (!isScheduled(h, day)) return false
    if (h.schedule === 'weekly') return doneBy(idx, h, user, day) || weekCount(idx, h, [user], day, day) < h.times_per_week
    return true
  })
}

function progress(idx: CompletionIndex, habits: Habit[], user: string, day: string) {
  const due = dueToday(idx, habits, user, day).filter((h) => h.schedule !== 'weekly' || day === today())
  const done = due.filter((h) => doneBy(idx, h, user, day)).length
  return { due: due.length, done }
}

const pick = <T,>(arr: T[], seed: number) => arr[seed % arr.length]

export function useDuckMood(weather: Weather): { mood: Mood; line: string } {
  const { idx, habits, me, partner, couple } = useCouple()
  return useMemo(() => {
    const t = today()
    const y = addDays(t, -1)
    const users = [me.id, ...(partner ? [partner.id] : [])]
    const seed = new Date().getHours() + new Date().getDate()
    const pT = users.map((u) => progress(idx, habits, u, t))
    const pY = users.map((u) => progress(idx, habits, u, y))
    const sum = (ps: { due: number; done: number }[]) => ps.reduce((a, b) => ({ due: a.due + b.due, done: a.done + b.done }))
    const today_ = sum(pT)
    const yest = sum(pY)
    const mine = pT[0]
    const left = mine.due - mine.done
    const pName = partner?.display_name ?? 'your partner'

    if (habits.filter((h) => !h.archived).length === 0)
      return { mood: 'talking', line: `Hi! I'm ${couple.duck_name} 🐣 Create your first habit and let's grow together!` }

    const hour = new Date().getHours()
    if (weather.isNight && (hour >= 22 || hour < 6))
      return {
        mood: 'sleepy',
        line: left > 0 ? `Zzz… psst, ${left} habit${left > 1 ? 's' : ''} left before bed…` : 'Zzz… we did so well today… zzz',
      }

    const missedYesterday = yest.due > 0 && yest.done / yest.due < 0.5
    if (missedYesterday && today_.done < Math.ceil(today_.due / 2))
      return {
        mood: 'sad',
        line: pick(
          [
            'I missed you yesterday… 🥺 Can we do one habit together?',
            'I felt a little lonely yesterday… just one habit would cheer me up 🥹',
            "Yesterday was hard… but today's a new day, right? 💧",
          ],
          seed,
        ),
      }

    if (mine.due > 0 && left === 0) {
      const allDone = today_.due > 0 && today_.done === today_.due
      return {
        mood: 'proud',
        line: allDone
          ? pick(['Both of you did EVERYTHING today! I could cry 🥹', "Perfect day, team! I'm the proudest duck ever 🏆"], seed)
          : `All yours done! Maybe send ${pName} some love? 💌`,
      }
    }

    if (mine.done > 0)
      return {
        mood: 'happy',
        line: pick([`Nice! Only ${left} to go! 🎉`, `Quack quack! ${left} more and I'll do a happy dance 💃`, 'You are on fire today! 🔥'], seed),
      }

    return {
      mood: 'encouraging',
      line: pick(
        [`Let's start with something small! ${left} habits today 💪`, "Ready? I'll be cheering for you! 📣", 'A tiny step today is still a step 🐾'],
        seed,
      ),
    }
  }, [idx, habits, me.id, partner, couple.duck_name, weather.isNight])
}
