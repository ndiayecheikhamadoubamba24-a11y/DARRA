import { useState } from 'react'
import type { Photo } from '../lib/types'
import Lightbox from './Lightbox'

/** Mur de photos : chaque image est affichée en entier, directement sur la page (agrandissement possible). */
export default function PhotoWall({ photos }: { photos: Photo[] }) {
  const [open, setOpen] = useState<number | null>(null)
  if (!photos.length) return null
  return (
    <>
      <div className="photo-wall">
        {photos.map((p, i) => (
          <figure key={p.id} className="wall-item" onClick={() => setOpen(i)}>
            <img src={p.url} alt={p.caption ?? ''} loading={i < 6 ? 'eager' : 'lazy'} />
            {p.caption && <figcaption>{p.caption}</figcaption>}
          </figure>
        ))}
      </div>
      {open !== null && <Lightbox photos={photos} index={open} onChange={setOpen} onClose={() => setOpen(null)} />}
    </>
  )
}
