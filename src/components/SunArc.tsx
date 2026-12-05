import { fmt } from '../lib/data'
import { relative } from '../lib/clock'
import { skyPhase, sunTimes } from '../lib/sun'

const W = 640
const H = 260
const X0 = 48
const X1 = W - 48
const BASE = 188
const PEAK = 138

// Height of the arc at a fraction t of the way from sunrise to sunset.
const point = (t: number) => ({ x: X0 + (X1 - X0) * t, y: BASE - PEAK * Math.sin(Math.PI * t) })

function pathBetween(a: number, b: number) {
  const steps = 64
  let d = ''
  for (let i = 0; i <= steps; i++) {
    const p = point(a + ((b - a) * i) / steps)
    d += `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`
  }
  return d
}

const LABEL: Record<string, string> = { night: 'Night', dawn: 'Sunrise', day: 'Daylight', dusk: 'Sunset' }

/** The sun's path over Dar es Salaam today, with the sun placed at the current time. */
export function SunArc({ minutes, date }: { minutes: number; date: Date }) {
  const sun = sunTimes(date)
  const phase = skyPhase(minutes, sun)
  const up = minutes >= sun.sunrise && minutes <= sun.sunset
  const t = Math.min(1, Math.max(0, (minutes - sun.sunrise) / (sun.sunset - sun.sunrise)))
  const dayLength = sun.sunset - sun.sunrise

  // At night the moon travels the same arc from sunset to the next sunrise.
  const nightLen = 1440 - dayLength
  const sinceSet = (minutes - sun.sunset + 1440) % 1440
  const moonT = Math.min(1, Math.max(0, sinceSet / nightLen))
  const body = up ? point(t) : point(moonT)

  const caption = up
    ? minutes < sun.noon
      ? `${relative(sun.noon - minutes)} until solar noon`
      : `${relative(sun.sunset - minutes)} of daylight left`
    : minutes < sun.sunrise
      ? `Sunrise in ${relative(sun.sunrise - minutes)}`
      : `Sunrise tomorrow at ${fmt(sun.sunrise)}`

  return (
    <div className={`sun sky-${phase}`}>
      <div className="sun-head">
        <span className="sun-phase">{LABEL[phase]}</span>
        <span className="sun-caption">{caption}</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="sun-svg" role="img" aria-label={`${LABEL[phase]}. Sunrise ${fmt(sun.sunrise)}, sunset ${fmt(sun.sunset)}. ${caption}.`}>
        <defs>
          <linearGradient id="sun-trail" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="var(--sun-trail-a)" />
            <stop offset="1" stopColor="var(--sun-trail-b)" />
          </linearGradient>
          <radialGradient id="sun-glow">
            <stop offset="0" stopColor="var(--sun-core)" stopOpacity="0.55" />
            <stop offset="1" stopColor="var(--sun-core)" stopOpacity="0" />
          </radialGradient>
          <mask id="moon-mask">
            <circle r="11" fill="#fff" />
            <circle r="9.5" cx="5" cy="-3" fill="#000" />
          </mask>
          <linearGradient id="sun-ground" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="var(--sun-ground)" stopOpacity="0.5" />
            <stop offset="1" stopColor="var(--sun-ground)" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* full path, then the part already travelled */}
        <path d={pathBetween(0, 1)} className="sun-path" />
        {up && t > 0 && <path d={pathBetween(0, t)} className="sun-done" />}

        {/* horizon and ground */}
        <rect x="0" y={BASE} width={W} height={H - BASE} fill="url(#sun-ground)" />
        <line x1="16" x2={W - 16} y1={BASE} y2={BASE} className="sun-horizon" />

        {/* solar noon */}
        <line x1={W / 2} x2={W / 2} y1={BASE - PEAK - 8} y2={BASE - PEAK + 2} className="sun-tick" />
        <text x={W / 2} y={BASE - PEAK - 18} textAnchor="middle" className="sun-label">
          Noon {fmt(sun.noon)}
        </text>

        {/* sunrise and sunset markers */}
        <circle cx={X0} cy={BASE} r="3.5" className="sun-end" />
        <circle cx={X1} cy={BASE} r="3.5" className="sun-end" />
        <text x={X0} y={BASE + 30} textAnchor="middle" className="sun-label">
          ↑ {fmt(sun.sunrise)}
        </text>
        <text x={X1} y={BASE + 30} textAnchor="middle" className="sun-label">
          ↓ {fmt(sun.sunset)}
        </text>

        {/* the sun, or the moon at night */}
        {up ? (
          <g transform={`translate(${body.x} ${body.y})`}>
            <circle r="34" fill="url(#sun-glow)" />
            <circle r="12" className="sun-disc" />
          </g>
        ) : (
          <g transform={`translate(${body.x} ${body.y})`}>
            <circle r="30" fill="url(#sun-glow)" className="moon-glow" />
            <circle r="11" className="moon-disc" mask="url(#moon-mask)" />
          </g>
        )}
      </svg>
    </div>
  )
}
