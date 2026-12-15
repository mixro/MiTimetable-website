import { useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { LEVELS, groupByCode, groups, hoursOf, lessonsByGroup, slug, venueLabel } from '../lib/data'
import { statusOf, useClock } from '../lib/clock'
import { ClassBadge, Empty, ListRow, PageHeader, SearchField, Segmented } from '../components/ui'
import { DayPlan, WeekGrid } from '../components/Week'
import { LessonCard } from '../components/LessonCard'
import { IconChevron, IconClasses, IconSearch } from '../components/Icons'
import { noticesByCourse } from '../data/notices'
import { NoticeRow } from './Notices'

const CLOSED_KEY = 'mitimetable-closed-levels'

export function Classes() {
  const [q, setQ] = useState('')
  const [show, setShow] = useState<'all' | 'ongoing'>('all')
  const [closed, setClosed] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(CLOSED_KEY) ?? '[]')
    } catch {
      return []
    }
  })
  const { now } = useClock()

  const ongoing = useMemo(() => {
    const map = new Map<string, boolean>()
    for (const g of groups) map.set(g.code, (lessonsByGroup.get(g.code) ?? []).some((l) => statusOf(l, now) === 'ongoing'))
    return map
  }, [now])
  const liveCount = [...ongoing.values()].filter(Boolean).length

  const s = q.trim().toLowerCase()
  const filtered = groups.filter(
    (g) => (show === 'all' || ongoing.get(g.code)) && (!s || g.code.toLowerCase().includes(s) || g.programmeName.toLowerCase().includes(s) || g.level.toLowerCase().includes(s)),
  )

  const toggle = (level: string) => {
    setClosed((c) => {
      const next = c.includes(level) ? c.filter((x) => x !== level) : [...c, level]
      localStorage.setItem(CLOSED_KEY, JSON.stringify(next))
      return next
    })
  }

  return (
    <div className="page">
      <PageHeader eyebrow={`${groups.length} classes`} title="Classes" subtitle="Open any class to see its week, today's lessons and what is on now." />
      <div className="toolbar">
        <SearchField value={q} onChange={setQ} placeholder="Search classes, e.g. BENG23CE-1 or Civil" />
        <Segmented
          label="Show"
          value={show}
          onChange={setShow}
          options={[
            { value: 'all', label: 'All classes' },
            { value: 'ongoing', label: `In class now · ${liveCount}` },
          ]}
        />
      </div>
      {filtered.length === 0 &&
        (show === 'ongoing' && !s ? (
          <Empty icon={<IconClasses size={28} />} title="No class is in a lesson right now" />
        ) : (
          <Empty icon={<IconSearch size={28} />} title="No class matches that search" />
        ))}
      {LEVELS.map((level) => {
        const list = filtered.filter((g) => g.level === level)
        if (!list.length) return null
        const open = !closed.includes(level) || !!s
        const live = list.filter((g) => ongoing.get(g.code)).length
        return (
          <section key={level} className={`level ${open ? 'open' : ''}`}>
            <button type="button" className="level-head" aria-expanded={open} onClick={() => toggle(level)}>
              <span className="level-name">{level}</span>
              <span className="level-meta">
                {list.length} {list.length === 1 ? 'class' : 'classes'}
                {live > 0 && show === 'all' && (
                  <span className="live-label">
                    <i />
                    {live} in class
                  </span>
                )}
              </span>
              <IconChevron size={18} className="level-chevron" />
            </button>
            {open && (
              <div className="list card">
                {list.map((g) => {
                  const ls = lessonsByGroup.get(g.code) ?? []
                  const on = ls.find((l) => statusOf(l, now) === 'ongoing')
                  return (
                    <ListRow
                      key={g.code}
                      to={`/classes/${slug(g.code)}`}
                      leading={<ClassBadge group={g} />}
                      title={g.code}
                      detail={on ? `${on.course} · ${venueLabel(on.venue) || 'venue not listed'}` : `${g.programmeName}${g.intake ? ` · intake ${g.intake}` : ''}${g.stream ? ` · stream ${g.stream}` : ''}`}
                      trailing={on ? <span className="live-label"><i />In class</span> : <span className="muted small">{ls.length} lessons</span>}
                    />
                  )
                })}
              </div>
            )}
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
  const courseNotices = [...courses].flatMap((c) => noticesByCourse.get(c) ?? [])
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
              <h2 className="section-title">Now</h2>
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
      {courseNotices.length > 0 && (
        <section className="class-notices">
          <h2 className="section-title">Notices</h2>
          <div className="list card">
            {courseNotices.map((n) => (
              <NoticeRow key={n.file} notice={n} />
            ))}
          </div>
        </section>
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
