import { useEffect } from 'react'
import type { Photo } from '../lib/types'
import { t } from '../lib/i18n'

export default function Lightbox({ photos, index, onChange, onClose }: { photos: Photo[]; index: number; onChange: (i: number) => void; onClose: () => void }) {
  const p = photos[index]
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') onChange((index + 1) % photos.length)
      if (e.key === 'ArrowLeft') onChange((index - 1 + photos.length) % photos.length)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [index, photos.length, onChange, onClose])
  if (!p) return null
  return (
    <div className="lightbox" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <figure style={{ margin: 0 }}>
        <img src={p.url} alt={p.caption ?? ''} />
        <figcaption className="lb-cap">{p.caption} <span className="small" style={{ opacity: .7 }}>({index + 1}/{photos.length})</span></figcaption>
      </figure>
      <button className="lb-btn lb-close" onClick={onClose} aria-label={t('Fermer')}>✕</button>
      {photos.length > 1 && (
        <>
          <button className="lb-btn lb-prev" onClick={() => onChange((index - 1 + photos.length) % photos.length)} aria-label={t('Précédente')}>‹</button>
          <button className="lb-btn lb-next" onClick={() => onChange((index + 1) % photos.length)} aria-label={t('Suivante')}>›</button>
        </>
      )}
    </div>
  )
}
