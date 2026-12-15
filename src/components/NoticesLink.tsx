import { Link } from 'react-router-dom'
import { slug } from '../lib/data'
import { noticesByCourse } from '../data/notices'
import { IconChevron, IconNotice } from './Icons'

/** A compact link to a course's notices, shown on lessons and class pages. Renders nothing when the course has none. */
export function NoticesLink({ code, className }: { code: string; className?: string }) {
  const n = noticesByCourse.get(code)?.length ?? 0
  if (!n) return null
  const link = (
    <Link className="notices-link" to={`/notices/${slug(code)}`}>
      <IconNotice size={13} />
      {n} {n === 1 ? 'notice' : 'notices'}
      <IconChevron size={12} />
    </Link>
  )
  return className ? <div className={className}>{link}</div> : link
}
