import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { DAYS, LEVELS, departments, fmt, groupByCode, initials, lessons, lessonsByVenue, slug, venueLabel, venues, type Day } from '../lib/data'
import { relative, statusOf, useClock } from '../lib/clock'
import { SunArc } from '../components/SunArc'
import { LessonCard } from '../components/LessonCard'
import { Empty, PageHeader, Segmented } from '../components/ui'
import { IconNow, IconSparkle } from '../components/Icons'

type LevelFilter = 'all' | (typeof LEVELS)[number]

export default function Now() {
  const { now, live, preview, goLive } = useClock()
  const [level, setLevel] = useState<LevelFilter>('all')
  const [dept, setDept] = useState('all')
  const [showAllNext, setShowAllNext] = useState(false)
  const [showDone, setShowDone] = useState(false)

  const today = useMemo(
    () =>
      lessons.filter(
        (l) =>
          l.day === now.day &&
          (level === 'all' || l.groups.some((g) => groupByCode.get(g)?.level === level)) &&
          (dept === 'all' || l.dept === dept),
      ),
    [now.day, level, dept],
  )
  const ongoing = today.filter((l) => statusOf(l, now) === 'ongoing')
  const upcoming = today.filter((l) => statusOf(l, now) === 'upcoming')
  const done = today.filter((l) => statusOf(l, now) === 'completed').reverse()
  const nextStart = upcoming[0]?.start
  const dateLabel = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Dar_es_Salaam', day: 'numeric', month: 'long', year: 'numeric' }).format(now.date)

  const teaching = (() => {
    const seen = new Map<string, (typeof ongoing)[number]>()
    for (const l of ongoing) for (const n of l.lecturers) if (!seen.has(n)) seen.set(n, l)
    return [...seen].map(([name, lesson]) => ({ name, lesson })).sort((a, b) => a.lesson.end - b.lesson.end || a.name.localeCompare(b.name))
  })()
  const freeRooms = venues.filter((v) => !(lessonsByVenue.get(v) ?? []).some((l) => l.day === now.day && l.start <= now.minutes && l.end > now.minutes))
  const startingNext = nextStart != null ? upcoming.filter((l) => l.start === nextStart) : []
  const dayStart = 7 * 60
  const dayEnd = 21 * 60
  const dayDone = Math.min(1, Math.max(0, (now.minutes - dayStart) / (dayEnd - dayStart)))

  return (
    <div className="page">
      <PageHeader
        eyebrow={<span className="eyebrow-now">{live ? `${now.weekday}, ${dateLabel}` : `Preview · ${now.weekday}`}</span>}
        title="Today"
        actions={<TimeTravel />}
      />

      <div className="bento">
        <section className="tile tile-sun" aria-label="Sun and time">
          <div className="tile-sun-time">
            <span className="big-clock">{fmt(now.minutes)}</span>
            <span className="tile-note">Dar es Salaam · East Africa Time</span>
          </div>
          <SunArc minutes={now.minutes} date={now.date} />
        </section>

        <a className="tile tile-live" href="#happening-now">
          <span className="tile-label">In progress</span>
          <span className="tile-value">{now.day ? ongoing.length : '—'}</span>
          <span className="tile-note">{now.day ? (ongoing.length === 1 ? 'lesson right now' : 'lessons right now') : 'No lessons at weekends'}</span>
        </a>

        <div className="tile">
          <span className="tile-label">Next start</span>
          <span className="tile-value">{nextStart != null ? fmt(nextStart) : '—'}</span>
          <span className="tile-note">
            {nextStart != null ? `${startingNext.length} ${startingNext.length === 1 ? 'lesson begins' : 'lessons begin'} in ${relative(nextStart - now.minutes)}` : now.day ? 'Nothing else today' : 'Back on Monday'}
          </span>
        </div>

        <Link className="tile" to="/venues">
          <span className="tile-label">Free rooms</span>
          <span className="tile-value">{freeRooms.length}</span>
          <span className="tile-note">
            of {venues.length} venues free {now.day ? 'now' : 'today'}
          </span>
        </Link>

        <div className="tile">
          <span className="tile-label">Teaching day</span>
          <span className="tile-value">{Math.round(dayDone * 100)}%</span>
          <span className="day-meter" aria-hidden="true">
            <span style={{ width: `${dayDone * 100}%` }} />
          </span>
          <span className="tile-note">
            {done.length} done · {upcoming.length} to come
          </span>
        </div>

        <section className="tile tile-wide tile-teachers" aria-label="Teachers in class">
          <div className="tile-head">
            <span className="tile-label">Teachers in class</span>
            <Link className="tile-link" to="/lecturers?show=live">
              See all {teaching.length}
            </Link>
          </div>
          {teaching.length === 0 ? (
            <span className="tile-note">{now.day ? 'Nobody is teaching right now.' : 'No lessons at weekends.'}</span>
          ) : (
            <div className="teacher-strip">
              {teaching.slice(0, 12).map(({ name, lesson }) => (
                <Link key={name} className="teacher" to={`/lecturers/${slug(name)}`}>
                  <span className="avatar avatar-live">{initials(name)}</span>
                  <span className="teacher-text">
                    <span className="teacher-name">{name}</span>
                    <span className="teacher-meta">
                      {venueLabel(lesson.venue) || lesson.groups[0]} · until {fmt(lesson.end)}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>

      {!live && now.day && (
        <div className="preview-bar">
          Showing the timetable as it would be on {now.day} at {fmt(now.minutes)}.
          <button className="btn btn-small" onClick={goLive}>
            Back to live
          </button>
        </div>
      )}

      {!now.day && (
        <Empty icon={<IconSparkle size={30} />} title={`It's ${now.weekday}. No lessons on weekends.`}>
          <p>Preview a weekday to see how the campus looks during teaching hours.</p>
          <div className="button-row">
            <button className="btn btn-primary" onClick={() => preview('Monday', 10 * 60 + 15)}>
              Preview Monday, 10:15
            </button>
            <button className="btn" onClick={() => preview('Wednesday', 14 * 60 + 30)}>
              Wednesday, 14:30
            </button>
          </div>
        </Empty>
      )}

      {now.day && (
        <>
          <div className="filters">
            <Segmented<LevelFilter>
              label="Level"
              value={level}
              onChange={setLevel}
              options={[
                { value: 'all', label: 'All' },
                { value: 'Ordinary Diploma', label: 'Diploma' },
                { value: 'Bachelor of Engineering', label: 'BEng' },
                { value: 'Bachelor of Technology', label: 'BTech' },
                { value: 'Masters', label: 'Masters' },
              ]}
            />
            <div className="chips" role="group" aria-label="Department">
              {['all', ...departments].map((d) => (
                <button key={d} className={`chip-btn ${dept === d ? 'active' : ''}`} onClick={() => setDept(d)}>
                  {d === 'all' ? 'All' : d}
                </button>
              ))}
            </div>
          </div>

          <section>
            <h2 className="section-title" id="happening-now">
              Happening now <span className="count">{ongoing.length}</span>
            </h2>
            {ongoing.length ? (
              <div className="rows">
                {ongoing.map((l) => (
                  <LessonCard key={l.id} lesson={l} />
                ))}
              </div>
            ) : (
              <p className="muted pad">No lessons in progress{nextStart != null ? `. The next one starts at ${fmt(nextStart)}.` : '.'}</p>
            )}
          </section>

          <section>
            <h2 className="section-title">
              Later today <span className="count">{upcoming.length}</span>
            </h2>
            {upcoming.length ? (
              <>
                <div className="rows">
                  {(showAllNext ? upcoming : upcoming.slice(0, 12)).map((l) => (
                    <LessonCard key={l.id} lesson={l} />
                  ))}
                </div>
                {upcoming.length > 12 && (
                  <button className="btn btn-ghost more" onClick={() => setShowAllNext((v) => !v)}>
                    {showAllNext ? 'Show fewer' : `Show all ${upcoming.length} upcoming lessons`}
                  </button>
                )}
              </>
            ) : (
              <p className="muted pad">Nothing else scheduled today.</p>
            )}
          </section>

          <section>
            <h2 className="section-title">
              Earlier today <span className="count">{done.length}</span>
            </h2>
            {done.length ? (
              <>
                <button className="btn btn-ghost more" onClick={() => setShowDone((v) => !v)}>
                  {showDone ? 'Hide completed lessons' : `Show ${done.length} completed lessons`}
                </button>
                {showDone && (
                  <div className="rows">
                    {done.map((l) => (
                      <LessonCard key={l.id} lesson={l} compact />
                    ))}
                  </div>
                )}
              </>
            ) : (
              <p className="muted pad">No lessons finished yet today.</p>
            )}
          </section>
        </>
      )}
    </div>
  )
}

function TimeTravel() {
  const { now, live, preview, goLive } = useClock()
  const [open, setOpen] = useState(false)
  const [day, setDay] = useState<Day>(now.day ?? 'Monday')
  const [time, setTime] = useState(fmt(Math.min(Math.max(now.minutes, 7 * 60), 20 * 60)))
  return (
    <div className="timetravel">
      <button className="btn" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <IconNow size={17} /> {live ? 'Preview a time' : 'Change preview'}
      </button>
      {open && (
        <div className="popover glass-strong" role="dialog" aria-label="Preview a time">
          <label>
            Day
            <select value={day} onChange={(e) => setDay(e.target.value as Day)}>
              {DAYS.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </label>
          <label>
            Time
            <input type="time" min="07:00" max="21:00" step={300} value={time} onChange={(e) => setTime(e.target.value)} />
          </label>
          <div className="button-row">
            <button
              className="btn btn-primary"
              onClick={() => {
                const [h, m] = time.split(':').map(Number)
                preview(day, h * 60 + m)
                setOpen(false)
              }}
            >
              Preview
            </button>
            {!live && (
              <button
                className="btn"
                onClick={() => {
                  goLive()
                  setOpen(false)
                }}
              >
                Live
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
