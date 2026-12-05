import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'
import { IconBack, IconChevron } from './Icons'
import { familyOf, type Group } from '../lib/data'

export function PageHeader({ eyebrow, title, subtitle, back, actions }: { eyebrow?: ReactNode; title: ReactNode; subtitle?: ReactNode; back?: { to: string; label: string }; actions?: ReactNode }) {
  return (
    <header className="page-header">
      {back && (
        <Link className="back-link" to={back.to}>
          <IconBack size={18} /> {back.label}
        </Link>
      )}
      <div className="page-header-row">
        <div>
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          <h1>{title}</h1>
          {subtitle && <p className="subtitle">{subtitle}</p>}
        </div>
        {actions && <div className="page-actions">{actions}</div>}
      </div>
    </header>
  )
}

export function Segmented<T extends string>({ options, value, onChange, label }: { options: { value: T; label: ReactNode }[]; value: T; onChange: (v: T) => void; label: string }) {
  const idx = Math.max(0, options.findIndex((o) => o.value === value))
  return (
    <div className="segmented" role="tablist" aria-label={label} style={{ ['--count' as string]: options.length, ['--index' as string]: idx }}>
      <span className="segmented-thumb" aria-hidden="true" />
      {options.map((o) => (
        <button key={o.value} role="tab" aria-selected={o.value === value} className={o.value === value ? 'active' : ''} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Stat({ value, label, tone }: { value: ReactNode; label: string; tone?: 'green' | 'blue' | 'gray' | 'orange'; icon?: ReactNode }) {
  return (
    <div className={`stat ${tone === 'green' ? 'stat-live' : ''}`}>
      <span className="stat-value">{value}</span>
      <span className="stat-label">{label}</span>
    </div>
  )
}

export function ListRow({ to, leading, title, detail, trailing }: { to: string; leading?: ReactNode; title: ReactNode; detail?: ReactNode; trailing?: ReactNode }) {
  return (
    <Link to={to} className="list-row">
      {leading && <span className="list-leading">{leading}</span>}
      <span className="list-text">
        <span className="list-title">{title}</span>
        {detail && <span className="list-detail">{detail}</span>}
      </span>
      {trailing && <span className="list-trailing">{trailing}</span>}
      <IconChevron size={16} className="list-chevron" />
    </Link>
  )
}

export function Empty({ icon, title, children }: { icon: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <span className="empty-icon">{icon}</span>
      <h3>{title}</h3>
      {children && <div className="empty-body">{children}</div>}
    </div>
  )
}

export function SearchField({ value, onChange, placeholder, autoFocus }: { value: string; onChange: (v: string) => void; placeholder: string; autoFocus?: boolean }) {
  return (
    <label className="search-field">
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <circle cx="10.5" cy="10.5" r="6" />
        <path d="m15 15 4.5 4.5" />
      </svg>
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} autoFocus={autoFocus} />
      {value && (
        <button type="button" className="search-clear" onClick={() => onChange('')} aria-label="Clear search">
          ×
        </button>
      )}
    </label>
  )
}

export function ClassBadge({ group }: { group: Group }) {
  const f = familyOf(group)
  return (
    <span className="class-badge" style={{ ['--hue' as string]: f.hue }} title={f.name}>
      {group.programme}
    </span>
  )
}
