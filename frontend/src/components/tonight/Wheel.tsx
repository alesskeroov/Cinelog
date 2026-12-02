import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import type { TonightCandidateDto } from '@/api/types'
import { posterUrl } from '@/lib/tmdbImage'
import { candidateKey } from './wheelMath'

type Props = {
  items: TonightCandidateDto[]
  rotation: number
  spinning: boolean
  reducedMotion: boolean
  onSpin: () => void
  onSettled: () => void
}

const R = 240
const NAME_MAX = 18

const short = (s: string) => (s.length > NAME_MAX ? `${s.slice(0, NAME_MAX - 1)}…` : s)

/** Dilimin SVG yolu: mərkəzdən, yuxarıdan saat əqrəbi istiqamətində [from, to] dərəcə. */
function slicePath(from: number, to: number): string {
  const rad = (d: number) => ((d - 90) * Math.PI) / 180
  const [x0, y0, x1, y1] = [R * Math.cos(rad(from)), R * Math.sin(rad(from)), R * Math.cos(rad(to)), R * Math.sin(rad(to))]
  return `M0 0 L${x0} ${y0} A${R} ${R} 0 ${to - from > 180 ? 1 : 0} 1 ${x1} ${y1}Z`
}

/**
 * Posterli çarx. Bucağı və qalibi valideyn hesablayır (wheelMath); bu komponent yalnız çəkir
 * və CSS keçidi bitəndə onSettled çağırır.
 */
export function Wheel({ items, rotation, spinning, reducedMotion, onSpin, onSettled }: Props) {
  const { t } = useTranslation()
  const uid = useId().replace(/:/g, '')
  const n = items.length
  const step = n > 0 ? 360 / n : 360
  // Dilimin xarici kənarının eni — poster bu enə və radiusa "slice" ilə yerləşir
  const width = 2 * R * Math.sin(((Math.min(step, 179) / 2) * Math.PI) / 180) + 4

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[480px]">
      <svg viewBox="0 0 28 34" aria-hidden className="absolute -top-2.5 left-1/2 z-10 h-[34px] w-7 -translate-x-1/2">
        <path d="M14 34 L1 8 A13 13 0 1 1 27 8 Z" className="fill-foreground" />
        <circle cx="14" cy="11" r="4.5" className="fill-background" />
      </svg>

      <svg viewBox="-250 -250 500 500" role="img" aria-label={t('tonight.wheelLabel', { count: n })}
        data-testid="tonight-wheel"
        className="block size-full drop-shadow-[0_12px_30px_rgba(0,0,0,0.15)]"
        style={{
          transform: `rotate(${rotation}deg)`,
          transition: spinning ? `transform ${reducedMotion ? 0.3 : 4.4}s cubic-bezier(.12,.78,.1,1)` : 'none',
        }}
        onTransitionEnd={e => { if (e.target === e.currentTarget && spinning) onSettled() }}>
        <defs>
          <radialGradient id={`${uid}shade`} cx="0" cy="0" r={R} gradientUnits="userSpaceOnUse">
            <stop offset=".25" stopColor="#000" stopOpacity=".05" />
            <stop offset="1" stopColor="#000" stopOpacity=".55" />
          </radialGradient>
        </defs>
        <circle r={R + 8} className="fill-card stroke-border" />
        {n === 0 && <circle r={R} className="fill-accent" />}
        {items.map((c, i) => {
          const d = n === 1 ? `M${-R} 0 A${R} ${R} 0 1 1 ${R} 0 A${R} ${R} 0 1 1 ${-R} 0Z` : slicePath(i * step, (i + 1) * step)
          const mid = (i + 0.5) * step - 90
          const poster = posterUrl(c.posterPath)
          return (
            <g key={candidateKey(c)}>
              <clipPath id={`${uid}c${i}`}><path d={d} /></clipPath>
              <g clipPath={`url(#${uid}c${i})`}>
                <path d={d} className="fill-muted-foreground/40" />
                {poster && (
                  <g transform={`rotate(${mid})`}>
                    <image href={poster} x={-width / 2} y={-R} width={width} height={R}
                      preserveAspectRatio="xMidYMid slice" transform="rotate(90)" />
                  </g>
                )}
                <path d={d} fill={`url(#${uid}shade)`} />
              </g>
              <path d={d} fill="none" className="stroke-background" strokeWidth={3} />
              <text transform={`rotate(${mid}) translate(${R - 18} 0)`} textAnchor="end" dominantBaseline="middle"
                fill="#fff" fontSize={14} fontWeight={600} style={{ paintOrder: 'stroke', stroke: '#0008', strokeWidth: 3 }}>
                {short(c.name)}
              </text>
            </g>
          )
        })}
      </svg>

      <button type="button" onClick={onSpin} disabled={spinning || n < 2}
        className="absolute inset-0 z-10 m-auto grid aspect-square w-[22%] place-items-center rounded-full bg-brand text-[15px] font-semibold text-brand-foreground shadow-[0_0_0_6px_var(--background),0_6px_18px_rgba(0,0,0,0.18)] transition-transform hover:scale-105 disabled:opacity-55 disabled:hover:scale-100">
        {t('tonight.spin')}
      </button>
    </div>
  )
}
