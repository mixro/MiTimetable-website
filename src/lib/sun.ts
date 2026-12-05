// Sunrise and sunset for Dar es Salaam (NOAA solar equations), in minutes after midnight, East Africa Time.
export const LAT = -6.7924
export const LON = 39.2083
const TZ_MIN = 180

const rad = (d: number) => (d * Math.PI) / 180
const deg = (r: number) => (r * 180) / Math.PI

export interface SunTimes {
  sunrise: number
  sunset: number
  noon: number
}

export function sunTimes(date: Date): SunTimes {
  // Day of year in East Africa Time
  const local = new Date(date.getTime() + TZ_MIN * 60_000)
  const start = Date.UTC(local.getUTCFullYear(), 0, 1)
  const n = Math.floor((local.getTime() - start) / 86_400_000) + 1
  const g = ((2 * Math.PI) / 365) * (n - 1)
  const eqtime = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g))
  const decl =
    0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g)
  const ha = deg(Math.acos(Math.cos(rad(90.833)) / (Math.cos(rad(LAT)) * Math.cos(decl)) - Math.tan(rad(LAT)) * Math.tan(decl)))
  const noonUtc = 720 - 4 * LON - eqtime
  return {
    sunrise: Math.round(noonUtc - 4 * ha + TZ_MIN),
    sunset: Math.round(noonUtc + 4 * ha + TZ_MIN),
    noon: Math.round(noonUtc + TZ_MIN),
  }
}

export type SkyPhase = 'night' | 'dawn' | 'day' | 'dusk'

export function skyPhase(minutes: number, t: SunTimes): SkyPhase {
  if (minutes < t.sunrise - 30 || minutes > t.sunset + 30) return 'night'
  if (minutes < t.sunrise + 45) return 'dawn'
  if (minutes > t.sunset - 45) return 'dusk'
  return 'day'
}
