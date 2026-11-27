export const TZ = 'Europe/Lisbon'

const isoFmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' })
const hourFmt = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })

/** YYYY-MM-DD in Lisbon for a Date (default now). */
export function isoDay(d: Date = new Date()): string {
  return isoFmt.format(d)
}
export const today = () => isoDay()
export const yesterday = () => addDays(today(), -1)

/** Minutes since midnight in Lisbon. */
export function lisbonMinutes(d: Date = new Date()): number {
  const [h, m] = hourFmt.format(d).split(':').map(Number)
  return h * 60 + m
}

function toUTC(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}
function fromUTC(d: Date): string {
  return d.toISOString().slice(0, 10)
}
export function addDays(iso: string, n: number): string {
  const d = toUTC(iso)
  d.setUTCDate(d.getUTCDate() + n)
  return fromUTC(d)
}
/** 0 = Sunday … 6 = Saturday */
export function weekday(iso: string): number {
  return toUTC(iso).getUTCDay()
}
/** Monday of the week containing iso. */
export function weekStart(iso: string): string {
  return addDays(iso, -((weekday(iso) + 6) % 7))
}
export function monthStart(iso: string): string {
  return iso.slice(0, 8) + '01'
}
export function daysInMonth(iso: string): number {
  const [y, m] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m, 0)).getUTCDate()
}
export function diffDays(a: string, b: string): number {
  return Math.round((toUTC(a).getTime() - toUTC(b).getTime()) / 86400000)
}
export function range(from: string, to: string): string[] {
  const out: string[] = []
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d)
  return out
}
export function formatDay(iso: string, opts: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }) {
  return toUTC(iso).toLocaleDateString('en-GB', { ...opts, timeZone: 'UTC' })
}
export function timeAgo(ts: string): string {
  const s = (Date.now() - new Date(ts).getTime()) / 1000
  if (s < 60) return 'now'
  if (s < 3600) return `${Math.floor(s / 60)}m`
  if (s < 86400) return `${Math.floor(s / 3600)}h`
  return `${Math.floor(s / 86400)}d`
}

export const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const WEEKDAYS_LETTER = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
