import { useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { DAYS, fmt, hoursOf, lessonsByVenue, slug, venueFamily, venueLabel, venues, type Day } from '../lib/data'
import { statusOf, useClock } from '../lib/clock'
import { Empty, ListRow, PageHeader, SearchField, Segmented, Stat } from '../components/ui'
import { DayPlan, WeekGrid } from '../components/Week'
import { LessonCard } from '../components/LessonCard'
import { IconDoor, IconLive, IconNow, IconSearch, IconUsers } from '../components/Icons'
import { Missing } from './Classes'

const TEACHING_HOURS = 14 * 5

export function Venues() {
  const { now } = useClock()
  const [tab, setTab] = useState<'all' | 'free'>('all')
  const [q, setQ] = useState('')
  const [day, setDay] = useState<Day>(now.day ?? 'Monday')
  const [hour, setHour] = useState(Math.min(20, Math.max(7, Math.floor(now.minutes / 60))))
  const s = q.trim().toLowerCase()

  const busyAt = (v: string, d: Day, m: number) => (lessonsByVenue.get(v) ?? []).some((l) => l.day === d && l.start <= m && l.end > m)
  const list = venues.filter((v) => !s || v.toLowerCase().includes(s) || venueLabel(v).toLowerCase().includes(s))
  const families = [...new Set(list.map(venueFamily))].sort()
  const free = list.filter((v) => !busyAt(v, day, hour * 60 + 1))

  return (
    <div className="page">
      <PageHeader
        eyebrow={`${venues.length} venues`}
        title="Venues"
        subtitle="See what is happening in every room, or find a free one."
        actions={<Segmented label="Mode" value={tab} onChange={setTab} options={[{ value: 'all', label: 'All venues' }, { value: 'free', label: 'Find a free room' }]} />}
      />
      <SearchField value={q} onChange={setQ} placeholder="Search venues, e.g. TT3-1 or lab" />
      {tab === 'free' ? (
        <>
          <div className="finder glass">
            <label>
              Day
              <select value={day} onChange={(e) => setDay(e.target.value as Day)}>
                {DAYS.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            </label>
            <label>
              From
              <select value={hour} onChange={(e) => setHour(Number(e.target.value))}>
                {Array.from({ length: 14 }, (_, i) => 7 + i).map((h) => (
                  <option key={h} value={h}>
                    {fmt(h * 60)}–{fmt(h * 60 + 60)}
                  </option>
                ))}
              </select>
            </label>
            <p className="finder-result">
              <strong>{free.length}</strong> of {list.length} venues are free
            </p>
          </div>
          <div className="venue-grid">
            {free.map((v) => (
              <a key={v} href={`#/venues/${slug(v)}`} className="venue-tile glass">
                <IconDoor size={20} />
                <strong>{venueLabel(v)}</strong>
                <span>{venueFamily(v)}</span>
              </a>
            ))}
          </div>
          <p className="muted small pad">Free means no lesson in this timetable uses the room at that hour. Rooms may still be booked for other events.</p>
        </>
      ) : (
        <>
          {list.length === 0 && <Empty icon={<IconSearch size={28} />} title="No venue matches that search" />}
          {families.map((f) => {
            const vs = list.filter((v) => venueFamily(v) === f)
            return (
              <section key={f}>
                <h2 className="section-title">
                  {f} <span className="count">{vs.length}</span>
                </h2>
                <div className="list glass">
                  {vs.map((v) => {
                    const ls = lessonsByVenue.get(v) ?? []
                    const on = ls.find((l) => statusOf(l, now) === 'ongoing')
                    return (
                      <ListRow
                        key={v}
                        to={`/venues/${slug(v)}`}
                        leading={<span className="avatar avatar-square"><IconDoor size={18} /></span>}
                        title={venueLabel(v)}
                        detail={on ? `${on.course} · until ${fmt(on.end)}` : `${ls.length} lessons a week · ${Math.round((hoursOf(ls) / TEACHING_HOURS) * 100)}% used`}
                        trailing={now.day ? on ? <span className="badge badge-live"><i />In use</span> : <span className="badge badge-free">Free</span> : undefined}
                      />
                    )
                  })}
                </div>
              </section>
            )
          })}
        </>
      )}
    </div>
  )
}

export function VenueDetail() {
  const { code = '' } = useParams()
  const list = useMemo(() => lessonsByVenue.get(code) ?? [], [code])
  const [view, setView] = useState<'day' | 'week'>('week')
  const { now } = useClock()
  if (!list.length) return <Missing what="venue" />
  const current = list.find((l) => statusOf(l, now) === 'ongoing')
  const next = list.find((l) => statusOf(l, now) === 'upcoming')
  const classes = new Set(list.flatMap((l) => l.groups))
  return (
    <div className="page">
      <PageHeader
        back={{ to: '/venues', label: 'Venues' }}
        eyebrow={venueFamily(code)}
        title={venueLabel(code)}
        actions={<Segmented label="View" value={view} onChange={setView} options={[{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }]} />}
      />
      <div className="stats">
        <Stat tone={current ? 'green' : 'gray'} icon={<IconLive size={18} />} value={now.day ? (current ? 'In use' : 'Free') : 'Closed'} label={current ? `until ${fmt(current.end)}` : next ? `next at ${fmt(next.start)}` : 'for the rest of today'} />
        <Stat tone="blue" icon={<IconNow size={18} />} value={`${hoursOf(list)} h`} label="Booked per week" />
        <Stat tone="orange" icon={<IconDoor size={18} />} value={`${Math.round((hoursOf(list) / TEACHING_HOURS) * 100)}%`} label="Of teaching hours" />
        <Stat tone="gray" icon={<IconUsers size={18} />} value={classes.size} label="Classes use it" />
      </div>
      {current && (
        <section>
          <h2 className="section-title"><span className="live-dot" /> In this room now</h2>
          <LessonCard lesson={current} show={['groups', 'lecturer']} />
        </section>
      )}
      {view === 'week' ? (
        <WeekGrid lessons={list} subtitle={(l) => [l.groups.join(', '), l.lecturers.join(', ')].filter(Boolean).join(' · ')} />
      ) : (
        <DayPlan lessons={list} show={['groups', 'lecturer']} />
      )}
    </div>
  )
}
