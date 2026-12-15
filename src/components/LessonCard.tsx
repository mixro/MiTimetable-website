import { Link } from 'react-router-dom'
import { fmt, slug, venueLabel, type Lesson } from '../lib/data'
import { progressOf, relative, statusOf, useClock } from '../lib/clock'
import { IconLecturer, IconUsers, IconVenue } from './Icons'
import { NoticesLink } from './NoticesLink'

const DEPT_TONE: Record<string, string> = { CIVIL: 'orange', EE: 'yellow', ETE: 'purple', CS: 'blue', GS: 'teal', LS: 'green', Mech: 'red' }

export function deptTone(dept: string) {
  return DEPT_TONE[dept] ?? (dept.startsWith('MASTERS') ? 'indigo' : 'gray')
}

type Field = 'groups' | 'lecturer' | 'venue'

/** A lesson drawn the way Calendar draws an event: a colour bar, time, title, then quiet details. */
export function LessonCard({ lesson, show = ['venue', 'lecturer', 'groups'], compact }: { lesson: Lesson; show?: Field[]; compact?: boolean }) {
  const { now } = useClock()
  const status = statusOf(lesson, now)
  return (
    <article className={`ev tone-${deptTone(lesson.dept)} status-${status} ${compact ? 'compact' : ''}`}>
      <span className="ev-bar" aria-hidden="true" />
      <div className="ev-time">
        <span>{fmt(lesson.start)}</span>
        <span>{fmt(lesson.end)}</span>
      </div>
      <div className="ev-body">
        <h3 className="ev-title">{lesson.course}</h3>
        <p className="ev-meta">
          {lesson.code}
          {lesson.type && ` · ${lesson.type}`}
          {lesson.dept && ` · ${lesson.dept}`}
        </p>
        {!compact && (
          <>
          <ul className="ev-facts">
            {show.map((f) => (
              <li key={f}>
                {f === 'venue' && (
                  <>
                    <IconVenue size={13} />
                    <span className="sr-only">Venue</span>
                    {lesson.venue ? <Link to={`/venues/${slug(lesson.venue)}`}>{venueLabel(lesson.venue)}</Link> : <span className="faint">Venue not listed</span>}
                  </>
                )}
                {f === 'lecturer' && (
                  <>
                    <IconLecturer size={13} />
                    <span className="sr-only">Lecturer</span>
                    {lesson.lecturers.length ? (
                      lesson.lecturers.map((n, i) => (
                        <span key={n}>
                          {i > 0 && ', '}
                          <Link to={`/lecturers/${slug(n)}`}>{n}</Link>
                        </span>
                      ))
                    ) : (
                      <span className="faint">Lecturer not listed</span>
                    )}
                  </>
                )}
                {f === 'groups' && (
                  <>
                    <IconUsers size={13} />
                    <span className="sr-only">Class</span>
                    {lesson.groups.map((g, i) => (
                      <span key={g}>
                        {i > 0 && ', '}
                        <Link to={`/classes/${slug(g)}`}>{g}</Link>
                      </span>
                    ))}
                  </>
                )}
              </li>
            ))}
          </ul>
          <NoticesLink code={lesson.code} className="ev-notices" />
          </>
        )}
      </div>
      <div className="ev-side">
        <StatusBadge lesson={lesson} />
      </div>
    </article>
  )
}

function Ring({ value }: { value: number }) {
  const r = 8
  const c = 2 * Math.PI * r
  return (
    <svg className="ring" width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r={r} className="ring-track" />
      <circle cx="10" cy="10" r={r} className="ring-value" strokeDasharray={`${value * c} ${c}`} transform="rotate(-90 10 10)" />
    </svg>
  )
}

export function StatusBadge({ lesson }: { lesson: Lesson }) {
  const { now } = useClock()
  const s = statusOf(lesson, now)
  if (s === 'ongoing')
    return (
      <span className="status status-now">
        <Ring value={progressOf(lesson, now)} />
        {relative(lesson.end - now.minutes)} left
      </span>
    )
  if (s === 'upcoming') return <span className="status">in {relative(lesson.start - now.minutes)}</span>
  if (s === 'completed') return <span className="status status-done">Ended</span>
  return null
}
