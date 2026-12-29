import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Lightbox from '../../components/Lightbox'
import VideoCard from '../../components/VideoCard'
import { Spinner } from '../../components/ui'
import { fmtDate, fmtTime } from '../../lib/format'
import type { Photo, Post } from '../../lib/types'
import { useApi, useDocumentTitle } from '../../lib/useApi'
import NotFound from './NotFound'
import { t } from '../../lib/i18n'

export default function PostPage() {
  const { slug } = useParams()
  const { data: post, loading, error } = useApi<Post>(`/public/posts/${slug}`)
  const [open, setOpen] = useState<number | null>(null)
  useDocumentTitle(post?.title ?? '', post?.excerpt || post?.body?.slice(0, 155))
  if (loading) return <Spinner />
  if (error || !post) return <NotFound />
  const photos: Photo[] = (post.photos ?? []).map((p) => ({ ...p, album_id: 0, position: 0 }))
  const videos = post.videos ?? []

  return (
    <>
      <div className="page-hero">
        <div className="container">
          <div className="eyebrow" style={{ color: 'var(--gold-500)' }}>{post.type === 'activite' ? t('Activité') : t('Actualité')}</div>
          <h1>{post.title}</h1>
          <p>
            {post.event_date ? t('{date} à {time}', { date: fmtDate(post.event_date), time: fmtTime(post.event_date) }) : t('Publié le {date}', { date: fmtDate(post.published_at) })}
            {post.location && ` · ${post.location}`}
          </p>
        </div>
      </div>
      <section className="section">
        <div className="container">
          <article className="prose" style={{ margin: '0 auto' }}>
            {post.cover_url && <img src={post.cover_url} alt="" className="post-cover" />}
            {post.excerpt && <p className="lead">{post.excerpt}</p>}
            {post.body?.split(/\n{2,}/).map((para, i) => <p key={i} className="pre">{para}</p>)}
          </article>
          {photos.length > 0 && (
            <div className="post-media">
              <h2>{t('Photos')}</h2>
              <div className="gallery">
                {photos.map((p, i) => (
                  <button key={p.id} onClick={() => setOpen(i)} aria-label={p.caption || t('Photo {n}', { n: i + 1 })}>
                    <img src={p.url} alt={p.caption ?? ''} loading="lazy" />
                  </button>
                ))}
              </div>
            </div>
          )}
          {videos.length > 0 && (
            <div className="post-media">
              <h2>{videos.length > 1 ? t('Vidéos') : t('Vidéo')}</h2>
              <div className="grid-2">{videos.map((v) => <VideoCard key={v.id} video={v} />)}</div>
            </div>
          )}
          <div className="post-media">
            <Link to={post.type === 'activite' ? '/activites' : '/activites?type=actualite'} className="btn btn-ghost">← {post.type === 'activite' ? t('Toutes les activités') : t('Toutes les publications')}</Link>
          </div>
        </div>
      </section>
      {open !== null && <Lightbox photos={photos} index={open} onChange={setOpen} onClose={() => setOpen(null)} />}
    </>
  )
}
