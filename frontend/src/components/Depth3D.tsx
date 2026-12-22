import { useEffect, type RefObject } from 'react'
import { useLocation } from 'react-router-dom'

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Bandeau d'accueil : donne la position de la souris (ou l'inclinaison du téléphone) aux couches en relief. */
export function useHeroDepth(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current
    if (!el || reducedMotion()) return
    let frame = 0
    const set = (x: number, y: number) => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        el.style.setProperty('--mx', x.toFixed(3))
        el.style.setProperty('--my', y.toFixed(3))
      })
    }
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      set((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5)
    }
    const onLeave = () => set(0, 0)
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return
      set(Math.max(-0.5, Math.min(0.5, e.gamma / 60)), Math.max(-0.5, Math.min(0.5, (e.beta - 45) / 60)))
    }
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerleave', onLeave)
    window.addEventListener('deviceorientation', onTilt)
    return () => {
      cancelAnimationFrame(frame)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('deviceorientation', onTilt)
    }
  }, [ref])
}

const TILT = '.act-card, .quote-card, .news-row, .feature-media, .post-card, .team-card, .value-item, .video-card, .stat-3d'
const REVEAL = '.act-card, .orna-head, .trio-col, .quote-card, .feature-media, .feature-text, .cards > *, .team > *, .gallery > *, .grid-2 > *, .grid-3 > *, .values > *, .section-head, .prose'

/**
 * Effets 3D du site vitrine :
 * - les cartes s'inclinent sous la souris, avec un reflet ;
 * - les éléments apparaissent en pivotant quand on fait défiler la page.
 */
export function useDepthEffects() {
  const { pathname } = useLocation()

  // Inclinaison des cartes (souris uniquement : sur téléphone, le défilement reste fluide)
  useEffect(() => {
    if (reducedMotion() || !window.matchMedia('(hover: hover)').matches) return
    let current: HTMLElement | null = null
    const reset = (el: HTMLElement) => {
      el.style.transform = ''
      el.style.removeProperty('--gx')
      el.style.removeProperty('--gy')
      el.classList.remove('tilting')
    }
    const onMove = (e: PointerEvent) => {
      const el = (e.target as Element | null)?.closest<HTMLElement>(TILT) ?? null
      if (current && current !== el) reset(current)
      current = el
      if (!el) return
      const r = el.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width - 0.5
      const y = (e.clientY - r.top) / r.height - 0.5
      el.classList.add('tilting')
      el.style.transform = `perspective(900px) rotateX(${(-y * 10).toFixed(2)}deg) rotateY(${(x * 12).toFixed(2)}deg) translateZ(14px)`
      el.style.setProperty('--gx', `${((x + 0.5) * 100).toFixed(1)}%`)
      el.style.setProperty('--gy', `${((y + 0.5) * 100).toFixed(1)}%`)
    }
    const onOut = (e: PointerEvent) => {
      if (current && !current.contains(e.relatedTarget as Node | null)) {
        reset(current)
        current = null
      }
    }
    document.addEventListener('pointermove', onMove)
    document.addEventListener('pointerout', onOut)
    return () => {
      document.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerout', onOut)
    }
  }, [])

  // Apparition en 3D au défilement (y compris le contenu chargé après coup)
  useEffect(() => {
    if (reducedMotion() || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('in-view')
            io.unobserve(e.target)
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    )
    const scan = () => {
      document.querySelectorAll<HTMLElement>(REVEAL).forEach((el, i) => {
        if (el.dataset.reveal) return
        el.dataset.reveal = '1'
        el.style.setProperty('--delay', `${(i % 4) * 70}ms`)
        el.classList.add('reveal-3d')
        io.observe(el)
      })
    }
    scan()
    const mo = new MutationObserver(scan)
    const main = document.querySelector('main') ?? document.body
    mo.observe(main, { childList: true, subtree: true })
    return () => {
      io.disconnect()
      mo.disconnect()
      // Ce qui n'est pas encore apparu redevient visible, puis sera observé de nouveau si l'effet redémarre.
      document.querySelectorAll<HTMLElement>('.reveal-3d:not(.in-view)').forEach((el) => {
        el.classList.remove('reveal-3d')
        delete el.dataset.reveal
      })
    }
  }, [pathname])
}
