import { useEffect, useState } from 'react'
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

/** Fond d'accueil qui fait défiler les images en fondu, avec un léger zoom. */
export function Slideshow({ images, interval = 6000 }: { images: string[]; interval?: number }) {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (images.length < 2) return
    const t = setInterval(() => setI((x) => (x + 1) % images.length), interval)
    return () => clearInterval(t)
  }, [images.length, interval])
  return (
    <div className="slideshow" aria-hidden="true">
      {images.map((src, k) => (
        <div key={src} className={`slide ${k === i ? 'active' : ''}`} style={{ backgroundImage: `url("${src}")` }} />
      ))}
    </div>
  )
}

/** Carrousel 3D : les photos tournent en anneau ; celle de face est mise en avant. */
export function Carousel3D({ photos, interval = 3500 }: { photos: Photo[]; interval?: number }) {
  const items = photos.slice(0, 10)
  const [step, setStep] = useState(0)
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    if (items.length < 2 || paused) return
    const t = setInterval(() => setStep((s) => s + 1), interval)
    return () => clearInterval(t)
  }, [items.length, interval, paused])
  if (!items.length) return null
  const angle = 360 / items.length
  const radius = Math.round(115 / Math.tan(Math.PI / Math.max(items.length, 3))) + 30
  const front = ((step % items.length) + items.length) % items.length
  return (
    <div className="carousel3d" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="carousel3d-ring" style={{ transform: `translateZ(${-radius}px) rotateY(${-step * angle}deg)` }}>
        {items.map((p, k) => (
          <figure key={p.id} className={`carousel3d-item ${k === front ? 'front' : ''}`}
            style={{ transform: `rotateY(${k * angle}deg) translateZ(${radius}px)` }}
            onClick={() => setStep((s) => s + ((k - front + items.length) % items.length || 0))}>
            <img src={p.url} alt={p.caption ?? ''} />
          </figure>
        ))}
      </div>
      {items.length > 1 && (
        <div className="carousel3d-nav">
          <button type="button" onClick={() => setStep((s) => s - 1)} aria-label="Image précédente">‹</button>
          <button type="button" onClick={() => setStep((s) => s + 1)} aria-label="Image suivante">›</button>
        </div>
      )}
    </div>
  )
}
