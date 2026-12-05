import { useEffect, useRef, useState } from 'react'
import { HashRouter, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { ClockProvider, useClock } from './lib/clock'
import { fmt } from './lib/data'
import { Segmented } from './components/ui'
import { ThemeProvider, useTheme, type ThemePref } from './lib/theme'
import { IconAuto, IconClasses, IconInfo, IconLecturer, IconMoon, IconNow, IconSearch, IconSun, IconVenue, Logo } from './components/Icons'
import Now from './pages/Now'
import { ClassDetail, Classes } from './pages/Classes'
import { LecturerDetail, Lecturers } from './pages/Lecturers'
import { VenueDetail, Venues } from './pages/Venues'
import Search from './pages/Search'
import About from './pages/About'

const NAV = [
  { to: '/', label: 'Now', icon: IconNow, end: true },
  { to: '/classes', label: 'Classes', icon: IconClasses },
  { to: '/lecturers', label: 'Lecturers', icon: IconLecturer },
  { to: '/venues', label: 'Venues', icon: IconVenue },
  { to: '/search', label: 'Search', icon: IconSearch },
]

function ThemeMenu() {
  const { pref, setPref, resolved } = useTheme()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const close = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])
  const opts: { v: ThemePref; label: string; Icon: typeof IconSun }[] = [
    { v: 'system', label: 'Automatic', Icon: IconAuto },
    { v: 'light', label: 'Light', Icon: IconSun },
    { v: 'dark', label: 'Dark', Icon: IconMoon },
  ]
  const Current = resolved === 'dark' ? IconMoon : IconSun
  return (
    <div className="theme-menu" ref={ref}>
      <button className="icon-btn" aria-label="Appearance" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Current size={19} />
      </button>
      {open && (
        <div className="menu glass-strong" role="menu">
          {opts.map(({ v, label, Icon }) => (
            <button
              key={v}
              role="menuitemradio"
              aria-checked={pref === v}
              className={pref === v ? 'active' : ''}
              onClick={() => {
                setPref(v)
                setOpen(false)
              }}
            >
              <Icon size={17} /> {label}
              {pref === v && <span className="tick">✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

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

function Shell() {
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
    <div className="app">
      <aside className="sidebar" aria-label="Sidebar">
        <NavLink to="/" className="brand" aria-label="MiTimetable home">
          <Logo size={26} />
          <span>MiTimetable</span>
        </NavLink>
        <NavLink to="/search" className="sidebar-search">
          <IconSearch size={15} />
          <span>Search</span>
          <kbd>⌘K</kbd>
        </NavLink>
        <nav className="sidebar-nav" aria-label="Main">
          <p className="sidebar-heading">Timetable</p>
          {NAV.filter((n) => n.to !== '/search').map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end}>
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
          <p className="sidebar-heading">More</p>
          <NavLink to="/about">
            <IconInfo size={18} />
            About
          </NavLink>
        </nav>
        <div className="sidebar-foot">
          <SidebarClock />
          <ThemeSwitch />
        </div>
      </aside>
      <header className="topbar glass-bar">
        <NavLink to="/" className="brand" aria-label="MiTimetable home">
          <Logo size={24} />
          <span>MiTimetable</span>
        </NavLink>
        <div className="topbar-actions">
          <ThemeMenu />
          <NavLink to="/about" className="icon-btn" aria-label="About">
            <IconInfo size={19} />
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
