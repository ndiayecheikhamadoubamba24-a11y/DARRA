import { Logo } from '../lib/settings'
import { Link } from 'react-router-dom'
import { fmtDate, fmtMonthShort, fmtTime } from '../lib/format'
import type { Post } from '../lib/types'
import { t } from '../lib/i18n'

export default function PostCard({ post }: { post: Post }) {
  const d = post.event_date ? new Date(post.event_date) : null
  return (
    <Link to={`/activites/${post.slug}${post.type === 'actualite' ? '?type=actualite' : ''}`} className="card post-card">
      <div className="thumb">
        {post.cover_url ? (
          <img src={post.cover_url} alt="" loading="lazy" />
        ) : (
          <div className="ph"><Logo alt="" /></div>
        )}
        {d && (
          <div className="date-chip" aria-hidden="true">
            {d.getDate()}
            <small>{fmtMonthShort(d)}</small>
          </div>
        )}
      </div>
      <div className="card-body">
        <div className="meta">
          <span className={`badge ${post.type === 'activite' ? 'badge-gold' : 'badge-ok'}`}>{post.type === 'activite' ? t('Activité') : t('Actualité')}</span>
          {post.event_date ? <span>{fmtDate(post.event_date)} · {fmtTime(post.event_date)}</span> : <span>{fmtDate(post.published_at)}</span>}
        </div>
        <h3>{post.title}</h3>
        {post.location && <div className="muted small">📍 {post.location}</div>}
        {post.excerpt && <p className="muted small" style={{ marginTop: 8, marginBottom: 0 }}>{post.excerpt}</p>}
      </div>
    </Link>
  )
}
