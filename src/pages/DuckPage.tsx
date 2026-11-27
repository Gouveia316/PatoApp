import { useState } from 'react'
import { errorText, supabase } from '../lib/supabase'
import { useCouple } from '../lib/store'
import { useWeather, type Phase, type Sky } from '../lib/weather'
import { CATALOG, CATEGORIES } from '../lib/catalog'
import { Duck, type Mood, type Outfit } from '../duck/Duck'
import { Room } from '../duck/Room'
import { useDuckMood } from '../duck/mood'
import { slot, useOutfit, useRoomItems } from '../duck/outfit'
import { Button, Card, Coin, CoinPill, Segmented, cx } from '../components/ui'

const PHASE_LABEL: Record<Phase, string> = { dawn: 'Dawn', morning: 'Morning', afternoon: 'Afternoon', sunset: 'Sunset', night: 'Night' }
const SKY_LABEL: Record<Sky, string> = { clear: 'Clear', clouds: 'Cloudy', rain: 'Rainy', storm: 'Stormy', snow: 'Snowy', fog: 'Foggy' }

const TAP_LINES = ['Quack! 🐤', 'Hehe that tickles!', "I love you both, you know?", 'Got any bread? 🍞', 'Did you drink water today? 💧', 'Boop!']

export function DuckPage() {
  const { couple, me, balance, shopItems, duckItems, rpc, refresh, toast } = useCouple()
  const weather = useWeather()
  const { mood, line } = useDuckMood(weather)
  const outfit = useOutfit()
  const roomItems = useRoomItems()
  const [cat, setCat] = useState<'hat' | 'glasses' | 'neck' | 'room'>('hat')
  const [preview, setPreview] = useState<string | null>(null)
  const [tap, setTap] = useState<{ mood: Mood; line: string } | null>(null)
  const [busy, setBusy] = useState(false)

  const owned = new Map(duckItems.map((d) => [d.item_id, d]))
  const items = shopItems.filter((i) => i.category === cat)
  const previewItem = preview ? shopItems.find((i) => i.id === preview) : undefined

  // apply preview on top of the current look
  const shownOutfit: Outfit = { ...outfit }
  const shownRoom = [...roomItems]
  if (preview) {
    const s = slot(preview)
    if (s === 'room') shownRoom.push(preview)
    else shownOutfit[s] = preview
  }

  function onDuckTap() {
    const l = TAP_LINES[Math.floor(Math.random() * TAP_LINES.length)]
    setTap({ mood: 'talking', line: l })
    setTimeout(() => setTap(null), 2500)
  }

  async function rename() {
    const name = prompt('New name for your duck', couple.duck_name)?.trim()
    if (!name) return
    const { error } = await supabase.from('couples').update({ duck_name: name.slice(0, 20) }).eq('id', couple.id)
    if (error) return toast(errorText(error), 'error')
    refresh('couple')
  }

  async function buy() {
    if (!preview) return
    setBusy(true)
    const ok = await rpc('buy_item', { p_item: preview }, ['duckItems', 'ledger'])
    setBusy(false)
    if (ok) {
      toast(`${CATALOG[preview]?.emoji} ${CATALOG[preview]?.name} is yours!`)
      setPreview(null)
    }
  }

  const shownMood = tap?.mood ?? (preview ? 'happy' : mood)
  const shownLine = tap?.line ?? (preview ? 'Ooh, do I look cute? 🥹' : line)

  return (
    <div className="px-4">
      <header className="flex items-center justify-between pt-2">
        <button onClick={rename} className="text-left">
          <h1 className="text-[32px] leading-tight font-black">
            {couple.duck_name} <span className="text-lg text-muted">✏️</span>
          </h1>
          <p className="text-sm font-extrabold text-muted">
            Lisbon · {PHASE_LABEL[weather.phase]} · {SKY_LABEL[weather.sky]}
            {weather.temp !== null && ` · ${Math.round(weather.temp)}°C`}
          </p>
        </button>
        <CoinPill amount={balance(me.id)} />
      </header>

      <div className="relative mt-4">
        <Room weather={weather} items={shownRoom} className="shadow-[0_4px_0_0_#efe0d6]">
          <Duck mood={shownMood} outfit={shownOutfit} size="100%" onClick={onDuckTap} />
        </Room>
        <div className="absolute top-3 left-3 max-w-[62%] rounded-2xl bg-white/95 px-3 py-2 text-sm font-bold shadow-sm">{shownLine}</div>
      </div>

      <div className="mt-5">
        <Segmented
          value={cat}
          onChange={(v) => {
            setCat(v)
            setPreview(null)
          }}
          options={CATEGORIES.map((c) => ({ value: c.id, label: c.label }))}
        />
      </div>

      <div className="mt-3 grid grid-cols-3 gap-3">
        {items.map((it) => {
          const own = owned.get(it.id)
          const c = CATALOG[it.id] ?? { name: it.id, emoji: '❓' }
          return (
            <Card
              key={it.id}
              onClick={async () => {
                if (own) {
                  setPreview(null)
                  await rpc('toggle_item', { p_item: it.id }, ['duckItems'])
                } else setPreview(preview === it.id ? null : it.id)
              }}
              className={cx(
                'flex flex-col items-center px-2 py-3 text-center',
                preview === it.id && 'ring-3 ring-coral',
                own?.equipped && 'ring-3 ring-teal',
              )}
            >
              <span className="text-4xl">{c.emoji}</span>
              <span className="mt-1 text-[13px] leading-tight font-extrabold">{c.name}</span>
              <span className="mt-1.5 text-xs font-extrabold">
                {own ? (
                  <span className={own.equipped ? 'text-teal' : 'text-muted'}>{own.equipped ? (it.category === 'room' ? 'Placed ✓' : 'Wearing ✓') : 'Owned'}</span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[#9A6B00]">
                    <Coin size={12} /> {it.price}
                  </span>
                )}
              </span>
            </Card>
          )
        })}
      </div>
      <p className="mt-3 text-center text-sm font-semibold text-muted">Items belong to {couple.duck_name} — you pay with your own coins.</p>

      {previewItem && (
        <div className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+78px)] z-30 px-4">
          <div className="animate-toast mx-auto flex max-w-lg items-center gap-3 rounded-3xl bg-white p-3 shadow-xl">
            <span className="text-3xl">{CATALOG[previewItem.id]?.emoji}</span>
            <div className="flex-1">
              <p className="font-black">{CATALOG[previewItem.id]?.name}</p>
              <p className="text-sm font-bold text-muted">You have {balance(me.id)} coins</p>
            </div>
            <Button variant="duck" disabled={busy || balance(me.id) < previewItem.price} onClick={buy}>
              <span className="inline-flex items-center gap-1">
                Buy <Coin size={14} /> {previewItem.price}
              </span>
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
