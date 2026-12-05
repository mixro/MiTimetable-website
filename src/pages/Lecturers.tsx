import { useMemo, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { DAYS, type Lesson, fmt, hoursOf, initials, lecturers, lessonsByLecturer, slug, venueLabel } from '../lib/data'
import { relative, statusOf, useClock } from '../lib/clock'
import { Empty, ListRow, PageHeader, SearchField, Segmented, Stat } from '../components/ui'
import { DayPlan, WeekGrid } from '../components/Week'
import { LessonCard } from '../components/LessonCard'
import { IconBook, IconClasses, IconNow, IconSearch, IconVenue } from '../components/Icons'
import { Missing } from './Classes'

export function Lecturers() {
  const [q, setQ] = useState('')
  const [params, setParams] = useSearchParams()
  const show = params.get('show') === 'live' ? 'live' : 'all'
  const setShow = (v: 'all' | 'live') => setParams(v === 'live' ? { show: 'live' } : {}, { replace: true })
  const { now } = useClock()
  const teaching = useMemo(() => {
    const map = new Map<string, Lesson>()
    for (const n of lecturers) {
      const on = (lessonsByLecturer.get(n) ?? []).find((l) => statusOf(l, now) === 'ongoing')
      if (on) map.set(n, on)
    }
    return map
  }, [now])
  const s = q.trim().toLowerCase()
  const list = lecturers.filter((n) => (show === 'all' || teaching.has(n)) && (!s || n.toLowerCase().includes(s)))
  return (
    <div className="page">
      <PageHeader eyebrow={`${lecturers.length} lecturers`} title="Lecturers" subtitle="Search a lecturer to see every lesson they teach, across all classes, or see who is teaching right now." />
      <div className="toolbar">
        <SearchField value={q} onChange={setQ} placeholder="Search lecturers by name" />
        <Segmented
          label="Show"
          value={show}
          onChange={setShow}
          options={[
            { value: 'all', label: 'All lecturers' },
            { value: 'live', label: `In class now · ${teaching.size}` },
          ]}
        />
      </div>
      {list.length === 0 ? (
        show === 'live' && !s ? (
          <Empty icon={<IconNow size={28} />} title="No lecturer is teaching right now">
            {now.day ? 'Check back when the next lesson starts.' : 'There are no lessons at weekends.'}
          </Empty>
        ) : (
          <Empty icon={<IconSearch size={28} />} title="No lecturer matches that name" />
        )
      ) : (
        <div className="list card">
          {list.map((n) => {
            const ls = lessonsByLecturer.get(n) ?? []
            const on = teaching.get(n)
            const classes = new Set(ls.flatMap((l) => l.groups))
            return (
              <ListRow
                key={n}
                to={`/lecturers/${slug(n)}`}
                leading={<span className={`avatar ${on ? 'avatar-live' : ''}`}>{initials(n)}</span>}
                title={n}
                detail={
                  on && show === 'live'
                    ? [on.course, venueLabel(on.venue) || 'venue not listed', on.groups.join(', ')].join(' · ')
                    : `${ls.length} lessons · ${classes.size} ${classes.size === 1 ? 'class' : 'classes'} · ${hoursOf(ls)} h/week`
                }
                trailing={
                  on ? (
                    <span className="live-stack">
                      <span className="live-label">
                        <i />
                        Teaching
                      </span>
                      {show === 'live' && <span className="muted small">{relative(on.end - now.minutes)} left</span>}
                    </span>
                  ) : undefined
                }
              />
            )
          })}
        </div>
      )}
    </div>
  )
}

export function LecturerDetail() {
  const { name = '' } = useParams()
  const list = useMemo(() => lessonsByLecturer.get(name) ?? [], [name])
  const [view, setView] = useState<'day' | 'week' | 'classes'>('day')
  const { now } = useClock()
  if (!list.length) return <Missing what="lecturer" />
  const classes = [...new Set(list.flatMap((l) => l.groups))].sort()
  const venues = new Set(list.map((l) => l.venue).filter(Boolean))
  const courses = [...new Map(list.map((l) => [l.code, l.course])).entries()]
  const current = list.find((l) => statusOf(l, now) === 'ongoing')
  return (
    <div className="page">
      <PageHeader
        back={{ to: '/lecturers', label: 'Lecturers' }}
        eyebrow="Lecturer"
        title={
          <span className="title-with-avatar">
            <span className="avatar avatar-lg">{initials(name)}</span>
            {name}
          </span>
        }
        actions={
          <Segmented
            label="View"
            value={view}
            onChange={setView}
            options={[
              { value: 'day', label: 'Day' },
              { value: 'week', label: 'Week' },
              { value: 'classes', label: 'By class' },
            ]}
          />
        }
      />
      <div className="stats">
        <Stat tone="blue" icon={<IconNow size={18} />} value={`${hoursOf(list)} h`} label="Teaching per week" />
        <Stat tone="green" icon={<IconClasses size={18} />} value={classes.length} label="Classes" />
        <Stat tone="orange" icon={<IconBook size={18} />} value={courses.length} label="Courses" />
        <Stat tone="gray" icon={<IconVenue size={18} />} value={venues.size} label="Venues" />
      </div>
      {current && (
        <section>
          <h2 className="section-title">Teaching now</h2>
          <LessonCard lesson={current} show={['groups', 'venue']} />
        </section>
      )}
      {view === 'week' && <WeekGrid lessons={list} subtitle={(l) => [l.groups.join(', '), venueLabel(l.venue)].filter(Boolean).join(' · ')} />}
      {view === 'day' && <DayPlan lessons={list} show={['groups', 'venue']} />}
      {view === 'classes' && (
        <div className="by-class">
          {classes.map((g) => {
            const ls = list.filter((l) => l.groups.includes(g))
            return (
              <section key={g} className="card card-pad">
                <h2 className="section-title">
                  <a href={`#/classes/${slug(g)}`}>{g}</a> <span className="count">{ls.length} lessons</span>
                </h2>
                <table className="mini-table">
                  <thead>
                    <tr>
                      <th>Day</th>
                      <th>Time</th>
                      <th>Course</th>
                      <th>Venue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ls
                      .sort((a, b) => DAYS.indexOf(a.day) - DAYS.indexOf(b.day) || a.start - b.start)
                      .map((l) => (
                        <tr key={l.id}>
                          <td>{l.day.slice(0, 3)}</td>
                          <td className="num">
                            {fmt(l.start)}–{fmt(l.end)}
                          </td>
                          <td>
                            <span className="code">{l.code}</span> {l.course}
                          </td>
                          <td>{l.venue ? venueLabel(l.venue) : '—'}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </section>
            )
          })}
          {classes.length === 0 && <Empty icon={<IconClasses size={28} />} title="No classes found" />}
        </div>
      )}
    </div>
  )
}
