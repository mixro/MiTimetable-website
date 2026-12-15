import { useEffect, useState } from 'react'
import { HashRouter, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { ClockProvider, useClock } from './lib/clock'
import { fmt } from './lib/data'
import { Segmented } from './components/ui'
import { ThemeProvider, useTheme, type ThemePref } from './lib/theme'
import { IconAuto, IconBack, IconChevron, IconClasses, IconInfo, IconLecturer, IconMoon, IconNotice, IconNow, IconSearch, IconSun, IconVenue, Logo } from './components/Icons'
import Now from './pages/Now'
import { ClassDetail, Classes } from './pages/Classes'
import { LecturerDetail, Lecturers } from './pages/Lecturers'
import { VenueDetail, Venues } from './pages/Venues'
import Search from './pages/Search'
import About from './pages/About'
import { CourseNoticesPage, Notices } from './pages/Notices'

const NAV = [
  { to: '/', label: 'Now', icon: IconNow, end: true },
  { to: '/classes', label: 'Classes', icon: IconClasses },
  { to: '/lecturers', label: 'Lecturers', icon: IconLecturer },
  { to: '/venues', label: 'Venues', icon: IconVenue },
  { to: '/search', label: 'Search', icon: IconSearch },
]

function SidebarClock() {
  const { now, live, goLive } = useClock()
  return (
    <div className="sidebar-clock">
      <span className="sidebar-clock-day">{live ? now.weekday : `Preview · ${now.weekday}`}</span>
      <span className="sidebar-clock-time">{fmt(now.minutes)}</span>
      {live ? <span className="sidebar-clock-note">East Africa Time</span> : <button className="link-btn" onClick={goLive}>Back to live</button>}
    </div>
  )
}

function ThemeSwitch() {
  const { pref, setPref } = useTheme()
  return (
    <Segmented<ThemePref>
      label="Appearance"
      value={pref}
      onChange={setPref}
      options={[
        { value: 'system', label: <><IconAuto size={15} /><span className="sr-only">Automatic</span></> },
        { value: 'light', label: <><IconSun size={15} /><span className="sr-only">Light</span></> },
        { value: 'dark', label: <><IconMoon size={15} /><span className="sr-only">Dark</span></> },
      ]}
    />
  )
}

function ThemeCycle() {
  const { pref, setPref } = useTheme()
  const order: ThemePref[] = ['system', 'light', 'dark']
  const next = order[(order.indexOf(pref) + 1) % order.length]
  const Icon = pref === 'dark' ? IconMoon : pref === 'light' ? IconSun : IconAuto
  const name = { system: 'Automatic', light: 'Light', dark: 'Dark' }
  return (
    <button className="round-btn" onClick={() => setPref(next)} aria-label={`Appearance: ${name[pref]}. Switch to ${name[next]}`} title={`Appearance: ${name[pref]}`}>
      <Icon size={18} />
    </button>
  )
}

const GROUPS = [
  {
    label: 'Overview',
    items: [
      { to: '/', label: 'Today', icon: IconNow, end: true },
      { to: '/search', label: 'Search', icon: IconSearch, end: false },
      { to: '/notices', label: 'Notices', icon: IconNotice, end: false },
    ],
  },
  {
    label: 'Timetable',
    items: [
      { to: '/classes', label: 'Classes', icon: IconClasses, end: false },
      { to: '/lecturers', label: 'Lecturers', icon: IconLecturer, end: false },
      { to: '/venues', label: 'Venues', icon: IconVenue, end: false },
    ],
  },
  { label: 'More', items: [{ to: '/about', label: 'About', icon: IconInfo, end: false }] },
]

function Shell() {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('mitimetable-sidebar') === 'collapsed')
  const toggleCollapsed = () =>
    setCollapsed((c) => {
      localStorage.setItem('mitimetable-sidebar', c ? 'open' : 'collapsed')
      return !c
    })
  const loc = useLocation()
  const navigate = useNavigate()
  useEffect(() => {
    // Braces matter: newer Chrome returns a Promise from scrollTo, and React treats an effect's return value as its clean-up.
    window.scrollTo({ top: 0 })
  }, [loc.pathname])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        navigate('/search')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navigate])
  return (
    <div className={`app ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`} aria-label="Sidebar">
        <div className="sidebar-top">
          <NavLink to="/" className="brand" aria-label="MiTimetable home">
            <Logo size={30} />
            <span className="brand-name">MiTimetable</span>
          </NavLink>
          <button className="collapse-btn" onClick={toggleCollapsed} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand' : 'Collapse'}>
            {collapsed ? <IconChevron size={16} /> : <IconBack size={16} />}
          </button>
        </div>
        <nav className="sidebar-nav" aria-label="Main">
          {GROUPS.map((g, gi) => (
            <div key={g.label} className="sidebar-group">
              {gi > 0 && <span className="sidebar-divider" aria-hidden="true" />}
              <p className="sidebar-heading">{g.label}</p>
              {g.items.map(({ to, label, icon: Icon, end }) => (
                <NavLink key={to} to={to} end={end} title={collapsed ? label : undefined}>
                  <Icon size={20} />
                  <span className="nav-label">{label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-foot">
          {!collapsed && <SidebarClock />}
          {collapsed ? <ThemeCycle /> : <ThemeSwitch />}
        </div>
      </aside>
      <header className="topbar">
        <NavLink to="/" className="brand" aria-label="MiTimetable home">
          <Logo size={28} />
          <span className="brand-name">MiTimetable</span>
        </NavLink>
        <div className="topbar-actions">
          <ThemeCycle />
          <NavLink to="/notices" className="round-btn" aria-label="Notices">
            <IconNotice size={18} />
          </NavLink>
          <NavLink to="/about" className="round-btn" aria-label="About">
            <IconInfo size={18} />
          </NavLink>
        </div>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Now />} />
          <Route path="/classes" element={<Classes />} />
          <Route path="/classes/:code" element={<ClassDetail />} />
          <Route path="/lecturers" element={<Lecturers />} />
          <Route path="/lecturers/:name" element={<LecturerDetail />} />
          <Route path="/venues" element={<Venues />} />
          <Route path="/venues/:code" element={<VenueDetail />} />
          <Route path="/notices" element={<Notices />} />
          <Route path="/notices/:code" element={<CourseNoticesPage />} />
          <Route path="/search" element={<Search />} />
          <Route path="/about" element={<About />} />
          <Route path="*" element={<Now />} />
        </Routes>
        <footer className="footer">
          <span>Teaching Timetable 2026–2027, Semester I</span><span>Preview data. Confirm against the official PDF.</span>
        </footer>
      </main>
      <nav className="tabbar glass-bar" aria-label="Main">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end}>
            <Icon size={23} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <ClockProvider>
        <HashRouter>
          <Shell />
        </HashRouter>
      </ClockProvider>
    </ThemeProvider>
  )
}
