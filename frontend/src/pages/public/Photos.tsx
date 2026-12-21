import { Logo } from '../../lib/settings'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Lightbox from '../../components/Lightbox'
import { Empty, Spinner } from '../../components/ui'
import { fmtDate } from '../../lib/format'
import type { Album, Paginated } from '../../lib/types'
import { useApi, useDocumentTitle } from '../../lib/useApi'
import NotFound from './NotFound'

export function Albums() {
  useDocumentTitle('Photos')
  const { data, loading } = useApi<Paginated<Album>>('/public/albums')
  return (
    <>
      <div className="page-hero">
        <div className="container">
          <div className="eyebrow" style={{ color: 'var(--gold-500)' }}>Galerie</div>
          <h1>Photos</h1>
          <p>Nos albums, classés par événement.</p>
        </div>
      </div>
      <section className="section">
        <div className="container">
          {loading && <Spinner />}
          {data && !data.data.length && <Empty>Les albums photos apparaîtront ici.</Empty>}
          <div className="cards">
            {data?.data.map((a) => (
              <Link key={a.id} to={`/photos/${a.slug}`} className="card post-card">
                <div className="thumb">
                  {a.cover ? <img src={a.cover.url} alt="" loading="lazy" /> : <div className="ph"><Logo alt="" /></div>}
                </div>
                <div className="card-body">
                  <h3>{a.title}</h3>
                  <div className="muted small">{fmtDate(a.event_date)} · {a.photos_count} photo{a.photos_count === 1 ? '' : 's'}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}

export function AlbumPage() {
  const { slug } = useParams()
  const { data: album, loading, error } = useApi<Album>(`/public/albums/${slug}`)
  const [open, setOpen] = useState<number | null>(null)
  useDocumentTitle(album?.title ?? 'Photos')
  if (loading) return <Spinner />
  if (error || !album) return <NotFound />
  const photos = album.photos ?? []

  return (
    <>
      <div className="page-hero">
        <div className="container">
          <div className="eyebrow" style={{ color: 'var(--gold-500)' }}>Album</div>
          <h1>{album.title}</h1>
          <p>{fmtDate(album.event_date)}{album.description && ` · ${album.description}`}</p>
        </div>
      </div>
      <section className="section">
        <div className="container">
          {!photos.length && <Empty>Cet album ne contient pas encore de photos.</Empty>}
          <div className="gallery">
            {photos.map((p, i) => (
              <button key={p.id} onClick={() => setOpen(i)} aria-label={p.caption || `Photo ${i + 1}`}>
                <img src={p.url} alt={p.caption ?? ''} loading="lazy" />
              </button>
            ))}
          </div>
          <Link to="/photos" className="btn btn-ghost" style={{ marginTop: 24 }}>← Tous les albums</Link>
        </div>
      </section>
      {open !== null && <Lightbox photos={photos} index={open} onChange={setOpen} onClose={() => setOpen(null)} />}
    </>
  )
}
