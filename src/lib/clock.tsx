import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { DAYS, type Day, type Lesson } from './data'

export const TIMEZONE = 'Africa/Dar_es_Salaam'

export interface Moment {
  day: Day | null // null on weekends
  weekday: string
  minutes: number
  date: Date
}

function eatNow(): Moment {
  const date = new Date()
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: TIMEZONE, weekday: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(date)
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? ''
  const weekday = get('weekday')
  return {
    day: (DAYS as readonly string[]).includes(weekday) ? (weekday as Day) : null,
    weekday,
    minutes: Number(get('hour')) * 60 + Number(get('minute')),
    date,
  }
}

interface ClockState {
  now: Moment
  live: boolean
  preview: (day: Day, minutes: number) => void
  goLive: () => void
}

const ClockContext = createContext<ClockState | null>(null)

export function ClockProvider({ children }: { children: ReactNode }) {
  const [real, setReal] = useState(eatNow)
  // ?at=Monday-10:15 opens the app in preview mode (handy for demos and screenshots)
  const [override, setOverride] = useState<{ day: Day; minutes: number } | null>(() => {
    const m = new URLSearchParams(window.location.search).get('at')?.match(/^(\w+)-(\d{1,2}):(\d{2})$/)
    return m && (DAYS as readonly string[]).includes(m[1]) ? { day: m[1] as Day, minutes: Number(m[2]) * 60 + Number(m[3]) } : null
  })
  useEffect(() => {
    const t = setInterval(() => setReal(eatNow()), 15_000)
    return () => clearInterval(t)
  }, [])
  const value = useMemo<ClockState>(
    () => ({
      now: override ? { ...real, day: override.day, weekday: override.day, minutes: override.minutes } : real,
      live: !override,
      preview: (day, minutes) => setOverride({ day, minutes }),
      goLive: () => setOverride(null),
    }),
    [real, override],
  )
  return <ClockContext.Provider value={value}>{children}</ClockContext.Provider>
}

export function useClock() {
  const c = useContext(ClockContext)
  if (!c) throw new Error('ClockProvider missing')
  return c
}

export type Status = 'ongoing' | 'upcoming' | 'completed' | 'other-day'

export function statusOf(l: Lesson, now: Moment): Status {
  if (l.day !== now.day) return 'other-day'
  if (now.minutes < l.start) return 'upcoming'
  if (now.minutes >= l.end) return 'completed'
  return 'ongoing'
}

export function progressOf(l: Lesson, now: Moment) {
  return Math.min(1, Math.max(0, (now.minutes - l.start) / (l.end - l.start)))
}

export function relative(mins: number) {
  if (mins < 60) return `${mins} min`
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return m ? `${h} h ${m} min` : `${h} h`
}
