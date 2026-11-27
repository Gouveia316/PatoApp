import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useApp } from '../lib/store'
import { Duck } from '../duck/Duck'
import { Button, Card, Field, inputCls } from '../components/ui'

export function Onboarding() {
  const { me, rpc, refresh } = useApp()
  const [step, setStep] = useState<'choose' | 'create' | 'join'>('choose')
  const [duckName, setDuckName] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)

  async function go(fn: string, args: Record<string, unknown>) {
    setBusy(true)
    const ok = await rpc(fn, args)
    if (ok) await refresh()
    setBusy(false)
  }

  return (
    <div className="pt-safe pb-safe mx-auto flex min-h-full max-w-md flex-col px-6">
      <div className="flex justify-end pt-2">
        <button className="text-sm font-bold text-muted" onClick={() => supabase.auth.signOut()}>
          Sign out
        </button>
      </div>
      <div className="flex flex-col items-center pt-4">
        <div className="relative">
          <Duck mood={step === 'create' ? 'proud' : 'talking'} size={160} />
        </div>
        <div className="relative mt-2 rounded-3xl bg-white px-5 py-3 text-center font-bold shadow-sm">
          {step === 'choose' && <>Hi {me?.display_name}! 👋 Are you starting a new duck, or joining your partner?</>}
          {step === 'create' && <>Ooh, a new home! What should I be called? 🥹</>}
          {step === 'join' && <>Ask your partner for the 6-letter code in their app 💌</>}
        </div>
      </div>

      <div className="mt-8 flex-1">
        {step === 'choose' && (
          <div className="space-y-3">
            <Card onClick={() => setStep('create')} className="flex items-center gap-4">
              <span className="text-4xl">🥚</span>
              <div>
                <p className="text-lg font-black">Adopt a new duck</p>
                <p className="text-muted">You'll get a code to invite your partner</p>
              </div>
            </Card>
            <Card onClick={() => setStep('join')} className="flex items-center gap-4">
              <span className="text-4xl">💞</span>
              <div>
                <p className="text-lg font-black">Join my partner</p>
                <p className="text-muted">I have an invite code</p>
              </div>
            </Card>
          </div>
        )}

        {step === 'create' && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              go('create_couple', { p_duck_name: duckName.trim() })
            }}
          >
            <Field label="Duck name">
              <input className={inputCls} value={duckName} onChange={(e) => setDuckName(e.target.value)} placeholder="e.g. Quackers" maxLength={20} required autoFocus />
            </Field>
            <Button type="submit" size="lg" block disabled={busy || !duckName.trim()}>
              Adopt 🐣
            </Button>
            <button type="button" className="mt-3 w-full py-2 font-bold text-muted" onClick={() => setStep('choose')}>
              Back
            </button>
          </form>
        )}

        {step === 'join' && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              go('join_couple', { p_code: code })
            }}
          >
            <Field label="Invite code">
              <input
                className={`${inputCls} text-center text-2xl tracking-[0.4em] uppercase`}
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                maxLength={6}
                placeholder="ABC123"
                required
                autoFocus
              />
            </Field>
            <Button type="submit" variant="teal" size="lg" block disabled={busy || code.length !== 6}>
              Join
            </Button>
            <button type="button" className="mt-3 w-full py-2 font-bold text-muted" onClick={() => setStep('choose')}>
              Back
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
