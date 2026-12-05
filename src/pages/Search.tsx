import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { DAYS, groups, initials, lecturers, lessons, lessonsByGroup, lessonsByLecturer, lessonsByVenue, slug, venueLabel, venues, type Lesson } from '../lib/data'
import { LessonCard } from '../components/LessonCard'
import { Empty, ListRow, PageHeader, SearchField, Segmented } from '../components/ui'
import { IconDoor, IconSearch } from '../components/Icons'

type Scope = 'all' | 'lecturer' | 'course' | 'venue' | 'class'

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim()

export default function Search() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const scope = (params.get('in') as Scope) || 'all'
  const set = (next: { q?: string; in?: Scope }) => {
    const p = new URLSearchParams(params)
    if (next.q !== undefined) (next.q ? p.set('q', next.q) : p.delete('q'))
    if (next.in !== undefined) (next.in === 'all' ? p.delete('in') : p.set('in', next.in))
    setParams(p, { replace: true })
  }
  const s = norm(q)
  const compactCode = s.replace(/\s/g, '')

  const res = useMemo(() => {
    if (s.length < 2) return null
    const has = (t: string) => norm(t).includes(s)
    const lect = scope === 'all' || scope === 'lecturer' ? lecturers.filter(has) : []
    const cls = scope === 'all' || scope === 'class' ? groups.filter((g) => has(g.code) || has(g.programmeName)) : []
    const ven = scope === 'all' || scope === 'venue' ? venues.filter((v) => has(v) || has(venueLabel(v))) : []
    const match = (l: Lesson) =>
      ((scope === 'all' || scope === 'lecturer') && l.lecturers.some(has)) ||
      ((scope === 'all' || scope === 'course') && (has(l.course) || l.code.toLowerCase().replace(/\s/g, '').includes(compactCode))) ||
      ((scope === 'all' || scope === 'venue') && has(l.venue)) ||
      ((scope === 'all' || scope === 'class') && l.groups.some(has))
    return { lect, cls, ven, ls: lessons.filter(match) }
  }, [s, scope, compactCode])

  return (
    <div className="page">
      <PageHeader title="Search" subtitle="Find lessons by lecturer, course name or code, venue or class." />
      <SearchField value={q} onChange={(v) => set({ q: v })} placeholder="Try a lecturer name, CEU 08104, TT3-1 or BENG24EE-1" autoFocus />
      <Segmented<Scope>
        label="Search in"
        value={scope}
        onChange={(v) => set({ in: v })}
        options={[
          { value: 'all', label: 'All' },
          { value: 'lecturer', label: 'Lecturer' },
          { value: 'course', label: 'Course' },
          { value: 'venue', label: 'Venue' },
          { value: 'class', label: 'Class' },
        ]}
      />
      {!res && (
        <Empty icon={<IconSearch size={28} />} title="Start typing to search">
          Results update as you type. Type at least two letters.
        </Empty>
      )}
      {res && !res.lect.length && !res.cls.length && !res.ven.length && !res.ls.length && <Empty icon={<IconSearch size={28} />} title={`No results for “${q}”`} />}
      {res && (
        <>
          {res.lect.length > 0 && (
            <section>
              <h2 className="section-title">
                Lecturers <span className="count">{res.lect.length}</span>
              </h2>
              <div className="list glass">
                {res.lect.slice(0, 8).map((n) => (
                  <ListRow key={n} to={`/lecturers/${slug(n)}`} leading={<span className="avatar">{initials(n)}</span>} title={n} detail={`${lessonsByLecturer.get(n)?.length ?? 0} lessons`} />
                ))}
              </div>
            </section>
          )}
          {res.cls.length > 0 && (
            <section>
              <h2 className="section-title">
                Classes <span className="count">{res.cls.length}</span>
              </h2>
              <div className="list glass">
                {res.cls.slice(0, 8).map((g) => (
                  <ListRow key={g.code} to={`/classes/${slug(g.code)}`} leading={<span className="avatar avatar-square">{g.programme.slice(0, 4)}</span>} title={g.code} detail={`${g.programmeName} · ${lessonsByGroup.get(g.code)?.length ?? 0} lessons`} />
                ))}
              </div>
            </section>
          )}
          {res.ven.length > 0 && (
            <section>
              <h2 className="section-title">
                Venues <span className="count">{res.ven.length}</span>
              </h2>
              <div className="list glass">
                {res.ven.slice(0, 8).map((v) => (
                  <ListRow key={v} to={`/venues/${slug(v)}`} leading={<span className="avatar avatar-square"><IconDoor size={18} /></span>} title={venueLabel(v)} detail={`${lessonsByVenue.get(v)?.length ?? 0} lessons a week`} />
                ))}
              </div>
            </section>
          )}
          {res.ls.length > 0 && (
            <section>
              <h2 className="section-title">
                Lessons <span className="count">{res.ls.length}</span>
              </h2>
              {DAYS.map((d) => {
                const ls = res.ls.filter((l) => l.day === d)
                if (!ls.length) return null
                return (
                  <div key={d} className="lesson-group">
                    <h3 className="day-title">{d}</h3>
                    <div className="lesson-grid">
                      {ls.slice(0, 60).map((l) => (
                        <LessonCard key={l.id} lesson={l} />
                      ))}
                    </div>
                  </div>
                )
              })}
            </section>
          )}
        </>
      )}
    </div>
  )
}
