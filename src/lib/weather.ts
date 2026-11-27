import { useEffect, useState } from 'react'
import { lisbonMinutes } from './dates'

export type Phase = 'dawn' | 'morning' | 'afternoon' | 'sunset' | 'night'
export type Sky = 'clear' | 'clouds' | 'rain' | 'storm' | 'snow' | 'fog'
export type Weather = { phase: Phase; sky: Sky; temp: number | null; isNight: boolean }

const LISBON = { lat: 38.72, lon: -9.14 }
const CACHE_KEY = 'pato.weather'
const TTL = 15 * 60 * 1000

type Raw = { code: number; temp: number; sunrise: number; sunset: number; at: number }

function skyFromCode(code: number): Sky {
  if (code <= 1) return 'clear'
  if (code <= 3) return 'clouds'
  if (code === 45 || code === 48) return 'fog'
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow'
  if (code >= 95) return 'storm'
  return 'rain'
}

/** Sunrise/sunset as minutes since midnight in Lisbon. */
function phaseFor(min: number, sunrise: number, sunset: number): Phase {
  if (min >= sunrise - 45 && min < sunrise + 60) return 'dawn'
  if (min >= sunrise + 60 && min < 12 * 60 + 30) return 'morning'
  if (min >= 12 * 60 + 30 && min < sunset - 75) return 'afternoon'
  if (min >= sunset - 75 && min < sunset + 30) return 'sunset'
  return 'night'
}

async function fetchRaw(): Promise<Raw | null> {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null') as Raw | null
    if (cached && Date.now() - cached.at < TTL) return cached
    const u =
      `https://api.open-meteo.com/v1/forecast?latitude=${LISBON.lat}&longitude=${LISBON.lon}` +
      `&current=temperature_2m,weather_code&daily=sunrise,sunset&timezone=Europe%2FLisbon&forecast_days=1`
    const j = await (await fetch(u)).json()
    const toMin = (s: string) => {
      const [h, m] = s.slice(11, 16).split(':').map(Number)
      return h * 60 + m
    }
    const raw: Raw = {
      code: j.current.weather_code,
      temp: j.current.temperature_2m,
      sunrise: toMin(j.daily.sunrise[0]),
      sunset: toMin(j.daily.sunset[0]),
      at: Date.now(),
    }
    localStorage.setItem(CACHE_KEY, JSON.stringify(raw))
    return raw
  } catch {
    return null
  }
}

/**
 * Live Lisbon weather. For testing, override via URL: ?phase=night&sky=snow&temp=2
 */
export function useWeather(): Weather {
  const [raw, setRaw] = useState<Raw | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    fetchRaw().then(setRaw)
    const t = setInterval(() => {
      setTick((x) => x + 1)
      fetchRaw().then(setRaw)
    }, 60 * 1000)
    return () => clearInterval(t)
  }, [])

  void tick
  const q = new URLSearchParams(location.search)
  const phase = (q.get('phase') as Phase) || phaseFor(lisbonMinutes(), raw?.sunrise ?? 7 * 60 + 30, raw?.sunset ?? 18 * 60 + 30)
  const sky = (q.get('sky') as Sky) || (raw ? skyFromCode(raw.code) : 'clear')
  const temp = q.has('temp') ? Number(q.get('temp')) : (raw?.temp ?? null)
  return { phase, sky, temp, isNight: phase === 'night' }
}
