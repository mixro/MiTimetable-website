import { Link } from 'react-router-dom'
import { fmt, slug, venueLabel, type Lesson } from '../lib/data'
import { progressOf, relative, statusOf, useClock } from '../lib/clock'
import { IconLecturer, IconUsers, IconVenue } from './Icons'

const DEPT_TONE: Record<string, string> = { CIVIL: 'orange', EE: 'yellow', ETE: 'purple', CS: 'blue', GS: 'teal', LS: 'green', Mech: 'red' }

export function deptTone(dept: string) {
  return DEPT_TONE[dept] ?? (dept.startsWith('MASTERS') ? 'indigo' : 'gray')
}

export function LessonCard({ lesson, show = ['groups', 'lecturer', 'venue'], compact }: { lesson: Lesson; show?: ('groups' | 'lecturer' | 'venue')[]; compact?: boolean }) {
  const { now } = useClock()
  const status = statusOf(lesson, now)
  const p = progressOf(lesson, now)
  return (
    <article className={`lesson glass status-${status} ${compact ? 'compact' : ''}`}>
      <span className={`lesson-accent tone-${deptTone(lesson.dept)}`} aria-hidden="true" />
      <div className="lesson-head">
        <div className="lesson-time">
          <strong>{fmt(lesson.start)}</strong>
          <span>{fmt(lesson.end)}</span>
        </div>
        <div className="lesson-main">
          <div className="lesson-tags">
            <span className="code">{lesson.code}</span>
            {lesson.type && <span className="chip">{lesson.type}</span>}
            {lesson.dept && <span className={`chip tone-${deptTone(lesson.dept)}`}>{lesson.dept}</span>}
            <StatusBadge lesson={lesson} />
          </div>
          <h3 className="lesson-title">{lesson.course}</h3>
        </div>
      </div>
      <dl className="lesson-meta">
        {show.includes('venue') && (
          <div>
            <dt>
              <IconVenue size={15} />
              <span className="sr-only">Venue</span>
            </dt>
            <dd>{lesson.venue ? <Link to={`/venues/${slug(lesson.venue)}`}>{venueLabel(lesson.venue)}</Link> : <span className="muted">Venue not read</span>}</dd>
          </div>
        )}
        {show.includes('lecturer') && (
          <div>
            <dt>
              <IconLecturer size={15} />
              <span className="sr-only">Lecturer</span>
            </dt>
            <dd>
              {lesson.lecturers.length ? (
                lesson.lecturers.map((n, i) => (
                  <span key={n}>
                    {i > 0 && ', '}
                    <Link to={`/lecturers/${slug(n)}`}>{n}</Link>
                  </span>
                ))
              ) : (
                <span className="muted">Lecturer not read</span>
              )}
            </dd>
          </div>
        )}
        {show.includes('groups') && (
          <div>
            <dt>
              <IconUsers size={15} />
              <span className="sr-only">Classes</span>
            </dt>
            <dd>
              {lesson.groups.map((g, i) => (
                <span key={g}>
                  {i > 0 && ', '}
                  <Link to={`/classes/${slug(g)}`}>{g}</Link>
                </span>
              ))}
            </dd>
          </div>
        )}
      </dl>
      {status === 'ongoing' && (
        <div className="progress" role="progressbar" aria-valuenow={Math.round(p * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Lesson progress">
          <span style={{ width: `${p * 100}%` }} />
        </div>
      )}
    </article>
  )
}

export function StatusBadge({ lesson }: { lesson: Lesson }) {
  const { now } = useClock()
  const s = statusOf(lesson, now)
  if (s === 'ongoing') return <span className="badge badge-live"><i />Now · {relative(lesson.end - now.minutes)} left</span>
  if (s === 'upcoming') return <span className="badge badge-next">In {relative(lesson.start - now.minutes)}</span>
  if (s === 'completed') return <span className="badge badge-done">Done</span>
  return null
}
