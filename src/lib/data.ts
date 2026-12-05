import raw from '../data/timetable.json'

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'] as const
export type Day = (typeof DAYS)[number]

export const SOURCE = {
  institution: 'Dar es Salaam Institute of Technology',
  title: 'Teaching Timetable 2026-2027, Semester I',
  status: 'Revised final',
  effective: '30 Nov 2026',
  generated: '27 Nov 2026',
}

interface RawSession {
  group: string
  groups: string[]
  day: string
  start: string
  end: string
  code: string
  course: string
  type: string
  dept: string
  lecturers: string[]
  venue: string
}

export interface Lesson {
  id: string
  groups: string[]
  day: Day
  start: number // minutes from midnight
  end: number
  code: string
  course: string
  type: string
  dept: string
  lecturers: string[]
  venue: string
}

export interface Group {
  code: string
  level: string
  levelOrder: number
  programme: string
  programmeName: string
  intake: number | null
  stream: string
}

const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

export const fmt = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`

const PROGRAMMES: Record<string, string> = {
  CE: 'Civil Engineering',
  EE: 'Electrical Engineering',
  ETE: 'Electronics and Telecommunication',
  COE: 'Computer Engineering',
  ME: 'Mechanical Engineering',
  MNE: 'Mining Engineering',
  OG: 'Oil and Gas Engineering',
  BEBE: 'Biomedical Engineering',
  IT: 'Information Technology',
  AUTO: 'Automotive Engineering',
  LS: 'Laboratory Science',
  SLT: 'Science and Laboratory Technology',
  FST: 'Food Science and Technology',
}

// Department families used to colour class badges. Hue is an HSL angle.
const FAMILIES: { name: string; hue: number; codes: string[] }[] = [
  { name: 'Civil and Mining', hue: 28, codes: ['CE', 'MNE', 'OG'] },
  { name: 'Electrical and Energy', hue: 45, codes: ['EE', 'ERE'] },
  { name: 'Electronics and Telecom', hue: 275, codes: ['ETE'] },
  { name: 'Computing and IT', hue: 212, codes: ['COE', 'IT', 'BIT', 'CST'] },
  { name: 'Mechanical and Automotive', hue: 0, codes: ['ME', 'AUTO', 'MFT'] },
  { name: 'Biomedical', hue: 330, codes: ['BEBE', 'BEE'] },
  { name: 'Science and Laboratory', hue: 145, codes: ['LS', 'SLT', 'FST'] },
]

export function familyOf(g: Group) {
  if (g.level === 'Masters') return { name: 'Masters', hue: 245 }
  return FAMILIES.find((f) => f.codes.includes(g.programme)) ?? { name: 'Other', hue: 190 }
}

export const LEVELS = ['Ordinary Diploma', 'Bachelor of Engineering', 'Bachelor of Technology', 'Masters'] as const

export function decodeGroup(code: string): Group {
  const m = code.match(/^(OD|BENG|BT)(\d{2})([A-Z]+)(?:-(\d+))?$/)
  if (m) {
    const level = m[1] === 'OD' ? LEVELS[0] : m[1] === 'BENG' ? LEVELS[1] : LEVELS[2]
    return {
      code,
      level,
      levelOrder: LEVELS.indexOf(level),
      programme: m[3],
      programmeName: PROGRAMMES[m[3]] ?? m[3],
      intake: 2000 + Number(m[2]),
      stream: m[4] ?? '',
    }
  }
  const y = code.match(/(\d{2})/)
  return {
    code,
    level: LEVELS[3],
    levelOrder: 3,
    programme: code.replace(/\d{2}.*$/, '').replace(/-\d$/, ''),
    programmeName: 'Masters programme',
    intake: y ? 2000 + Number(y[1]) : null,
    stream: code.match(/-(\d)$/)?.[1] ?? '',
  }
}

const data = raw as { groups: string[]; sessions: RawSession[] }

// Shared classes appear once per group page: merge them into one lesson.
const merged = new Map<string, Lesson>()
for (const s of data.sessions) {
  if (!DAYS.includes(s.day as Day)) continue
  const key = [s.day, s.start, s.code, s.venue || s.group].join('|')
  const found = merged.get(key)
  if (found) {
    for (const g of s.groups) if (!found.groups.includes(g)) found.groups.push(g)
    for (const l of s.lecturers) if (!found.lecturers.includes(l)) found.lecturers.push(l)
    continue
  }
  merged.set(key, {
    id: '',
    groups: [...s.groups],
    day: s.day as Day,
    start: toMin(s.start),
    end: toMin(s.end),
    code: s.code,
    course: s.course,
    type: s.type,
    dept: s.dept.replace(/MASTERS\s*-?\s*/, 'MASTERS-').replace(/-$/, ''),
    lecturers: [...s.lecturers],
    venue: s.venue,
  })
}

export const lessons: Lesson[] = [...merged.values()]
  .sort((a, b) => DAYS.indexOf(a.day) - DAYS.indexOf(b.day) || a.start - b.start || a.code.localeCompare(b.code))
  .map((l, i) => ({ ...l, id: String(i) }))

export const groups: Group[] = [...new Set(data.groups)]
  .map(decodeGroup)
  .sort((a, b) => a.levelOrder - b.levelOrder || a.programme.localeCompare(b.programme) || (b.intake ?? 0) - (a.intake ?? 0) || a.code.localeCompare(b.code))

export const groupByCode = new Map(groups.map((g) => [g.code, g]))

function index(keyFn: (l: Lesson) => string[]) {
  const m = new Map<string, Lesson[]>()
  for (const l of lessons) for (const k of keyFn(l)) if (k) (m.get(k) ?? m.set(k, []).get(k)!).push(l)
  return m
}

export const lessonsByGroup = index((l) => l.groups)
export const lessonsByLecturer = index((l) => l.lecturers)
export const lessonsByVenue = index((l) => [l.venue])

export const lecturers = [...lessonsByLecturer.keys()].sort((a, b) => sortName(a).localeCompare(sortName(b)))
export const venues = [...lessonsByVenue.keys()].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
export const departments = [...new Set(lessons.map((l) => l.dept).filter(Boolean))].sort()

function sortName(n: string) {
  return n.replace(/^(Dr|Prof|Eng|Mr|Mrs|Ms)\.?\s+/i, '')
}

export const slug = (s: string) => encodeURIComponent(s)

export function venueFamily(v: string) {
  if (v.startsWith('Rafic')) return 'Laboratories'
  if (v.startsWith('CEITT')) return 'CEIT rooms'
  if (v.startsWith('TT')) return 'Teaching theatres'
  if (/^R\d|^RG/.test(v)) return 'R rooms'
  if (/^W\d/.test(v)) return 'Workshops'
  if (/^L\d/.test(v)) return 'Lecture rooms (L)'
  if (/^F\d/.test(v)) return 'F rooms'
  if (/^[A-D]\d/.test(v)) return `Block ${v[0]}`
  return 'Other'
}

export function venueLabel(v: string) {
  const m = v.match(/^Rafic-\s*(F\d-\d+)\s*\((.*)\)$/)
  return m ? `${m[1]} · ${m[2].replace(/^\s+/, '')}` : v
}

export function hoursOf(list: Lesson[]) {
  return list.reduce((t, l) => t + (l.end - l.start), 0) / 60
}

export function initials(name: string) {
  const parts = sortName(name).replace(/[^A-Za-z' ]/g, ' ').split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || '?'
}
