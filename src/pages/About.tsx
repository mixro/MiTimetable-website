import { SOURCE, groups, lecturers, lessons, venues } from '../lib/data'
import { useTheme, type ThemePref } from '../lib/theme'
import { PageHeader, Segmented } from '../components/ui'
import { IconAuto, IconMoon, IconSun, Logo } from '../components/Icons'

export default function About() {
  const { pref, setPref } = useTheme()
  return (
    <div className="page narrow">
      <PageHeader eyebrow="About" title="MiTimetable" subtitle="A live view of the teaching timetable, built from the official PDF." />
      <section className="glass card-pad about-hero">
        <Logo size={64} />
        <div>
          <h2>{SOURCE.title}</h2>
          <p className="muted">
            {SOURCE.institution} · {SOURCE.status}, effective {SOURCE.effective} · PDF generated {SOURCE.generated}
          </p>
        </div>
      </section>
      <div className="stats">
        <div className="stat glass"><span className="stat-value">{groups.length}</span><span className="stat-label">Classes</span></div>
        <div className="stat glass"><span className="stat-value">{lessons.length}</span><span className="stat-label">Weekly lessons</span></div>
        <div className="stat glass"><span className="stat-value">{lecturers.length}</span><span className="stat-label">Lecturers</span></div>
        <div className="stat glass"><span className="stat-value">{venues.length}</span><span className="stat-label">Venues</span></div>
      </div>
      <section className="glass card-pad">
        <h2 className="section-title">Appearance</h2>
        <Segmented<ThemePref>
          label="Theme"
          value={pref}
          onChange={setPref}
          options={[
            { value: 'system', label: <><IconAuto size={16} /> Auto</> },
            { value: 'light', label: <><IconSun size={16} /> Light</> },
            { value: 'dark', label: <><IconMoon size={16} /> Dark</> },
          ]}
        />
      </section>
      <section className="glass card-pad notice">
        <h2 className="section-title">About this data</h2>
        <p>
          This preview was built from a plain-text copy of the timetable PDF. That copy loses the table layout, so some days, times, lecturers and venues may be
          placed wrongly. Always confirm against the official PDF. The next version reads the PDF itself, cell by cell, and an administrator reviews each import
          before it is published.
        </p>
        <p className="muted small">Times are East Africa Time (UTC+3). Lessons run Monday to Friday, 07:00 to 21:00.</p>
      </section>
    </div>
  )
}
