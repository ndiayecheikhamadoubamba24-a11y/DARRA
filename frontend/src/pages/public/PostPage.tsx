import { Link, useParams } from 'react-router-dom'
import { Spinner } from '../../components/ui'
import { fmtDate, fmtTime } from '../../lib/format'
import type { Post } from '../../lib/types'
import { useApi, useDocumentTitle } from '../../lib/useApi'
import NotFound from './NotFound'

export default function PostPage() {
  const { slug } = useParams()
  const { data: post, loading, error } = useApi<Post>(`/public/posts/${slug}`)
  useDocumentTitle(post?.title ?? '')
  if (loading) return <Spinner />
  if (error || !post) return <NotFound />

  return (
    <>
      <div className="page-hero">
        <div className="container">
          <div className="eyebrow" style={{ color: 'var(--gold-500)' }}>{post.type === 'activite' ? 'Activité' : 'Actualité'}</div>
          <h1>{post.title}</h1>
          <p>
            {post.event_date ? `${fmtDate(post.event_date)} à ${fmtTime(post.event_date)}` : `Publié le ${fmtDate(post.published_at)}`}
            {post.location && ` · ${post.location}`}
          </p>
        </div>
      </div>
      <section className="section">
        <div className="container">
          <article className="prose" style={{ margin: '0 auto' }}>
            {post.cover_url && <img src={post.cover_url} alt="" style={{ borderRadius: 12, marginBottom: 24, width: '100%' }} />}
            {post.excerpt && <p className="lead">{post.excerpt}</p>}
            {post.body?.split(/\n{2,}/).map((para, i) => <p key={i} className="pre">{para}</p>)}
            <Link to="/activites" className="btn btn-ghost" style={{ marginTop: 16 }}>← Toutes les activités</Link>
          </article>
        </div>
      </section>
    </>
  )
}
