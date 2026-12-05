import { useMemo, useState } from 'react'
import { DAYS, LEVELS, departments, fmt, groupByCode, lessons, type Day } from '../lib/data'
import { statusOf, useClock } from '../lib/clock'
import { LessonCard } from '../components/LessonCard'
import { Empty, PageHeader, Segmented, Stat } from '../components/ui'
import { IconCheck, IconLive, IconNow, IconSparkle, IconUpcoming } from '../components/Icons'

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

  return (
    <div className="page">
      <PageHeader
        eyebrow={live ? <><span className="live-dot" /> Live · {now.weekday}, {dateLabel}</> : <>Preview · {now.weekday}</>}
        title={<span className="clock">{fmt(now.minutes)}</span>}
        subtitle="Everything happening across campus right now, East Africa Time."
        actions={<TimeTravel />}
      />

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
          {!live && (
            <div className="preview-bar glass">
              <IconNow size={18} /> Previewing {now.day} at {fmt(now.minutes)}
              <button className="btn btn-small" onClick={goLive}>
                Back to live
              </button>
            </div>
          )}
          <div className="stats">
            <Stat tone="green" icon={<IconLive size={18} />} value={ongoing.length} label="Ongoing now" />
            <Stat tone="blue" icon={<IconUpcoming size={18} />} value={upcoming.length} label="Upcoming today" />
            <Stat tone="gray" icon={<IconCheck size={18} />} value={done.length} label="Completed today" />
            <Stat tone="orange" icon={<IconNow size={18} />} value={nextStart != null ? fmt(nextStart) : '—'} label="Next start" />
          </div>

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
                  {d === 'all' ? 'All departments' : d}
                </button>
              ))}
            </div>
          </div>

          <section>
            <h2 className="section-title">
              <span className="live-dot" /> Ongoing <span className="count">{ongoing.length}</span>
            </h2>
            {ongoing.length ? (
              <div className="lesson-grid">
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
              Up next <span className="count">{upcoming.length}</span>
            </h2>
            {upcoming.length ? (
              <>
                <div className="lesson-grid">
                  {(showAllNext ? upcoming : upcoming.slice(0, 9)).map((l) => (
                    <LessonCard key={l.id} lesson={l} />
                  ))}
                </div>
                {upcoming.length > 9 && (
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
              <IconCheck size={18} /> Completed <span className="count">{done.length}</span>
            </h2>
            {done.length ? (
              <>
                <button className="btn btn-ghost more" onClick={() => setShowDone((v) => !v)}>
                  {showDone ? 'Hide completed lessons' : `Show ${done.length} completed lessons`}
                </button>
                {showDone && (
                  <div className="lesson-grid">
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
