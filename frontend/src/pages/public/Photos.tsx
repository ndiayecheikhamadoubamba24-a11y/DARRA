import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Lightbox from '../../components/Lightbox'
import PhotoWall from '../../components/PhotoWall'
import { Empty, Spinner } from '../../components/ui'
import { fmtDate } from '../../lib/format'
import type { Album, Paginated, Photo } from '../../lib/types'
import { useApi, useDocumentTitle } from '../../lib/useApi'
import NotFound from './NotFound'
import { t } from '../../lib/i18n'

export function Albums() {
  useDocumentTitle(t('Photos : Touba, khassaïdes et vie du daara'),
    t('Les photos du Daara Touba Tenerife : la Grande Mosquée de Touba, les khassaïdes et la vie de la communauté mouride à Tenerife, en Espagne.'))
  const [page, setPage] = useState(1)
  const { data, loading } = useApi<Paginated<Photo>>(`/public/photos?page=${page}`)
  return (
    <>
      <div className="page-hero">
        <div className="container">
          <div className="eyebrow" style={{ color: 'var(--gold-500)' }}>{t('Galerie')}</div>
          <h1>{t('Photos')}</h1>
          <p>{t('Touba, nos guides et la vie du Daara en images.')}</p>
        </div>
      </div>
      <section className="section">
        <div className="container">
          {loading && !data && <Spinner />}
          {data && !data.data.length && <Empty>{t('Les photos du Daara apparaîtront ici.')}</Empty>}
          {data && <PhotoWall photos={data.data} />}
          {data && data.last_page > 1 && (
            <div className="row" style={{ justifyContent: 'center', marginTop: 24 }}>
              <button className="btn btn-ghost" disabled={page <= 1} onClick={() => { setPage(page - 1); window.scrollTo(0, 0) }}>{t('← Précédentes')}</button>
              <button className="btn btn-ghost" disabled={page >= data.last_page} onClick={() => { setPage(page + 1); window.scrollTo(0, 0) }}>{t('Suivantes →')}</button>
            </div>
          )}
        </div>
      </section>
    </>
  )
}

export function AlbumPage() {
  const { slug } = useParams()
  const { data: album, loading, error } = useApi<Album>(`/public/albums/${slug}`)
  const [open, setOpen] = useState<number | null>(null)
  useDocumentTitle(album?.title ?? t('Photos'), album?.description)
  if (loading) return <Spinner />
  if (error || !album) return <NotFound />
  const photos = album.photos ?? []

  return (
    <>
      <div className="page-hero">
        <div className="container">
          <div className="eyebrow" style={{ color: 'var(--gold-500)' }}>{t('Album')}</div>
          <h1>{album.title}</h1>
          <p>{fmtDate(album.event_date)}{album.description && ` · ${album.description}`}</p>
        </div>
      </div>
      <section className="section">
        <div className="container">
          {!photos.length && <Empty>{t('Cet album ne contient pas encore de photos.')}</Empty>}
          <div className="gallery">
            {photos.map((p, i) => (
              <button key={p.id} onClick={() => setOpen(i)} aria-label={p.caption || t('Photo {n}', { n: i + 1 })}>
                <img src={p.url} alt={p.caption ?? ''} loading="lazy" />
              </button>
            ))}
          </div>
          <Link to="/photos" className="btn btn-ghost" style={{ marginTop: 24 }}>{t('← Tous les albums')}</Link>
        </div>
      </section>
      {open !== null && <Lightbox photos={photos} index={open} onChange={setOpen} onClose={() => setOpen(null)} />}
    </>
  )
}
