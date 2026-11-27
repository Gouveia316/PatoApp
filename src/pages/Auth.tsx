import { useState, type FormEvent } from 'react'
import { errorText, supabase } from '../lib/supabase'
import { Duck } from '../duck/Duck'
import { Button, Field, Segmented, inputCls } from '../components/ui'

export function AuthPage() {
  const [mode, setMode] = useState<'in' | 'up'>('up')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setMsg(null)
    if (mode === 'up') {
      const res = await supabase.auth.signUp({ email, password, options: { data: { display_name: name.trim() } } })
      if (res.error) {
        setBusy(false)
        return setMsg({ text: errorText(res.error), error: true })
      }
      if (res.data.session) return setBusy(false)
    }
    // sign in (also right after sign-up, in case the account already existed)
    const res = await supabase.auth.signInWithPassword({ email, password })
    setBusy(false)
    if (!res.error) return
    if (/not confirmed/i.test(res.error.message))
      return setMsg({ text: 'This account still needs its email confirmed. Check your inbox (and spam) for the link 💌', error: true })
    if (/invalid login/i.test(res.error.message))
      return setMsg({
        text: mode === 'up' ? 'This email already has an account — try signing in with the right password.' : 'Wrong email or password.',
        error: true,
      })
    setMsg({ text: errorText(res.error), error: true })
  }

  return (
    <div className="pt-safe pb-safe mx-auto flex min-h-full max-w-md flex-col px-6">
      <div className="flex flex-1 flex-col items-center justify-center pt-6">
        <Duck mood={mode === 'up' ? 'encouraging' : 'happy'} size={170} />
        <h1 className="mt-2 text-4xl font-black tracking-tight">PatoApp</h1>
        <p className="mt-1 text-center font-semibold text-muted">Grow together, one quack at a time.</p>
      </div>
      <form onSubmit={submit} className="mt-8 mb-6">
        <div className="mb-5">
          <Segmented
            value={mode}
            onChange={(m) => {
              setMode(m)
              setMsg(null)
            }}
            options={[
              { value: 'up', label: 'Create account' },
              { value: 'in', label: 'Sign in' },
            ]}
          />
        </div>
        {mode === 'up' && (
          <Field label="Your name">
            <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Pedro" required maxLength={24} />
          </Field>
        )}
        <Field label="Email">
          <input className={inputCls} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </Field>
        <Field label="Password">
          <input
            className={inputCls}
            type="password"
            autoComplete={mode === 'up' ? 'new-password' : 'current-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={6}
            required
          />
        </Field>
        {msg && <p className={`mb-4 rounded-2xl px-4 py-3 font-bold ${msg.error ? 'bg-rose/10 text-rose' : 'bg-teal/10 text-teal'}`}>{msg.text}</p>}
        <Button type="submit" size="lg" block disabled={busy}>
          {busy ? '…' : mode === 'up' ? 'Create account' : 'Sign in'}
        </Button>
        <button type="button" className="mt-4 w-full py-2 font-extrabold text-coral-dark" onClick={() => setMode(mode === 'up' ? 'in' : 'up')}>
          {mode === 'up' ? 'I already have an account' : 'Create a new account'}
        </button>
      </form>
    </div>
  )
}
