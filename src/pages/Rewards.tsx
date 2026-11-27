import { useState } from 'react'
import { errorText, supabase } from '../lib/supabase'
import { useCouple } from '../lib/store'
import { formatDay, isoDay } from '../lib/dates'
import { REWARD_ICONS, REWARD_IDEAS } from '../lib/catalog'
import type { Reward, RewardPurchase } from '../lib/types'
import { Avatar, Button, Card, Chip, Choice, Coin, Empty, Field, IconBox, IconPicker, SectionTitle, Sheet, inputCls } from '../components/ui'

export function RewardsPage() {
  const { me, partner, rewards, purchases, balance, profiles } = useCouple()
  const [form, setForm] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)
  const name = (id: string | null) => (id === me.id ? 'You' : profiles.find((p) => p.id === id)?.display_name ?? '')
  const rewardOf = (p: RewardPurchase) => rewards.find((r) => r.id === p.reward_id)

  const live = rewards.filter((r) => !r.archived)
  const iPrice = (r: Reward) => !!partner && r.price === null && (r.for_user ? r.for_user !== me.id : r.created_by !== me.id)
  const toPrice = live.filter(iPrice)
  const toApprove = purchases.filter((p) => p.status === 'pending' && p.buyer_id !== me.id)
  const myPending = purchases.filter((p) => p.status === 'pending' && p.buyer_id === me.id)
  const vouchers = purchases.filter((p) => p.status === 'approved')
  const history = purchases.filter((p) => p.status === 'used' || p.status === 'rejected').slice(0, 15)

  const groups = [
    { title: 'Together (half each)', list: live.filter((r) => r.for_user === null) },
    { title: 'For you', list: live.filter((r) => r.for_user === me.id) },
    ...(partner ? [{ title: `For ${partner.display_name}`, list: live.filter((r) => r.for_user === partner.id) }] : []),
  ]

  return (
    <div className="px-4">
      <header className="flex items-center justify-between pt-2">
        <h1 className="text-[32px] font-black">Rewards</h1>
        <Button size="sm" onClick={() => setForm(true)}>
          + New
        </Button>
      </header>
      <div className="mt-3 grid grid-cols-2 gap-3">
        {[me, partner].filter(Boolean).map((p) => (
          <Card key={p!.id} className="flex items-center gap-2 py-3">
            <Avatar profile={p} size={32} />
            <div>
              <p className="text-sm font-extrabold text-muted">{p!.id === me.id ? 'You' : p!.display_name}</p>
              <p className="flex items-center gap-1 text-xl font-black">
                <Coin /> {balance(p!.id)}
              </p>
            </div>
          </Card>
        ))}
      </div>

      {(toApprove.length > 0 || toPrice.length > 0) && <SectionTitle>Needs you 💌</SectionTitle>}
      <div className="space-y-3">
        {toApprove.map((p) => (
          <ApproveCard key={p.id} purchase={p} reward={rewardOf(p)} buyer={name(p.buyer_id)} />
        ))}
        {toPrice.map((r) => (
          <PriceCard key={r.id} reward={r} />
        ))}
      </div>

      {vouchers.length > 0 && (
        <>
          <SectionTitle>Vouchers 🎟️</SectionTitle>
          <div className="space-y-3">
            {vouchers.map((p) => {
              const r = rewardOf(p)
              return <VoucherCard key={p.id} purchase={p} reward={r} who={r?.for_user === null ? 'Both of you' : name(p.buyer_id)} />
            })}
          </div>
        </>
      )}

      {myPending.length > 0 && (
        <>
          <SectionTitle>Waiting for {partner?.display_name}</SectionTitle>
          <div className="space-y-3">
            {myPending.map((p) => (
              <PendingCard key={p.id} purchase={p} reward={rewardOf(p)} />
            ))}
          </div>
        </>
      )}

      {live.length === 0 ? (
        <div className="mt-5">
          <Empty
            title="Treat yourselves!"
            text="Rewards are real-life treats: sushi night, cinema, a massage… Your partner decides what they cost."
            action={<Button onClick={() => setForm(true)}>Add a reward</Button>}
          />
        </div>
      ) : (
        groups.map(
          (g) =>
            g.list.length > 0 && (
              <div key={g.title}>
                <SectionTitle>{g.title}</SectionTitle>
                <div className="grid grid-cols-2 gap-3">
                  {g.list.map((r) => (
                    <Card key={r.id} onClick={() => setOpenId(r.id)} className="flex flex-col items-center py-4 text-center">
                      <span className="text-4xl">{r.icon}</span>
                      <p className="mt-1 leading-tight font-black">{r.title}</p>
                      <div className="mt-2">
                        {r.price !== null ? (
                          <Chip tone="coin">
                            <Coin size={13} /> {r.price}
                          </Chip>
                        ) : (
                          <Chip>⏳ price?</Chip>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            ),
        )
      )}

      {history.length > 0 && (
        <>
          <SectionTitle>History</SectionTitle>
          <Card className="divide-y divide-line py-1">
            {history.map((p) => {
              const r = rewardOf(p)
              return (
                <div key={p.id} className="flex items-center gap-3 py-2.5">
                  <span className="text-2xl">{r?.icon}</span>
                  <div className="flex-1">
                    <p className="font-extrabold">{r?.title}</p>
                    <p className="text-sm font-semibold text-muted">
                      {name(p.buyer_id)} · {formatDay(isoDay(new Date(p.used_at ?? p.decided_at ?? p.created_at)))}
                    </p>
                  </div>
                  <Chip tone={p.status === 'used' ? 'teal' : 'grey'}>{p.status === 'used' ? 'Enjoyed ✓' : 'Declined'}</Chip>
                </div>
              )
            })}
          </Card>
        </>
      )}

      <RewardForm open={form} onClose={() => setForm(false)} />
      <RewardDetail reward={live.find((r) => r.id === openId) ?? null} onClose={() => setOpenId(null)} />
    </div>
  )
}

function ApproveCard({ purchase: p, reward: r, buyer }: { purchase: RewardPurchase; reward?: Reward; buyer: string }) {
  const { rpc, celebrate } = useCouple()
  if (!r) return null
  const joint = r.for_user === null
  const myHalf = p.cost - Math.ceil(p.cost / 2)
  return (
    <Card className="border-2 border-teal/30">
      <div className="flex items-center gap-3">
        <IconBox icon={r.icon} />
        <div className="flex-1">
          <p className="font-black">
            {buyer} wants: {r.title}
          </p>
          <p className="text-sm font-bold text-muted">
            {joint ? `Together · your half is ${myHalf} coins` : `${p.cost} coins (already paid)`}
          </p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <Button variant="secondary" onClick={() => rpc('decide_reward', { p_purchase: p.id, p_approve: false }, ['purchases', 'ledger'])}>
          Not now
        </Button>
        <Button
          variant="teal"
          onClick={async () => {
            if (await rpc('decide_reward', { p_purchase: p.id, p_approve: true }, ['purchases', 'ledger']))
              celebrate({ title: `${r.icon} ${r.title}`, subtitle: 'Approved! Enjoy it together 💞' })
          }}
        >
          Approve
        </Button>
      </div>
    </Card>
  )
}

function PriceCard({ reward: r }: { reward: Reward }) {
  const { rpc, profiles, me } = useCouple()
  const [v, setV] = useState('')
  const who = r.for_user ? profiles.find((p) => p.id === r.for_user)?.display_name : 'both of you'
  return (
    <Card className="bg-[#FFF4CC]">
      <div className="flex items-center gap-3">
        <span className="text-3xl">{r.icon}</span>
        <div className="flex-1">
          <p className="font-black">{r.title}</p>
          <p className="text-sm font-bold text-[#7A5A00]">How much should it cost {r.for_user === me.id ? 'you' : who}?</p>
        </div>
      </div>
      <div className="mt-3 flex gap-2">
        <input
          className={inputCls}
          inputMode="numeric"
          placeholder="e.g. 300"
          value={v}
          onChange={(e) => setV(e.target.value.replace(/\D/g, ''))}
        />
        <Button variant="duck" disabled={!v} onClick={() => rpc('set_reward_price', { p_reward: r.id, p_price: Number(v) }, ['rewards'])}>
          Set
        </Button>
      </div>
    </Card>
  )
}

function VoucherCard({ purchase: p, reward: r, who }: { purchase: RewardPurchase; reward?: Reward; who: string }) {
  const { rpc } = useCouple()
  if (!r) return null
  return (
    <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-coral to-rose p-4 text-white shadow-[0_4px_0_0_#c94a4c]">
      <div className="absolute top-1/2 -left-3 h-6 w-6 -translate-y-1/2 rounded-full bg-ivory" />
      <div className="absolute top-1/2 -right-3 h-6 w-6 -translate-y-1/2 rounded-full bg-ivory" />
      <div className="flex items-center gap-3">
        <span className="text-4xl">{r.icon}</span>
        <div className="flex-1">
          <p className="text-xs font-extrabold tracking-widest uppercase opacity-80">Voucher · {who}</p>
          <p className="text-xl font-black">{r.title}</p>
        </div>
        <button
          className="rounded-2xl bg-white px-3 py-2 text-sm font-extrabold text-coral-dark"
          onClick={() => confirm(`Mark “${r.title}” as used?`) && rpc('use_reward', { p_purchase: p.id }, ['purchases'])}
        >
          Used ✓
        </button>
      </div>
    </div>
  )
}

function PendingCard({ purchase: p, reward: r }: { purchase: RewardPurchase; reward?: Reward }) {
  const { rpc } = useCouple()
  if (!r) return null
  return (
    <Card className="flex items-center gap-3">
      <span className="text-3xl">{r.icon}</span>
      <div className="flex-1">
        <p className="font-black">{r.title}</p>
        <p className="text-sm font-bold text-muted">Asked {formatDay(isoDay(new Date(p.created_at)))}</p>
      </div>
      <button className="text-sm font-extrabold text-muted" onClick={() => rpc('cancel_reward', { p_purchase: p.id }, ['purchases', 'ledger'])}>
        Cancel
      </button>
    </Card>
  )
}

function RewardDetail({ reward: r, onClose }: { reward: Reward | null; onClose: () => void }) {
  const { me, partner, rpc, balance, refresh, toast, profiles } = useCouple()
  const [price, setPrice] = useState('')
  if (!r) return null
  const joint = r.for_user === null
  const canBuy = r.price !== null && (joint || r.for_user === me.id)
  const share = r.price === null ? 0 : joint ? Math.ceil(r.price / 2) : r.price
  const iPrice = !!partner && (r.for_user ? r.for_user !== me.id : r.created_by !== me.id)
  const pricer = r.priced_by ? profiles.find((p) => p.id === r.priced_by)?.display_name : null

  async function request() {
    if (!r) return
    if (await rpc('request_reward', { p_reward: r.id }, ['purchases', 'ledger'])) {
      toast(`Asked ${partner?.display_name ?? 'your partner'} for approval 💌`)
      onClose()
    }
  }
  async function remove() {
    if (!r || !confirm(`Delete reward “${r.title}”?`)) return
    const { error } = await supabase.from('rewards').update({ archived: true }).eq('id', r.id)
    if (error) return toast(errorText(error), 'error')
    await refresh('rewards')
    onClose()
  }

  return (
    <Sheet open={!!r} onClose={onClose}>
      <div className="flex flex-col items-center text-center">
        <span className="text-6xl">{r.icon}</span>
        <h2 className="mt-2 text-2xl font-black">{r.title}</h2>
        {r.description && <p className="mt-1 font-semibold text-muted">{r.description}</p>}
        <div className="mt-3 flex gap-2">
          <Chip tone="violet">{joint ? '💞 Together' : `For ${r.for_user === me.id ? 'you' : profiles.find((p) => p.id === r.for_user)?.display_name}`}</Chip>
          {r.price !== null ? (
            <Chip tone="coin">
              <Coin size={13} /> {r.price}
              {pricer && ` · set by ${pricer}`}
            </Chip>
          ) : (
            <Chip>⏳ waiting for price</Chip>
          )}
        </div>
      </div>

      {canBuy && (
        <Card className="mt-5 text-center">
          <p className="font-bold text-muted">{joint ? `Half each — you pay ${share}, ${partner?.display_name} pays ${r.price! - share}` : `You pay ${share}`}</p>
          <p className="mb-3 text-sm font-semibold text-muted">You have {balance(me.id)} coins · {partner?.display_name} must approve</p>
          <Button variant="duck" size="lg" block disabled={balance(me.id) < share} onClick={request}>
            Redeem
          </Button>
        </Card>
      )}

      {iPrice && (
        <Card className="mt-4">
          <p className="mb-2 font-extrabold">{r.price === null ? 'Set the price' : 'Change the price'}</p>
          <div className="flex gap-2">
            <input className={inputCls} inputMode="numeric" placeholder={r.price ? String(r.price) : 'e.g. 300'} value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, ''))} />
            <Button
              variant="duck"
              disabled={!price}
              onClick={async () => {
                if (await rpc('set_reward_price', { p_reward: r.id, p_price: Number(price) }, ['rewards'])) setPrice('')
              }}
            >
              Set
            </Button>
          </div>
        </Card>
      )}

      <Button variant="secondary" className="mt-5 text-rose!" block onClick={remove}>
        Delete reward
      </Button>
    </Sheet>
  )
}

function RewardForm({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { me, partner, couple, refresh, toast } = useCouple()
  const [title, setTitle] = useState('')
  const [icon, setIcon] = useState('🎁')
  const [description, setDescription] = useState('')
  const [forWho, setForWho] = useState<'me' | 'joint' | 'partner'>('joint')
  const [busy, setBusy] = useState(false)

  async function save() {
    setBusy(true)
    const { error } = await supabase.from('rewards').insert({
      couple_id: couple.id, created_by: me.id, title: title.trim(), icon, description: description.trim(),
      for_user: forWho === 'joint' ? null : forWho === 'me' ? me.id : partner?.id,
    })
    setBusy(false)
    if (error) return toast(errorText(error), 'error')
    await refresh('rewards')
    toast(forWho === 'partner' ? 'Added! You decide what it costs 😏' : `${partner?.display_name ?? 'Your partner'} will set the price 🪙`)
    setTitle('')
    setDescription('')
    onClose()
  }

  return (
    <Sheet open={open} onClose={onClose} title="New reward">
      <p className="mb-2 text-[13px] font-extrabold tracking-[0.12em] text-muted uppercase">Ideas</p>
      <div className="mb-5 flex flex-wrap gap-2">
        {REWARD_IDEAS.map((i) => (
          <button
            key={i.title}
            className="press rounded-2xl bg-white px-3 py-2 font-extrabold"
            onClick={() => {
              setTitle(i.title)
              setIcon(i.icon)
              setForWho(i.joint ? 'joint' : 'me')
            }}
          >
            {i.icon} {i.title}
          </button>
        ))}
      </div>
      <Field label="Reward">
        <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Sushi night" maxLength={40} />
      </Field>
      <Field label="Icon">
        <IconPicker icons={REWARD_ICONS} value={icon} onChange={setIcon} />
      </Field>
      <Field label="Details (optional)">
        <input className={inputCls} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={140} />
      </Field>
      <Field label="Who is it for" hint={forWho === 'joint' ? 'Each pays half when redeemed.' : undefined}>
        <Choice
          value={forWho}
          onChange={setForWho}
          options={[
            { value: 'joint', label: '💞 Both' },
            { value: 'me', label: '🙋 Me' },
            ...(partner ? [{ value: 'partner' as const, label: `🎁 ${partner.display_name}` }] : []),
          ]}
        />
      </Field>
      <Button block size="lg" disabled={busy || !title.trim()} onClick={save}>
        Add reward
      </Button>
    </Sheet>
  )
}
