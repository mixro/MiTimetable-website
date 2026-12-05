import { useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { LEVELS, groupByCode, groups, hoursOf, lessonsByGroup, slug, venueLabel } from '../lib/data'
import { statusOf, useClock } from '../lib/clock'
import { Empty, ListRow, PageHeader, SearchField, Segmented } from '../components/ui'
import { DayPlan, WeekGrid } from '../components/Week'
import { LessonCard } from '../components/LessonCard'
import { IconClasses, IconSearch } from '../components/Icons'

export function Classes() {
  const [q, setQ] = useState('')
  const { now } = useClock()
  const filtered = groups.filter((g) => {
    const s = q.trim().toLowerCase()
    return !s || g.code.toLowerCase().includes(s) || g.programmeName.toLowerCase().includes(s) || g.level.toLowerCase().includes(s)
  })
  return (
    <div className="page">
      <PageHeader eyebrow={`${groups.length} classes`} title="Classes" subtitle="Open any class to see its week, today's lessons and what is on now." />
      <SearchField value={q} onChange={setQ} placeholder="Search classes, e.g. BENG23CE-1 or Civil" />
      {filtered.length === 0 && <Empty icon={<IconSearch size={28} />} title="No class matches that search" />}
      {LEVELS.map((level) => {
        const list = filtered.filter((g) => g.level === level)
        if (!list.length) return null
        return (
          <section key={level}>
            <h2 className="section-title">
              {level} <span className="count">{list.length}</span>
            </h2>
            <div className="list glass">
              {list.map((g) => {
                const ls = lessonsByGroup.get(g.code) ?? []
                const on = ls.find((l) => statusOf(l, now) === 'ongoing')
                return (
                  <ListRow
                    key={g.code}
                    to={`/classes/${slug(g.code)}`}
                    leading={<span className="avatar avatar-square">{g.programme.slice(0, 4)}</span>}
                    title={g.code}
                    detail={`${g.programmeName}${g.intake ? ` · intake ${g.intake}` : ''}${g.stream ? ` · stream ${g.stream}` : ''}`}
                    trailing={on ? <span className="badge badge-live"><i />In class</span> : <span className="muted small">{ls.length} lessons</span>}
                  />
                )
              })}
            </div>
          </section>
        )
      })}
    </div>
  )
}

export function ClassDetail() {
  const { code = '' } = useParams()
  const g = groupByCode.get(code)
  const list = useMemo(() => lessonsByGroup.get(code) ?? [], [code])
  const [view, setView] = useState<'day' | 'week'>('day')
  const { now } = useClock()
  if (!g) return <Missing what="class" />
  const current = list.find((l) => statusOf(l, now) === 'ongoing')
  const next = list.find((l) => statusOf(l, now) === 'upcoming')
  const courses = new Set(list.map((l) => l.code))
  return (
    <div className="page">
      <PageHeader
        back={{ to: '/classes', label: 'Classes' }}
        eyebrow={`${g.level}${g.intake ? ` · intake ${g.intake}` : ''}`}
        title={g.code}
        subtitle={`${g.programmeName}${g.stream ? `, stream ${g.stream}` : ''} · ${courses.size} courses · ${hoursOf(list)} hours a week`}
        actions={<Segmented label="View" value={view} onChange={setView} options={[{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }]} />}
      />
      {(current || next) && (
        <div className="spotlight-row">
          {current && (
            <div>
              <h2 className="section-title"><span className="live-dot" /> Now</h2>
              <LessonCard lesson={current} show={['lecturer', 'venue']} />
            </div>
          )}
          {next && (
            <div>
              <h2 className="section-title">Next</h2>
              <LessonCard lesson={next} show={['lecturer', 'venue']} />
            </div>
          )}
        </div>
      )}
      {view === 'week' ? (
        <WeekGrid lessons={list} subtitle={(l) => [venueLabel(l.venue), l.lecturers.join(', ')].filter(Boolean).join(' · ')} />
      ) : (
        <DayPlan lessons={list} show={['lecturer', 'venue']} />
      )}
    </div>
  )
}

export function Missing({ what }: { what: string }) {
  return (
    <div className="page">
      <Empty icon={<IconClasses size={28} />} title={`That ${what} isn't in this timetable`}>
        Check the spelling, or pick one from the list.
      </Empty>
    </div>
  )
}
