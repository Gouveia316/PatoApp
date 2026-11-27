import type { ReactNode } from 'react'
import type { Phase, Sky, Weather } from '../lib/weather'

const SKIES: Record<Phase, [string, string]> = {
  dawn: ['#FFB59A', '#FFE6C9'],
  morning: ['#7CCBFA', '#D8F1FF'],
  afternoon: ['#5DB8F2', '#BFE6FF'],
  sunset: ['#F26A6C', '#FFC57A'],
  night: ['#141A45', '#3A3F7A'],
}

// deterministic pseudo-random positions
const rnd = (i: number, s = 1) => {
  const x = Math.sin(i * 12.9898 * s) * 43758.5453
  return x - Math.floor(x)
}

const WIN = { x: 120, y: 26, w: 120, h: 104 }

function SkyView({ phase, sky }: { phase: Phase; sky: Sky }) {
  const [top, bottom] = SKIES[phase]
  const grey = sky === 'rain' || sky === 'storm' || sky === 'snow'
  const cloudFill = grey ? (phase === 'night' ? '#5A607E' : '#B9C1CF') : phase === 'night' ? '#4A5088' : '#FFFFFF'
  const showSun = phase !== 'night' && !grey
  const sunPos: Record<Phase, [number, number, string]> = {
    dawn: [WIN.x + 30, WIN.y + 92, '#FFC86B'],
    morning: [WIN.x + 34, WIN.y + 32, '#FFE066'],
    afternoon: [WIN.x + 86, WIN.y + 26, '#FFE066'],
    sunset: [WIN.x + 70, WIN.y + 96, '#FF8A3C'],
    night: [0, 0, ''],
  }
  const [sx, sy, sc] = sunPos[phase]
  const cloudy = sky !== 'clear'

  return (
    <g clipPath="url(#win-clip)">
      <defs>
        <linearGradient id={`sky-${phase}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={grey ? mix(top, '#8A93A6') : top} />
          <stop offset="1" stopColor={grey ? mix(bottom, '#AEB6C4') : bottom} />
        </linearGradient>
      </defs>
      <rect x={WIN.x} y={WIN.y} width={WIN.w} height={WIN.h} fill={`url(#sky-${phase})`} />

      {phase === 'night' && (
        <g>
          {Array.from({ length: 18 }, (_, i) => (
            <circle
              key={i}
              className="twinkle"
              style={{ animationDelay: `${rnd(i) * 3}s` }}
              cx={WIN.x + rnd(i, 2) * WIN.w}
              cy={WIN.y + rnd(i, 3) * WIN.h * 0.7}
              r={rnd(i, 4) * 1.3 + 0.6}
              fill="#FFF8D6"
              opacity={grey ? 0.2 : 1}
            />
          ))}
          <circle cx={WIN.x + 88} cy={WIN.y + 28} r="13" fill="#FFF3C4" opacity={grey ? 0.4 : 1} />
          <circle cx={WIN.x + 94} cy={WIN.y + 24} r="11" fill={SKIES.night[0]} opacity={grey ? 0.4 : 1} />
        </g>
      )}

      {showSun && (
        <g>
          <circle cx={sx} cy={sy} r="22" fill={sc} opacity=".25" />
          <circle cx={sx} cy={sy} r="14" fill={sc} />
        </g>
      )}

      {/* horizon: rooftops of Lisbon */}
      <g fill={phase === 'night' ? '#262B5A' : phase === 'sunset' ? '#C4555A' : '#E8A48A'} opacity=".85">
        <path d={`M${WIN.x} ${WIN.y + WIN.h} L${WIN.x} ${WIN.y + 88} L${WIN.x + 14} ${WIN.y + 80} L${WIN.x + 28} ${WIN.y + 88} L${WIN.x + 28} ${WIN.y + 78} L${WIN.x + 46} ${WIN.y + 78} L${WIN.x + 46} ${WIN.y + 86} L${WIN.x + 60} ${WIN.y + 74} L${WIN.x + 74} ${WIN.y + 86} L${WIN.x + 82} ${WIN.y + 82} L${WIN.x + 82} ${WIN.y + 70} L${WIN.x + 88} ${WIN.y + 66} L${WIN.x + 94} ${WIN.y + 70} L${WIN.x + 94} ${WIN.y + 84} L${WIN.x + 108} ${WIN.y + 78} L${WIN.x + WIN.w} ${WIN.y + 86} L${WIN.x + WIN.w} ${WIN.y + WIN.h} Z`} />
      </g>
      {phase === 'night' && (
        <g fill="#FFD57A">
          {[[18, 92], [36, 86], [52, 90], [88, 78], [100, 92], [112, 90]].map(([x, y], i) => (
            <rect key={i} x={WIN.x + x} y={WIN.y + y} width="3" height="4" rx="0.5" />
          ))}
        </g>
      )}

      {cloudy && sky !== 'fog' && (
        <g fill={cloudFill} className="cloud-drift">
          <Cloud x={WIN.x + 22} y={WIN.y + 30} s={1} />
          <Cloud x={WIN.x + 82} y={WIN.y + 46} s={0.8} />
          {grey && <Cloud x={WIN.x + 50} y={WIN.y + 18} s={1.2} />}
          {grey && <Cloud x={WIN.x + 108} y={WIN.y + 20} s={1} />}
        </g>
      )}

      {(sky === 'rain' || sky === 'storm') && (
        <g stroke="#CFE6FF" strokeWidth="1.4" strokeLinecap="round" opacity=".9">
          {Array.from({ length: 26 }, (_, i) => {
            const x = WIN.x + rnd(i, 5) * (WIN.w + 20)
            const y = WIN.y + rnd(i, 6) * WIN.h
            return (
              <line key={i} className="rain-line" style={{ animationDelay: `${rnd(i, 7) * 0.7}s` }} x1={x} y1={y} x2={x - 3} y2={y + 9} />
            )
          })}
        </g>
      )}

      {sky === 'storm' && <rect className="flash" x={WIN.x} y={WIN.y} width={WIN.w} height={WIN.h} fill="#FFFFFF" />}
      {sky === 'storm' && (
        <path className="flash" d={`M${WIN.x + 70} ${WIN.y + 30} l-10 22 h8 l-6 20 l18 -28 h-9 l7 -14 z`} fill="#FFF3A0" />
      )}

      {sky === 'snow' && (
        <g fill="#FFFFFF">
          {Array.from({ length: 24 }, (_, i) => (
            <circle
              key={i}
              className="snowflake"
              style={{ animationDelay: `${rnd(i, 8) * 4}s`, animationDuration: `${3 + rnd(i, 9) * 3}s` }}
              cx={WIN.x + rnd(i, 10) * WIN.w}
              cy={WIN.y - 6}
              r={1.2 + rnd(i, 11) * 1.6}
            />
          ))}
        </g>
      )}

      {sky === 'fog' && (
        <g fill="#FFFFFF" className="fog">
          <rect x={WIN.x - 20} y={WIN.y + 40} width={WIN.w + 40} height="16" rx="8" opacity=".55" />
          <rect x={WIN.x - 10} y={WIN.y + 64} width={WIN.w + 30} height="18" rx="9" opacity=".65" />
          <rect x={WIN.x - 30} y={WIN.y + 86} width={WIN.w + 40} height="20" rx="10" opacity=".7" />
        </g>
      )}
    </g>
  )
}

function Cloud({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx="0" cy="0" r="9" />
      <circle cx="11" cy="-5" r="11" />
      <circle cx="23" cy="0" r="8" />
      <rect x="-6" y="0" width="34" height="8" rx="4" />
    </g>
  )
}

function mix(a: string, b: string) {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  const [x, y] = [p(a), p(b)]
  return '#' + x.map((v, i) => Math.round((v + y[i]) / 2).toString(16).padStart(2, '0')).join('')
}

/* ───────────── Furniture ───────────── */

const FURNITURE: Record<string, (night: boolean) => ReactNode> = {
  room_frame: () => (
    <g transform="translate(28 40)">
      <rect width="52" height="44" rx="4" fill="#C98B5E" />
      <rect x="5" y="5" width="42" height="34" rx="2" fill="#FEC6A3" />
      <circle cx="18" cy="24" r="8" fill="#FFD93B" />
      <circle cx="34" cy="24" r="8" fill="#FFD93B" />
      <path d="M26 12 q-3 -4 -6 0 q0 3 6 7 q6 -4 6 -7 q-3 -4 -6 0z" fill="#F26A6C" />
      <path d="M15 27 l4 1 l-4 1z M37 27 l-4 1 l4 1z" fill="#FF9A1F" />
    </g>
  ),
  room_clock: () => (
    <g transform="translate(310 46)">
      <circle r="17" fill="#FFFFFF" stroke="#EC8366" strokeWidth="4" />
      <line x1="0" y1="0" x2="0" y2="-10" stroke="#2B2321" strokeWidth="2.5" strokeLinecap="round" className="clock-hand" />
      <line x1="0" y1="0" x2="7" y2="0" stroke="#2B2321" strokeWidth="2.5" strokeLinecap="round" />
      <circle r="2" fill="#2B2321" />
    </g>
  ),
  room_shelf: () => (
    <g transform="translate(262 92)">
      <rect y="30" width="78" height="6" rx="2" fill="#B5754A" />
      <rect x="6" y="6" width="9" height="24" fill="#EC8366" />
      <rect x="16" y="10" width="8" height="20" fill="#2A9D8F" />
      <rect x="25" y="4" width="10" height="26" fill="#FEC6A3" />
      <rect x="37" y="12" width="7" height="18" transform="rotate(12 40 30)" fill="#F26A6C" />
      <circle cx="62" cy="22" r="8" fill="#7BC47F" />
      <rect x="56" y="22" width="12" height="8" rx="2" fill="#F3C4BE" />
    </g>
  ),
  room_lights: (night) => (
    <g>
      <path d="M0 10 Q90 34 180 12 Q270 34 360 10" stroke="#6B5A55" strokeWidth="1.5" fill="none" />
      {Array.from({ length: 14 }, (_, i) => {
        const x = 12 + i * 25.5
        const half = x < 180 ? x / 180 : (x - 180) / 180
        const y = 11 + Math.sin(half * Math.PI) * 20
        const fill = ['#FFD93B', '#F26A6C', '#FEC6A3', '#8FD3FF'][i % 4]
        return (
          <g key={i}>
            {night && <circle cx={x} cy={y + 4} r="9" fill={fill} opacity=".35" className="twinkle" style={{ animationDelay: `${i * 0.3}s` }} />}
            <ellipse cx={x} cy={y + 4} rx="3" ry="4.5" fill={fill} />
          </g>
        )
      })}
    </g>
  ),
  room_lamp: (night) => (
    <g transform="translate(22 96)">
      {night && <ellipse cx="22" cy="20" rx="70" ry="80" fill="url(#lamp-glow)" />}
      <rect x="20" y="22" width="4" height="96" fill="#6B5A55" />
      <ellipse cx="22" cy="118" rx="16" ry="4" fill="#6B5A55" />
      <path d="M4 22 L12 0 H32 L40 22 Z" fill={night ? '#FFE7A8' : '#FEC6A3'} />
    </g>
  ),
  room_plant: () => (
    <g transform="translate(296 150)">
      <path d="M20 12 Q2 -4 4 -24 Q18 -10 22 8 Z" fill="#5FAE6A" />
      <path d="M24 10 Q30 -18 48 -22 Q44 0 28 14 Z" fill="#7BC47F" />
      <path d="M22 12 Q14 -30 26 -40 Q34 -20 26 12 Z" fill="#4E9A5A" />
      <path d="M8 12 H44 L40 56 H12 Z" fill="#EC8366" />
      <rect x="6" y="10" width="40" height="8" rx="3" fill="#D9694D" />
    </g>
  ),
  room_bed: () => (
    <g transform="translate(26 196)">
      <ellipse cx="44" cy="30" rx="46" ry="14" fill="#C98B5E" />
      <ellipse cx="44" cy="22" rx="42" ry="12" fill="#F3C4BE" />
      <ellipse cx="22" cy="18" rx="14" ry="7" fill="#FFFFFF" />
      <path d="M2 24 Q44 48 86 24 L86 32 Q44 56 2 32 Z" fill="#B5754A" />
    </g>
  ),
  room_rug: () => <ellipse cx="180" cy="246" rx="92" ry="20" fill="#FEC6A3" stroke="#F3C4BE" strokeWidth="6" strokeDasharray="2 8" />,
  room_pond: () => (
    <g transform="translate(270 236)">
      <ellipse cx="40" cy="14" rx="44" ry="14" fill="#9FD8F0" stroke="#D2C4B8" strokeWidth="5" />
      <ellipse cx="30" cy="11" rx="12" ry="3" fill="#FFFFFF" opacity=".6" />
    </g>
  ),
  room_ducky: () => (
    <g transform="translate(110 236)">
      <ellipse cx="10" cy="10" rx="11" ry="7" fill="#FFD93B" />
      <circle cx="16" cy="1" r="6" fill="#FFD93B" />
      <path d="M21 1 l6 1.5 l-6 1.5 z" fill="#FF9A1F" />
      <circle cx="17" cy="-1" r="1.2" fill="#3B2416" />
    </g>
  ),
}

const ORDER = ['room_frame', 'room_clock', 'room_shelf', 'room_lamp', 'room_plant', 'room_rug', 'room_bed', 'room_pond', 'room_ducky', 'room_lights']

type Props = { weather: Weather; items: string[]; children?: ReactNode; className?: string }

export function Room({ weather, items, children, className = '' }: Props) {
  const { phase, sky, temp, isNight } = weather
  const has = (id: string) => items.includes(id)
  const cold = temp !== null && temp < 8
  const hot = temp !== null && temp > 28

  return (
    <div className={`relative w-full overflow-hidden rounded-[28px] ${className}`} style={{ aspectRatio: '360 / 280' }}>
      <svg viewBox="0 0 360 280" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice">
        <defs>
          <clipPath id="win-clip">
            <rect x={WIN.x} y={WIN.y} width={WIN.w} height={WIN.h} rx="6" />
          </clipPath>
          <pattern id="hearts" width="28" height="28" patternUnits="userSpaceOnUse">
            <rect width="28" height="28" fill="#F9D9D2" />
            <path d="M14 18 l-5 -5 q-2 -3 1 -4.5 q2.5 -1 4 1.5 q1.5 -2.5 4 -1.5 q3 1.5 1 4.5 z" fill="#F3C4BE" />
          </pattern>
          <pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <rect width="22" height="22" fill="#F8EBE2" />
            <circle cx="11" cy="11" r="1.8" fill="#F3D9CB" />
          </pattern>
          <radialGradient id="lamp-glow">
            <stop offset="0" stopColor="#FFD98A" stopOpacity=".55" />
            <stop offset="1" stopColor="#FFD98A" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* wall */}
        <rect width="360" height="196" fill={has('room_wallpaper') ? 'url(#hearts)' : 'url(#dots)'} />
        {/* floor */}
        <rect y="196" width="360" height="84" fill="#E9B98F" />
        {[214, 236, 258].map((y) => (
          <line key={y} x1="0" y1={y} x2="360" y2={y} stroke="#DCA77B" strokeWidth="1.5" />
        ))}
        {[40, 120, 200, 280, 80, 160, 240, 320].map((x, i) => (
          <line key={i} x1={x} y1={i < 4 ? 196 : 214} x2={x} y2={i < 4 ? 214 : 236} stroke="#DCA77B" strokeWidth="1.5" />
        ))}
        <rect y="190" width="360" height="8" fill="#FFFFFF" opacity=".8" />

        {/* window */}
        <rect x={WIN.x - 8} y={WIN.y - 8} width={WIN.w + 16} height={WIN.h + 16} rx="10" fill="#FFFFFF" />
        <SkyView phase={phase} sky={sky} />
        <g stroke="#FFFFFF" strokeWidth="5">
          <line x1={WIN.x + WIN.w / 2} y1={WIN.y} x2={WIN.x + WIN.w / 2} y2={WIN.y + WIN.h} />
          <line x1={WIN.x} y1={WIN.y + WIN.h / 2} x2={WIN.x + WIN.w} y2={WIN.y + WIN.h / 2} />
        </g>
        {cold && (
          <g fill="#FFFFFF" opacity=".7">
            <path d={`M${WIN.x} ${WIN.y} h26 q-14 6 -26 22 z`} />
            <path d={`M${WIN.x + WIN.w} ${WIN.y + WIN.h} h-30 q16 -6 30 -24 z`} />
          </g>
        )}
        <rect x={WIN.x - 14} y={WIN.y + WIN.h + 4} width={WIN.w + 28} height="9" rx="4" fill="#F3E3D7" />
        {sky === 'snow' && <rect x={WIN.x - 12} y={WIN.y + WIN.h + 1} width={WIN.w + 24} height="5" rx="2.5" fill="#FFFFFF" />}
        {/* curtains */}
        <path d={`M${WIN.x - 26} ${WIN.y - 14} h30 q-12 60 -4 ${WIN.h + 26} h-26 z`} fill="#EC8366" />
        <path d={`M${WIN.x + WIN.w + 26} ${WIN.y - 14} h-30 q12 60 4 ${WIN.h + 26} h26 z`} fill="#EC8366" />
        <path d={`M${WIN.x - 14} ${WIN.y - 10} q-4 50 0 ${WIN.h + 14} M${WIN.x + WIN.w + 14} ${WIN.y - 10} q4 50 0 ${WIN.h + 14}`} stroke="#D9694D" strokeWidth="2" fill="none" opacity=".6" />
        <rect x={WIN.x - 30} y={WIN.y - 18} width={WIN.w + 60} height="7" rx="3.5" fill="#B5754A" />


        {ORDER.filter((id) => id !== 'room_lights' && has(id)).map((id) => (
          <g key={id}>{FURNITURE[id](isNight)}</g>
        ))}
      </svg>

      {/* the duck lives here */}
      <div className="absolute bottom-[4%] left-1/2 w-[31%] -translate-x-1/2">{children}</div>

      {/* lighting overlays */}
      <svg viewBox="0 0 360 280" className="pointer-events-none absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice">
        {isNight && <rect width="360" height="280" fill="#141A45" opacity={has('room_lamp') || has('room_lights') ? 0.28 : 0.4} />}
        {phase === 'sunset' && <rect width="360" height="280" fill="#FF7A45" opacity=".12" />}
        {phase === 'dawn' && <rect width="360" height="280" fill="#FF9AA8" opacity=".08" />}
        {(sky === 'rain' || sky === 'storm') && <rect width="360" height="280" fill="#46506E" opacity=".1" />}
        {sky === 'storm' && <rect className="flash" width="360" height="280" fill="#FFFFFF" />}
        {cold && <rect width="360" height="280" fill="#7FB2FF" opacity=".16" />}
        {hot && <rect width="360" height="280" fill="#FF9A3C" opacity=".13" />}
        {has('room_lights') && FURNITURE.room_lights(isNight)}
        {isNight && has('room_lamp') && <ellipse cx="44" cy="116" rx="90" ry="100" fill="url(#lamp-glow)" />}
      </svg>
    </div>
  )
}
