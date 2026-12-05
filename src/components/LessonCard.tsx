import { Link } from 'react-router-dom'
import { fmt, slug, venueLabel, type Lesson } from '../lib/data'
import { progressOf, relative, statusOf, useClock } from '../lib/clock'

const DEPT_TONE: Record<string, string> = { CIVIL: 'orange', EE: 'yellow', ETE: 'purple', CS: 'blue', GS: 'teal', LS: 'green', Mech: 'red' }

export function deptTone(dept: string) {
  return DEPT_TONE[dept] ?? (dept.startsWith('MASTERS') ? 'indigo' : 'gray')
}

type Field = 'groups' | 'lecturer' | 'venue'

/** One lesson as a timetable row: time, course, then the columns asked for, then status. */
export function LessonCard({ lesson, show = ['venue', 'lecturer', 'groups'], compact }: { lesson: Lesson; show?: Field[]; compact?: boolean }) {
  const { now } = useClock()
  const status = statusOf(lesson, now)
  const p = progressOf(lesson, now)
  return (
    <article className={`row status-${status} ${compact ? 'compact' : ''}`} style={{ ['--cols' as string]: show.length }}>
      <div className="row-time">
        <span className="t-start">{fmt(lesson.start)}</span>
        <span className="t-end">{fmt(lesson.end)}</span>
      </div>
      <div className="row-course">
        <span className="row-title">{lesson.course}</span>
        <span className="row-sub">
          <span className={`dept-dot tone-${deptTone(lesson.dept)}`} aria-hidden="true" />
          {lesson.code}
          {lesson.dept && <> · {lesson.dept}</>}
          {lesson.type && <> · {lesson.type}</>}
        </span>
      </div>
      {!compact &&
        show.map((f) => (
          <div key={f} className="row-cell">
            <span className="row-label">{f === 'venue' ? 'Venue' : f === 'lecturer' ? 'Lecturer' : 'Class'}</span>
            {f === 'venue' && (lesson.venue ? <Link to={`/venues/${slug(lesson.venue)}`}>{venueLabel(lesson.venue)}</Link> : <span className="muted">Not listed</span>)}
            {f === 'lecturer' &&
              (lesson.lecturers.length ? (
                <span>
                  {lesson.lecturers.map((n, i) => (
                    <span key={n}>
                      {i > 0 && ', '}
                      <Link to={`/lecturers/${slug(n)}`}>{n}</Link>
                    </span>
                  ))}
                </span>
              ) : (
                <span className="muted">Not listed</span>
              ))}
            {f === 'groups' && (
              <span>
                {lesson.groups.map((g, i) => (
                  <span key={g}>
                    {i > 0 && ', '}
                    <Link to={`/classes/${slug(g)}`}>{g}</Link>
                  </span>
                ))}
              </span>
            )}
          </div>
        ))}
      <div className="row-status">
        <StatusBadge lesson={lesson} />
        {status === 'ongoing' && (
          <span className="row-progress" role="progressbar" aria-valuenow={Math.round(p * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Lesson progress">
            <span style={{ width: `${p * 100}%` }} />
          </span>
        )}
      </div>
    </article>
  )
}

export function StatusBadge({ lesson }: { lesson: Lesson }) {
  const { now } = useClock()
  const s = statusOf(lesson, now)
  if (s === 'ongoing') return <span className="status status-now"><i />{relative(lesson.end - now.minutes)} left</span>
  if (s === 'upcoming') return <span className="status">in {relative(lesson.start - now.minutes)}</span>
  if (s === 'completed') return <span className="status status-done">Ended</span>
  return null
}
