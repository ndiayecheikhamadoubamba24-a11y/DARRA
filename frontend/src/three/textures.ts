import * as THREE from 'three'

/** Générateur pseudo-aléatoire stable : la scène est identique à chaque visite. */
export function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

export function canvasTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  draw(cv.getContext('2d')!)
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

/** Enduit ou sable : une teinte de base avec de légères variations. */
export function grain(base: string, seed: number, amount = 0.07, repeat = 1) {
  const r = seeded(seed)
  const t = canvasTexture(256, 256, (c) => {
    c.fillStyle = base
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 60; i++) {
      const x = r() * 256, y = r() * 256, d = 20 + r() * 60
      const g = c.createRadialGradient(x, y, 0, x, y, d)
      g.addColorStop(0, r() > 0.5 ? `rgb(255 255 255 / ${amount})` : `rgb(90 60 20 / ${amount})`)
      g.addColorStop(1, 'rgb(0 0 0 / 0)')
      c.fillStyle = g
      c.fillRect(0, 0, 256, 256)
    }
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = r() > 0.5 ? `rgb(255 255 255 / ${amount * 1.3})` : `rgb(70 45 10 / ${amount * 1.3})`
      c.fillRect(r() * 256, r() * 256, 1.5, 1.5)
    }
  })
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(repeat, repeat)
  return t
}

/** Libère la mémoire graphique de toute une scène. */
export function disposeScene(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh
    m.geometry?.dispose()
    const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : []
    for (const mat of mats) {
      for (const v of Object.values(mat)) if (v instanceof THREE.Texture) v.dispose()
      mat.dispose()
    }
  })
}
