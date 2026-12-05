import { useState } from 'react'
import { Link } from 'react-router-dom'
import { DAYS, fmt, slug, venueLabel, type Day, type Lesson } from '../lib/data'
import { statusOf, useClock } from '../lib/clock'
import { deptTone, LessonCard } from './LessonCard'
import { Empty, Segmented } from './ui'
import { IconCheck, IconSparkle } from './Icons'

const START = 7 * 60
const END = 21 * 60
const HOUR_PX = 64

/** Desktop week grid with lessons placed by time, plus a "now" line. */
export function WeekGrid({ lessons, subtitle }: { lessons: Lesson[]; subtitle: (l: Lesson) => string }) {
  const { now } = useClock()
  const hours = Array.from({ length: (END - START) / 60 }, (_, i) => START + i * 60)
  // place overlapping lessons side by side
  const lanes = new Map<string, { lane: number; of: number }>()
  for (const d of DAYS) {
    const list = lessons.filter((l) => l.day === d).sort((a, b) => a.start - b.start)
    const ends: number[] = []
    const cluster: Lesson[] = []
    let clusterEnd = -1
    const flush = () => {
      const of = Math.max(1, ends.length)
      for (const c of cluster) lanes.set(c.id, { lane: lanes.get(c.id)!.lane, of })
      cluster.length = 0
      ends.length = 0
    }
    for (const l of list) {
      if (l.start >= clusterEnd) flush()
      let lane = ends.findIndex((e) => e <= l.start)
      if (lane === -1) lane = ends.push(l.end) - 1
      else ends[lane] = l.end
      lanes.set(l.id, { lane, of: 1 })
      cluster.push(l)
      clusterEnd = Math.max(clusterEnd, l.end)
    }
    flush()
  }
  return (
    <div className="week glass" role="table" aria-label="Weekly timetable">
      <div className="week-head" role="row">
        <span />
        {DAYS.map((d) => (
          <span key={d} role="columnheader" className={d === now.day ? 'today' : ''}>
            {d.slice(0, 3)}
            {d === now.day && <em>Today</em>}
          </span>
        ))}
      </div>
      <div className="week-body" style={{ height: ((END - START) / 60) * HOUR_PX }}>
        <div className="week-hours">
          {hours.map((h) => (
            <span key={h} style={{ top: ((h - START) / 60) * HOUR_PX }}>
              {fmt(h)}
            </span>
          ))}
        </div>
        {DAYS.map((d) => (
          <div key={d} className={`week-col ${d === now.day ? 'today' : ''}`} role="cell">
            {hours.map((h) => (
              <span key={h} className="week-line" style={{ top: ((h - START) / 60) * HOUR_PX }} />
            ))}
            {lessons
              .filter((l) => l.day === d)
              .map((l) => {
                const pos = lanes.get(l.id) ?? { lane: 0, of: 1 }
                const s = statusOf(l, now)
                return (
                  <div
                    key={l.id}
                    className={`week-event tone-${deptTone(l.dept)} status-${s}`}
                    style={{
                      top: ((l.start - START) / 60) * HOUR_PX + 2,
                      height: ((l.end - l.start) / 60) * HOUR_PX - 4,
                      left: `calc(${(pos.lane / pos.of) * 100}% + 3px)`,
                      width: `calc(${100 / pos.of}% - 6px)`,
                    }}
                    title={`${l.course} (${l.code})\n${fmt(l.start)}–${fmt(l.end)}\n${subtitle(l)}`}
                  >
                    <strong>{l.course}</strong>
                    <span>
                      {fmt(l.start)}–{fmt(l.end)}
                    </span>
                    <span className="week-sub">{subtitle(l)}</span>
                  </div>
                )
              })}
            {d === now.day && now.minutes >= START && now.minutes <= END && <span className="now-line" style={{ top: ((now.minutes - START) / 60) * HOUR_PX }} />}
          </div>
        ))}
      </div>
    </div>
  )
}

/** Day switcher + lesson list, with today's lessons split by status. */
export function DayPlan({ lessons, show }: { lessons: Lesson[]; show?: ('groups' | 'lecturer' | 'venue')[] }) {
  const { now } = useClock()
  const [day, setDay] = useState<Day>(now.day ?? 'Monday')
  const list = lessons.filter((l) => l.day === day)
  const isToday = day === now.day
  const groups = isToday
    ? [
        { key: 'ongoing', title: 'Ongoing', items: list.filter((l) => statusOf(l, now) === 'ongoing') },
        { key: 'upcoming', title: 'Upcoming', items: list.filter((l) => statusOf(l, now) === 'upcoming') },
        { key: 'completed', title: 'Completed', items: list.filter((l) => statusOf(l, now) === 'completed') },
      ]
    : [{ key: 'all', title: `${day}`, items: list }]
  return (
    <section className="dayplan">
      <Segmented
        label="Day"
        value={day}
        onChange={setDay}
        options={DAYS.map((d) => ({ value: d, label: <>{d.slice(0, 3)}{d === now.day && <i className="dot" aria-label="today" />}</> }))}
      />
      {list.length === 0 && (
        <Empty icon={<IconSparkle size={28} />} title={`No lessons on ${day}`}>
          Free day in this timetable.
        </Empty>
      )}
      {groups
        .filter((g) => g.items.length)
        .map((g) => (
          <div key={g.key} className="lesson-group">
            <h2 className="section-title">
              {g.key === 'completed' && <IconCheck size={18} />} {g.title} <span className="count">{g.items.length}</span>
            </h2>
            <div className="lesson-list">
              {g.items.map((l) => (
                <LessonCard key={l.id} lesson={l} show={show} compact={g.key === 'completed'} />
              ))}
            </div>
          </div>
        ))}
    </section>
  )
}

export function VenueLink({ v }: { v: string }) {
  return <Link to={`/venues/${slug(v)}`}>{venueLabel(v)}</Link>
}
