// Notices and course materials, keyed by course code as it appears in the timetable.
// Files live in public/notices/<course>/ and are served as-is.

export interface Notice {
  code: string // course code, e.g. 'EEU 08104'
  title: string
  summary: string
  file: string // path under public/
  kind: 'Lecture notes' | 'Notice'
  pages: number
  sizeKb: number
  posted: string // ISO date
  audience?: string
}

export const notices: Notice[] = [
  {
    code: 'EEU 08104',
    title: 'Lecture 1 · Power electronics systems',
    summary: 'What a power electronics system is, its parts (source, converter, controller, load) and the four converter types.',
    file: 'notices/eeu-08104/lecture-1-power-electronics-systems.pdf',
    kind: 'Lecture notes',
    pages: 13,
    sizeKb: 1189,
    posted: '2026-12-15',
    audience: 'BENG23EE',
  },
  {
    code: 'EEU 08104',
    title: 'Lecture 2 · Rectifiers',
    summary: 'Uncontrolled rectifiers: half-wave, centre-tapped and bridge full-wave, with average and RMS voltage, PIV, ripple factor and efficiency.',
    file: 'notices/eeu-08104/lecture-2-rectifiers.pdf',
    kind: 'Lecture notes',
    pages: 27,
    sizeKb: 1677,
    posted: '2026-12-15',
    audience: 'BENG23EE',
  },
]

export const noticesByCourse = new Map<string, Notice[]>()
for (const n of notices) (noticesByCourse.get(n.code) ?? noticesByCourse.set(n.code, []).get(n.code)!).push(n)

export const noticeUrl = (n: Notice) => `${import.meta.env.BASE_URL}${n.file}`

export const formatSize = (kb: number) => (kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`)

export const formatPosted = (iso: string) =>
  new Date(`${iso}T12:00:00+03:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Dar_es_Salaam' })
