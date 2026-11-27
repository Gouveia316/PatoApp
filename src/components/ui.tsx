import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useApp } from '../lib/store'
import { Duck } from '../duck/Duck'
import type { Profile } from '../lib/types'

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ')
}

export function Card({ children, className, onClick }: { children: ReactNode; className?: string; onClick?: () => void }) {
  return (
    <div
      onClick={onClick}
      className={cx('rounded-[24px] bg-card p-4 shadow-[0_2px_0_0_#efe0d6]', onClick && 'press cursor-pointer transition', className)}
    >
      {children}
    </div>
  )
}

export function Chip({ children, tone = 'grey', className }: { children: ReactNode; tone?: 'grey' | 'streak' | 'coral' | 'teal' | 'violet' | 'coin'; className?: string }) {
  const tones = {
    grey: 'bg-[#F4EEEA] text-ink',
    streak: 'bg-streak text-streak-ink',
    coral: 'bg-peach/50 text-coral-dark',
    teal: 'bg-teal/12 text-teal',
    violet: 'bg-[#EDEAFB] text-[#5B4FC7]',
    coin: 'bg-[#FFF4CC] text-[#9A6B00]',
  }
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[13px] font-bold leading-none whitespace-nowrap', tones[tone], className)}>
      {children}
    </span>
  )
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'teal' | 'ghost' | 'danger' | 'duck'
  size?: 'sm' | 'md' | 'lg'
  block?: boolean
}
export function Button({ variant = 'primary', size = 'md', block, className, children, ...rest }: BtnProps) {
  const v = {
    primary: 'bg-coral text-white [--shadow:#d9694d]',
    secondary: 'bg-white text-ink border-2 border-line [--shadow:#efe0d6]',
    teal: 'bg-teal text-white [--shadow:#1e7a6f]',
    danger: 'bg-rose text-white [--shadow:#c94a4c]',
    duck: 'bg-duck text-ink [--shadow:#e3b400]',
    ghost: 'bg-transparent text-coral-dark shadow-none!',
  }[variant]
  const s = { sm: 'px-3 py-2 text-sm rounded-xl', md: 'px-4 py-3 rounded-2xl', lg: 'px-5 py-4 text-lg rounded-2xl' }[size]
  return (
    <button
      {...rest}
      className={cx(
        'btn-3d font-extrabold tracking-wide uppercase disabled:opacity-50 disabled:active:translate-y-0',
        v,
        s,
        block && 'w-full',
        className,
      )}
    >
      {children}
    </button>
  )
}

export function Avatar({ profile, size = 28, check }: { profile: Profile | null | undefined; size?: number; check?: boolean }) {
  if (!profile) return null
  return (
    <span className="relative inline-flex shrink-0">
      <span
        className="inline-flex items-center justify-center rounded-full font-extrabold"
        style={{ width: size, height: size, background: profile.color + '22', color: profile.color, fontSize: size * 0.45 }}
      >
        {profile.display_name.slice(0, 1).toUpperCase()}
      </span>
      {check && (
        <span className="absolute -right-1 -bottom-1 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-[#2E9E5B] text-[9px] text-white">
          ✓
        </span>
      )}
    </span>
  )
}

export function CoinPill({ amount, className }: { amount: number; className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-full bg-[#FFF4CC] px-3 py-1.5 font-extrabold text-[#9A6B00]', className)}>
      <Coin /> {amount}
    </span>
  )
}
export function Coin({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" className="inline-block shrink-0">
      <circle cx="10" cy="10" r="9" fill="#FFC93C" stroke="#E0A800" strokeWidth="2" />
      <circle cx="10" cy="10" r="5" fill="none" stroke="#E0A800" strokeWidth="1.5" />
    </svg>
  )
}

export function Progress({ value, color = '#EC8366', track = '#F6E2DA', height = 10 }: { value: number; color?: string; track?: string; height?: number }) {
  return (
    <div className="w-full overflow-hidden rounded-full" style={{ background: track, height }}>
      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: color }} />
    </div>
  )
}

/** Segmented bar like BetterUs (2/3). */
export function Segments({ done, total, color }: { done: number; total: number; color: string }) {
  return (
    <div className="flex flex-1 gap-1.5">
      {Array.from({ length: total }, (_, i) => (
        <div key={i} className="h-2.5 flex-1 rounded-full" style={{ background: i < done ? color : color + '33' }} />
      ))}
    </div>
  )
}

export function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[] }) {
  return (
    <div className="flex rounded-2xl bg-[#F1E4DB] p-1">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cx('flex-1 rounded-xl px-3 py-2 text-sm font-extrabold transition', value === o.value ? 'bg-white text-ink shadow-sm' : 'text-muted')}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mt-6 mb-2 flex items-center justify-between px-1">
      <h3 className="text-[13px] font-extrabold tracking-[0.12em] text-muted uppercase">{children}</h3>
      {right}
    </div>
  )
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [open])
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <div className="animate-fade absolute inset-0 bg-ink/40" onClick={onClose} />
      <div className="animate-sheet pb-safe relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-[28px] bg-ivory px-5 pt-3">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#E3D2C6]" />
        {title && (
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-2xl font-black">{title}</h2>
            <button onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-xl text-muted">
              ×
            </button>
          </div>
        )}
        {children}
        <div className="h-4" />
      </div>
    </div>,
    document.body,
  )
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: ReactNode }) {
  return (
    <label className="mb-4 block">
      <span className="mb-1.5 block text-[13px] font-extrabold tracking-wider text-muted uppercase">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-sm text-muted">{hint}</span>}
    </label>
  )
}
export const inputCls =
  'w-full rounded-2xl border-2 border-line bg-white px-4 py-3 font-bold text-ink outline-none placeholder:font-semibold placeholder:text-[#C2B2AA] focus:border-coral'

export function IconPicker({ icons, value, onChange }: { icons: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="grid grid-cols-8 gap-1.5">
      {icons.map((i) => (
        <button
          type="button"
          key={i}
          onClick={() => onChange(i)}
          className={cx('flex aspect-square items-center justify-center rounded-xl text-xl', value === i ? 'bg-coral/20 ring-2 ring-coral' : 'bg-white')}
        >
          {i}
        </button>
      ))}
    </div>
  )
}

export function Choice<T extends string | null>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          type="button"
          key={String(o.value)}
          onClick={() => onChange(o.value)}
          className={cx('rounded-2xl border-2 px-4 py-2.5 font-extrabold', value === o.value ? 'border-coral bg-coral/10 text-coral-dark' : 'border-line bg-white text-muted')}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function IconBox({ icon, muted, size = 56 }: { icon: string; muted?: boolean; size?: number }) {
  return (
    <div
      className={cx('flex shrink-0 items-center justify-center rounded-2xl', muted ? 'bg-[#F4EEEA] opacity-70' : 'bg-[#EEEBF6]')}
      style={{ width: size, height: size, fontSize: size * 0.48 }}
    >
      {icon}
    </div>
  )
}

export function Empty({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <Card className="flex flex-col items-center py-8 text-center">
      <Duck mood="encouraging" size={110} />
      <p className="mt-2 text-lg font-black">{title}</p>
      <p className="mt-1 mb-4 max-w-xs text-muted">{text}</p>
      {action}
    </Card>
  )
}

export function Toasts() {
  const { toasts } = useApp()
  return createPortal(
    <div className="pt-safe pointer-events-none fixed inset-x-0 top-0 z-[70] flex flex-col items-center gap-2 px-4">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cx(
            'animate-toast max-w-md rounded-2xl px-4 py-3 font-bold shadow-lg',
            t.tone === 'error' ? 'bg-rose text-white' : t.tone === 'love' ? 'bg-teal text-white' : 'bg-ink text-white',
          )}
        >
          {t.text}
        </div>
      ))}
    </div>,
    document.body,
  )
}

const CONFETTI = ['#EC8366', '#F26A6C', '#FFD93B', '#2A9D8F', '#FEC6A3', '#8FD3FF']

export function CelebrationOverlay() {
  const { celebration, celebrate } = useApp()
  const [pieces] = useState(() =>
    Array.from({ length: 60 }, (_, i) => ({
      left: Math.random() * 100,
      delay: Math.random() * 0.8,
      dur: 2 + Math.random() * 2,
      color: CONFETTI[i % CONFETTI.length],
      w: 6 + Math.random() * 6,
    })),
  )
  if (!celebration) return null
  return createPortal(
    <div className="animate-fade fixed inset-0 z-[60] flex items-center justify-center bg-ink/50 px-6" onClick={() => celebrate(null)}>
      {pieces.map((p, i) => (
        <span
          key={i}
          className="pointer-events-none absolute top-0 block rounded-sm"
          style={{
            left: `${p.left}%`,
            width: p.w,
            height: p.w * 1.6,
            background: p.color,
            animation: `confetti ${p.dur}s ${p.delay}s linear forwards`,
            transform: 'translateY(-10vh)',
          }}
        />
      ))}
      <div className="animate-pop relative w-full max-w-sm rounded-[32px] bg-white p-6 text-center">
        <div className="-mt-20 flex justify-center">
          <Duck mood="proud" size={150} />
        </div>
        <h2 className="mt-2 text-2xl font-black">{celebration.title}</h2>
        {celebration.subtitle && <p className="mt-1 text-muted">{celebration.subtitle}</p>}
        <Button className="mt-5" block onClick={() => celebrate(null)}>
          Yay!
        </Button>
      </div>
    </div>,
    document.body,
  )
}

export function Spinner() {
  return (
    <div className="flex h-full min-h-[60vh] flex-col items-center justify-center gap-3">
      <Duck mood="talking" size={120} />
      <p className="font-extrabold text-muted">Waddling in…</p>
    </div>
  )
}
