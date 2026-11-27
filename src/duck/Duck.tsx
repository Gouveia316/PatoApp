import type { ReactNode } from 'react'

export type Mood = 'happy' | 'proud' | 'encouraging' | 'talking' | 'sleepy' | 'sad'
export type Outfit = { hat?: string; glasses?: string; neck?: string }

const C = {
  body: '#FFD93B',
  shade: '#F6C324',
  belly: '#FFE98C',
  wing: '#FFCB2B',
  beak: '#FF9A1F',
  beakDark: '#EE7C0E',
  mouth: '#A8321C',
  tongue: '#F26A6C',
  cheek: '#FF8C78',
  eye: '#3B2416',
  brow: '#E3A60A',
  tear: '#8FD3FF',
}

type Props = {
  mood?: Mood
  outfit?: Outfit
  size?: number | string
  className?: string
  onClick?: () => void
  /** disable idle animations (e.g. small icons) */
  still?: boolean
}

export function Duck({ mood = 'happy', outfit = {}, size = 160, className = '', onClick, still }: Props) {
  return (
    <svg
      viewBox="0 -14 200 254"
      width={size}
      className={`duck ${still ? '' : `duck-anim duck-${mood}`} ${className}`}
      onClick={onClick}
      role="img"
      aria-label={`Duck feeling ${mood}`}
    >
      <ellipse cx="100" cy="230" rx="58" ry="6" fill="#000" opacity="0.08" className="duck-shadow" />
      <g className="duck-bob">
        {/* feet */}
        <path d="M78 198 L74 212 Q60 218 56 222 Q54 227 61 227 L92 227 Q98 227 95 222 Q90 216 86 212 L84 198 Z" fill={C.beak} />
        <path d="M122 198 L126 212 Q140 218 144 222 Q146 227 139 227 L108 227 Q102 227 105 222 Q110 216 114 212 L116 198 Z" fill={C.beak} />
        {/* tail */}
        <path d="M148 150 Q170 140 170 118 Q182 142 166 162 Z" fill={C.shade} />
        {/* body */}
        <ellipse cx="100" cy="163" rx="58" ry="50" fill={C.body} />
        <ellipse cx="100" cy="174" rx="34" ry="36" fill={C.belly} />
        <path d="M56 140 Q52 132 62 126" stroke="#fff" strokeOpacity=".5" strokeWidth="5" fill="none" strokeLinecap="round" />
        {/* wings */}
        <path d="M46 146 Q34 170 50 190 Q66 184 64 156 Q58 142 46 146 Z" fill={C.wing} className="wing-left" />
        <path d="M154 146 Q166 170 150 190 Q134 184 136 156 Q142 142 154 146 Z" fill={C.wing} className="wing-right" />
        {/* head */}
        <g className="duck-head">
          <path d="M92 38 Q84 16 98 10 Q100 24 101 36 Z" fill={C.body} />
          <path d="M100 36 Q104 12 120 12 Q114 28 107 38 Z" fill={C.shade} />
          <path d="M90 40 Q72 28 78 18 Q88 30 95 38 Z" fill={C.shade} />
          <ellipse cx="100" cy="88" rx="60" ry="55" fill={C.body} />
          <path d="M58 70 Q62 50 80 42" stroke="#fff" strokeOpacity=".55" strokeWidth="6" fill="none" strokeLinecap="round" />
          <circle cx="56" cy="84" r="3" fill="#fff" opacity=".5" />
          <ellipse cx="62" cy="110" rx="13" ry="10" fill={C.cheek} opacity={mood === 'sad' ? 0.45 : 0.75} />
          <ellipse cx="138" cy="110" rx="13" ry="10" fill={C.cheek} opacity={mood === 'sad' ? 0.45 : 0.75} />
          <Face mood={mood} />
          <Glasses id={outfit.glasses} />
          <Hat id={outfit.hat} />
        </g>
        <Neck id={outfit.neck} />
        <Extras mood={mood} />
      </g>
    </svg>
  )
}

/* ───────────── Face ───────────── */

function OpenEyes({ big = false }: { big?: boolean }) {
  const ry = big ? 20 : 17
  const pr = big ? 13 : 11
  return (
    <g className="duck-eyes">
      {[76, 124].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="86" rx={big ? 17 : 15} ry={ry} fill="#fff" />
          <ellipse cx={x + 2} cy={big ? 91 : 89} rx={pr - 1} ry={pr} fill={C.eye} />
          <circle cx={x + 6} cy={big ? 85 : 84} r={big ? 5.5 : 4} fill="#fff" />
          <circle cx={x - 2} cy={big ? 97 : 94} r={big ? 2.6 : 1.8} fill="#fff" />
        </g>
      ))}
    </g>
  )
}

function Face({ mood }: { mood: Mood }) {
  let eyes: ReactNode
  let brows: ReactNode
  let mouth: ReactNode

  const upperBeak = <path d="M77 102 Q100 84 123 102 Q113 111 100 111 Q87 111 77 102 Z" fill={C.beak} />
  const nostrils = (
    <g fill={C.beakDark}>
      <circle cx="94" cy="98" r="1.6" />
      <circle cx="106" cy="98" r="1.6" />
    </g>
  )
  const openMouth = (
    <g className="duck-mouth">
      <path d="M81 104 Q100 146 119 104 Q100 112 81 104 Z" fill={C.mouth} stroke={C.beak} strokeWidth="4" strokeLinejoin="round" />
      <ellipse cx="100" cy="127" rx="10" ry="6" fill={C.tongue} />
    </g>
  )
  const smallSmile = <path d="M88 106 Q100 118 112 106 Q100 110 88 106 Z" fill={C.beakDark} />

  switch (mood) {
    case 'proud':
      eyes = (
        <g stroke={C.eye} strokeWidth="5" fill="none" strokeLinecap="round">
          <path d="M63 90 Q76 74 89 90" />
          <path d="M111 90 Q124 74 137 90" />
        </g>
      )
      brows = null
      mouth = openMouth
      break
    case 'sleepy':
      eyes = (
        <g stroke={C.eye} strokeWidth="4.5" fill="none" strokeLinecap="round">
          <path d="M64 88 Q76 97 88 88" />
          <path d="M112 88 Q124 97 136 88" />
        </g>
      )
      brows = null
      mouth = <ellipse cx="100" cy="109" rx="5" ry="4" fill={C.mouth} className="duck-snore" />
      break
    case 'sad':
      eyes = <OpenEyes big />
      brows = (
        <g stroke={C.brow} strokeWidth="4" fill="none" strokeLinecap="round">
          <path d="M60 70 Q72 68 84 59" />
          <path d="M140 70 Q128 68 116 59" />
        </g>
      )
      mouth = <path d="M90 113 Q100 106 110 113 Q100 111 90 113 Z" fill={C.beakDark} stroke={C.beakDark} strokeWidth="2" strokeLinejoin="round" />
      break
    case 'encouraging':
      eyes = <OpenEyes />
      brows = (
        <g stroke={C.brow} strokeWidth="4" fill="none" strokeLinecap="round">
          <path d="M64 61 Q76 53 88 59" />
          <path d="M112 59 Q124 53 136 61" />
        </g>
      )
      mouth = smallSmile
      break
    default: // happy, talking
      eyes = <OpenEyes />
      brows = (
        <g stroke={C.brow} strokeWidth="4" fill="none" strokeLinecap="round">
          <path d="M64 64 Q76 57 88 63" />
          <path d="M112 63 Q124 57 136 64" />
        </g>
      )
      mouth = openMouth
  }

  return (
    <g>
      {eyes}
      {brows}
      {mouth}
      {upperBeak}
      {nostrils}
    </g>
  )
}

function Extras({ mood }: { mood: Mood }) {
  if (mood === 'sad')
    return (
      <g>
        <path className="tear tear-1" d="M66 102 Q62 110 66 114 Q70 110 66 102 Z" fill={C.tear} />
        <path className="tear tear-2" d="M134 102 Q130 110 134 114 Q138 110 134 102 Z" fill={C.tear} />
        <g className="rain-cloud">
          <g fill="#B8C4D6">
            <circle cx="150" cy="-2" r="10" />
            <circle cx="163" cy="-6" r="12" />
            <circle cx="176" cy="-1" r="9" />
            <rect x="140" y="-2" width="44" height="10" rx="5" />
          </g>
          <g stroke={C.tear} strokeWidth="2.5" strokeLinecap="round">
            <line className="drop d1" x1="150" y1="12" x2="148" y2="18" />
            <line className="drop d2" x1="162" y1="12" x2="160" y2="18" />
            <line className="drop d3" x1="174" y1="12" x2="172" y2="18" />
          </g>
        </g>
      </g>
    )
  if (mood === 'sleepy')
    return (
      <g fill="#8C7BB8" fontFamily="Nunito" fontWeight="900">
        <text className="zzz z1" x="150" y="40" fontSize="18">z</text>
        <text className="zzz z2" x="162" y="24" fontSize="22">z</text>
        <text className="zzz z3" x="176" y="6" fontSize="26">Z</text>
      </g>
    )
  if (mood === 'proud' || mood === 'encouraging')
    return (
      <g fill="#FFC93C">
        <path className="sparkle s1" d="M28 60 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4 z" />
        <path className="sparkle s2" d="M172 40 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3 z" />
        {mood === 'proud' && <path className="sparkle s3" d="M178 120 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3 z" />}
      </g>
    )
  return null
}

/* ───────────── Outfit ───────────── */

export function Hat({ id }: { id?: string }) {
  switch (id) {
    case 'hat_party':
      return (
        <g transform="rotate(-14 100 40)">
          <path d="M100 -6 L78 44 Q100 52 122 44 Z" fill="#F26A6C" />
          <path d="M89 20 L111 20 M84 32 L116 32" stroke="#FEC6A3" strokeWidth="5" />
          <circle cx="100" cy="-6" r="7" fill="#F8EBE2" />
        </g>
      )
    case 'hat_beanie':
      return (
        <g>
          <path d="M46 54 Q46 12 100 10 Q154 12 154 54 Z" fill="#EC8366" />
          <path d="M70 18 L70 50 M86 12 L86 50 M100 10 L100 50 M114 12 L114 50 M130 18 L130 50" stroke="#D9694D" strokeWidth="3" />
          <rect x="42" y="44" width="116" height="16" rx="8" fill="#D9694D" />
          <circle cx="100" cy="6" r="11" fill="#F8EBE2" />
        </g>
      )
    case 'hat_flower':
      return (
        <g transform="translate(134 44)">
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx="0" cy="-11" rx="8" ry="11" fill="#F3C4BE" transform={`rotate(${a})`} />
          ))}
          <circle r="7" fill="#FF9A1F" />
          <path d="M-14 12 Q-22 18 -26 14 Q-20 8 -14 12 Z" fill="#7BC47F" />
        </g>
      )
    case 'hat_cowboy':
      return (
        <g>
          <path d="M66 44 Q66 4 100 8 Q134 4 134 44 Z" fill="#B5754A" />
          <path d="M100 8 L100 22" stroke="#8C5530" strokeWidth="4" strokeLinecap="round" />
          <rect x="66" y="34" width="68" height="9" fill="#6B3E22" />
          <path d="M28 46 Q100 26 172 46 Q172 58 156 52 Q100 40 44 52 Q28 58 28 46 Z" fill="#A0643C" />
        </g>
      )
    case 'hat_top':
      return (
        <g transform="rotate(8 100 40)">
          <rect x="72" y="-10" width="56" height="50" rx="4" fill="#2B2321" />
          <rect x="72" y="26" width="56" height="9" fill="#F26A6C" />
          <ellipse cx="100" cy="41" rx="46" ry="8" fill="#2B2321" />
        </g>
      )
    case 'hat_crown':
      return (
        <g>
          <path d="M66 50 L60 16 L82 32 L100 6 L118 32 L140 16 L134 50 Z" fill="#FFC93C" stroke="#E0A800" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="100" cy="36" r="5" fill="#F26A6C" />
          <circle cx="80" cy="40" r="3.5" fill="#2A9D8F" />
          <circle cx="120" cy="40" r="3.5" fill="#2A9D8F" />
          <circle cx="100" cy="2" r="3.5" fill="#F8EBE2" />
        </g>
      )
  }
  return null
}

export function Glasses({ id }: { id?: string }) {
  switch (id) {
    case 'glasses_round':
      return (
        <g stroke="#2B2321" strokeWidth="3.5" fill="#fff" fillOpacity=".15">
          <circle cx="76" cy="87" r="20" />
          <circle cx="124" cy="87" r="20" />
          <path d="M96 84 Q100 80 104 84" fill="none" />
        </g>
      )
    case 'glasses_sun':
      return (
        <g>
          <path d="M54 76 H96 Q98 102 78 104 Q56 104 54 76 Z" fill="#2B2321" />
          <path d="M104 76 H146 Q144 104 122 104 Q102 102 104 76 Z" fill="#2B2321" />
          <path d="M94 79 H106" stroke="#2B2321" strokeWidth="4" />
          <path d="M62 82 L72 82 M112 82 L122 82" stroke="#fff" strokeOpacity=".5" strokeWidth="3" strokeLinecap="round" />
        </g>
      )
    case 'glasses_heart':
      return (
        <g fill="#F26A6C" fillOpacity=".9" stroke="#D9484B" strokeWidth="2">
          <path d="M76 106 L58 88 Q50 76 62 70 Q72 66 76 76 Q80 66 90 70 Q102 76 94 88 Z" />
          <path d="M124 106 L106 88 Q98 76 110 70 Q120 66 124 76 Q128 66 138 70 Q150 76 142 88 Z" />
          <path d="M94 82 H106" fill="none" />
        </g>
      )
  }
  return null
}

export function Neck({ id }: { id?: string }) {
  switch (id) {
    case 'neck_bow':
      return (
        <g transform="translate(100 148)">
          <path d="M0 0 L-22 -12 Q-26 0 -22 12 Z" fill="#F26A6C" />
          <path d="M0 0 L22 -12 Q26 0 22 12 Z" fill="#F26A6C" />
          <rect x="-6" y="-7" width="12" height="14" rx="4" fill="#D9484B" />
        </g>
      )
    case 'neck_scarf':
      return (
        <g>
          <path d="M52 130 Q100 152 148 130 L150 144 Q100 166 50 144 Z" fill="#EC8366" />
          <path d="M120 146 L128 186 L112 188 L108 150 Z" fill="#EC8366" />
          <path d="M70 140 L72 152 M90 145 L91 157 M110 145 L109 157 M130 140 L128 152 M112 168 L126 166" stroke="#FEC6A3" strokeWidth="4" />
        </g>
      )
    case 'neck_bandana':
      return (
        <g>
          <path d="M56 134 Q100 148 144 134 L100 176 Z" fill="#2A9D8F" />
          <g fill="#F8EBE2">
            <circle cx="88" cy="146" r="3" />
            <circle cx="112" cy="146" r="3" />
            <circle cx="100" cy="160" r="3" />
          </g>
        </g>
      )
    case 'neck_pearls':
      return (
        <g fill="#FFFDF8" stroke="#E8D9CC" strokeWidth="1">
          {Array.from({ length: 11 }, (_, i) => {
            const t = i / 10
            const x = 62 + t * 76
            const y = 140 + Math.sin(t * Math.PI) * 12
            return <circle key={i} cx={x} cy={y} r={i === 5 ? 6 : 4.5} />
          })}
        </g>
      )
  }
  return null
}
