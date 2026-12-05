import { useEffect, useRef, useState } from 'react'
import { HashRouter, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { ClockProvider } from './lib/clock'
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
    <>
      <div className="backdrop" aria-hidden="true">
        <span className="blob b1" />
        <span className="blob b2" />
        <span className="blob b3" />
      </div>
      <header className="topbar glass-bar">
        <div className="topbar-inner">
          <NavLink to="/" className="brand" aria-label="MiTimetable home">
            <Logo size={28} />
            <span>MiTimetable</span>
          </NavLink>
          <nav className="topnav" aria-label="Main">
            {NAV.map(({ to, label, end }) => (
              <NavLink key={to} to={to} end={end}>
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="topbar-actions">
            <NavLink to="/search" className="icon-btn search-shortcut" aria-label="Search (Ctrl+K)">
              <IconSearch size={19} />
              <kbd>⌘K</kbd>
            </NavLink>
            <ThemeMenu />
            <NavLink to="/about" className="icon-btn" aria-label="About">
              <IconInfo size={19} />
            </NavLink>
          </div>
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
          <Logo size={18} /> MiTimetable · Teaching Timetable 2026-2027, Semester I · Preview data, confirm against the official PDF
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
    </>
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
