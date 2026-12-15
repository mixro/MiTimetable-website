import { Link, useParams } from 'react-router-dom'
import { lessons, slug } from '../lib/data'
import { formatPosted, formatSize, noticeUrl, notices, noticesByCourse, type Notice } from '../data/notices'
import { Empty, PageHeader } from '../components/ui'
import { IconDownload, IconNotice } from '../components/Icons'
import { deptTone } from '../components/LessonCard'

const courseName = new Map<string, { course: string; dept: string }>()
for (const l of lessons) if (!courseName.has(l.code)) courseName.set(l.code, { course: l.course, dept: l.dept })

export function NoticeRow({ notice }: { notice: Notice }) {
  const url = noticeUrl(notice)
  return (
    <div className="list-row notice-row">
      <span className="list-leading notice-icon" aria-hidden="true">
        <IconNotice size={20} />
      </span>
      <a className="list-text notice-open" href={url} target="_blank" rel="noopener">
        <span className="list-title">{notice.title}</span>
        <span className="notice-summary">{notice.summary}</span>
        <span className="list-detail">
          {notice.kind} · PDF, {notice.pages} pages, {formatSize(notice.sizeKb)} · posted {formatPosted(notice.posted)}
        </span>
      </a>
      <a className="round-btn notice-download" href={url} download aria-label={`Download ${notice.title}`} title="Download">
        <IconDownload size={17} />
      </a>
    </div>
  )
}

function CourseNotices({ code, link }: { code: string; link?: boolean }) {
  const list = noticesByCourse.get(code) ?? []
  const info = courseName.get(code)
  return (
    <section className="notice-course">
      <h2 className="section-title">
        <span className={`notice-dot tone-${deptTone(info?.dept ?? '')}`} aria-hidden="true" />
        {link ? <Link to={`/notices/${slug(code)}`}>{info?.course ?? code}</Link> : info?.course ?? code}
        <span className="muted small"> · {code}</span>
      </h2>
      <div className="list card">
        {list.map((n) => (
          <NoticeRow key={n.file} notice={n} />
        ))}
      </div>
    </section>
  )
}

export function Notices() {
  const codes = [...noticesByCourse.keys()].sort((a, b) => (courseName.get(a)?.course ?? a).localeCompare(courseName.get(b)?.course ?? b))
  return (
    <div className="page narrow">
      <PageHeader
        eyebrow={`${notices.length} ${notices.length === 1 ? 'file' : 'files'} · ${codes.length} ${codes.length === 1 ? 'course' : 'courses'}`}
        title="Notices"
        subtitle="Lecture notes and announcements for each course. Tap a file to open it, or download it for offline reading."
      />
      {codes.length === 0 && <Empty icon={<IconNotice size={28} />} title="No notices yet" />}
      {codes.map((c) => (
        <CourseNotices key={c} code={c} link />
      ))}
    </div>
  )
}

export function CourseNoticesPage() {
  const { code = '' } = useParams()
  const info = courseName.get(code)
  const list = noticesByCourse.get(code)
  return (
    <div className="page narrow">
      <PageHeader back={{ to: '/notices', label: 'Notices' }} eyebrow={code} title={info?.course ?? code} subtitle={list ? `${list.length} ${list.length === 1 ? 'file' : 'files'}` : undefined} />
      {list ? (
        <div className="list card">
          {list.map((n) => (
            <NoticeRow key={n.file} notice={n} />
          ))}
        </div>
      ) : (
        <Empty icon={<IconNotice size={28} />} title="No notices for this course yet" />
      )}
    </div>
  )
}
