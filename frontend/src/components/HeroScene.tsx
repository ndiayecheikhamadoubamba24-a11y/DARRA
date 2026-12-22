import { useEffect, useRef, useState } from 'react'

/**
 * La mosquée en 3D de l'accueil. Une image fixe est montrée tout de suite ;
 * la scène animée la remplace dès qu'elle est prête (et si l'appareil le permet).
 */
export default function HeroScene({ active }: { active: boolean }) {
  const host = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const handle = useRef<{ setActive: (on: boolean) => void; dispose: () => void } | null>(null)
  const activeRef = useRef(active)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    // Économiseur de données activé : on garde l'image fixe.
    if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    import('../three/mosque')
      .then(({ mountMosque }) => {
        if (cancelled || !canvas.current || !host.current) return
        handle.current = mountMosque(canvas.current, host.current, still, () => setReady(true))
        handle.current.setActive(activeRef.current)
      })
      .catch(() => undefined) // Pas de WebGL : l'image fixe reste affichée.
    return () => {
      cancelled = true
      handle.current?.dispose()
      handle.current = null
    }
  }, [])

  useEffect(() => {
    activeRef.current = active
    handle.current?.setActive(active)
  }, [active])

  return (
    <div ref={host} className={`hero-scene ${ready ? 'ready' : ''}`} aria-hidden="true">
      <canvas ref={canvas} />
    </div>
  )
}
