import * as THREE from 'three'
import { canvasTexture, disposeScene, grain, seeded } from './textures'

const PEAK = { x: 14, z: -100 }

/** Relief de l'île : le Teide au centre, des collines, puis la côte. */
function landHeight(x: number, z: number) {
  const dx = x - PEAK.x
  const dz = (z - PEAK.z) * 1.25
  const r = Math.hypot(dx, dz)
  const a = Math.atan2(dz, dx)
  const ridge = Math.sin(a * 9 + r * 0.05) * 0.5 + Math.sin(a * 17 - r * 0.09) * 0.3 + Math.sin(a * 31 + r * 0.16) * 0.2
  const cone = Math.min(39.5 + Math.sin(a * 5) * 0.5, 45 * Math.max(0, 1 - r / 92) ** 2.1)
  const hills = 5 + 3.4 * Math.sin(x * 0.061 + 1.3) * Math.cos(z * 0.09) + 2 * Math.sin(x * 0.15 + z * 0.12) + 0.8 * Math.sin(x * 0.41 - z * 0.3)
  const rough = ridge * Math.min(3, r * 0.09) * Math.max(0, 1 - r / 100)
  const shore = -38 + 4 * Math.sin(x * 0.045) + 2 * Math.sin(x * 0.13 + 2)
  const inland = THREE.MathUtils.smoothstep(shore - z, -1, 26)
  const ends = 1 - THREE.MathUtils.smoothstep(Math.abs(x - 6), 95, 150)
  return (cone + hills + rough) * inland * ends + 0.9 * THREE.MathUtils.smoothstep(shore - z, -1, 3) * ends - 0.6
}

function island(small: boolean) {
  const geo = new THREE.PlaneGeometry(320, 130, small ? 170 : 260, small ? 80 : 120)
  geo.rotateX(-Math.PI / 2)
  geo.translate(6, 0, -92)
  const p = geo.attributes.position as THREE.BufferAttribute
  for (let i = 0; i < p.count; i++) p.setY(i, landHeight(p.getX(i), p.getZ(i)))
  geo.computeVertexNormals()
  const n = geo.attributes.normal
  const colors = new Float32Array(p.count * 3)
  const [sand, low, mid, high, snow, c] = ['#cdb384', '#5f8a45', '#9c8250', '#80543c', '#ffffff', '#000'].map((v) => new THREE.Color(v))
  const r = seeded(5)
  const step = THREE.MathUtils.smoothstep
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) + (r() - 0.5) * 1.4
    c.copy(sand).lerp(low, step(y, 0.8, 2.4)).lerp(mid, step(y, 8, 15)).lerp(high, step(y, 15, 24))
    c.lerp(snow, step(y + n.getY(i) * 4, 32, 35) * 0.95)
    c.multiplyScalar(0.92 + r() * 0.14)
    c.toArray(colors, i * 3)
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }))
}

/** Petites maisons blanches aux toits de tuiles, le long de la côte. */
function village() {
  const r = seeded(29)
  const count = 64
  const walls = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.9 }), count)
  const roofGeo = new THREE.ConeGeometry(0.78, 0.5, 4)
  roofGeo.rotateY(Math.PI / 4)
  const roofs = new THREE.InstancedMesh(roofGeo, new THREE.MeshStandardMaterial({ color: '#bf6238', roughness: 0.9 }), count)
  const o = new THREE.Object3D()
  const tints = ['#fffaf0', '#fff3dc', '#f7e3c0', '#f3cfae', '#fdfdfd'].map((v) => new THREE.Color(v))
  for (let i = 0; i < count; i++) {
    const x = -62 + (i / count) * 132 + r() * 3
    const z = -44 - r() * 13 + 4 * Math.sin(x * 0.045) * -1
    const w = 1.7 + r() * 1.3
    const h = 1.5 + r() * 1.5
    const y = landHeight(x, z)
    if (y < 0.4) o.scale.setScalar(0)
    else o.scale.set(w, h, w)
    o.position.set(x, y + h / 2 - 0.2, z)
    o.rotation.y = (r() - 0.5) * 0.7
    o.updateMatrix()
    walls.setMatrixAt(i, o.matrix)
    walls.setColorAt(i, tints[i % tints.length])
    o.position.y = y + h - 0.2 + 0.24 * w * 0.5
    if (y >= 0.4) o.scale.set(w, w * 0.8, w)
    o.updateMatrix()
    roofs.setMatrixAt(i, o.matrix)
  }
  const g = new THREE.Group()
  g.add(walls, roofs)
  return g
}

/** Palme : une nervure courbée et ses folioles. */
function frondGeometry(len: number) {
  const pos: number[] = []
  const n = 26
  for (let i = 0; i < n; i++) {
    const at = (t: number) => [t * len, Math.sin(t * 2.5) * len * 0.24 - t * t * len * 0.42]
    const [x, y] = at(i / n)
    const [x2, y2] = at((i + 1) / n)
    const l = len * 0.3 * Math.sin(Math.PI * Math.min(1, 0.14 + (i / n) * 0.86)) ** 0.7
    for (const s of [-1, 1]) pos.push(x, y, 0, x2, y2, 0, x2 + l * 0.35, y2 - l * 0.45, s * l * 0.85)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.computeVertexNormals()
  return g
}

/** Palmier des Canaries. La couronne est renvoyée à part pour bouger avec le vent. */
function palm(seed: number, h: number, bark: THREE.Material, leaf: THREE.Material) {
  const r = seeded(seed)
  const g = new THREE.Group()
  const bend = (r() - 0.5) * 2.4
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(), new THREE.Vector3(bend * 0.1, h * 0.55, 0), new THREE.Vector3(bend, h, 0))
  for (let i = 0; i < 22; i++) {
    const a = curve.getPoint(i / 22)
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.42 - i * 0.004, 0.33 - i * 0.004, h / 21, 9), bark)
    ring.position.copy(a)
    ring.position.y += h / 44
    g.add(ring)
  }
  const crown = new THREE.Group()
  crown.position.copy(curve.getPoint(1))
  const geo = frondGeometry(h * 0.44)
  const fronds = new THREE.InstancedMesh(geo, leaf, 34)
  const o = new THREE.Object3D()
  const col = new THREE.Color()
  for (let i = 0; i < 34; i++) {
    const up = i / 34
    o.rotation.set(0, i * 2.4, -0.55 + up * 1.35 + (r() - 0.5) * 0.2, 'YXZ')
    o.scale.setScalar(0.85 + r() * 0.3)
    o.updateMatrix()
    fronds.setMatrixAt(i, o.matrix)
    fronds.setColorAt(i, col.setHSL(0.25 + r() * 0.05, 0.45, 0.3 + up * 0.16))
  }
  const heart = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10), bark)
  crown.add(fronds, heart)
  g.add(crown)
  return { g, crown }
}

/** Vagues : carte de relief qui se répète sans raccord. */
function waveNormals() {
  const S = 256
  const waves = [[1, 3, 1, 0.4], [-2, 5, 0.7, 2], [3, 8, 0.45, 4], [-5, 11, 0.3, 1], [7, 17, 0.2, 3], [-11, 23, 0.13, 5]]
  const cv = document.createElement('canvas')
  cv.width = cv.height = S
  const c = cv.getContext('2d')!
  const img = c.createImageData(S, S)
  const k = (Math.PI * 2) / S
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let dx = 0, dy = 0
    for (const [a, b, amp, ph] of waves) {
      const v = Math.cos((a * x + b * y) * k + ph) * amp
      dx += v * a * 0.05
      dy += v * b * 0.05
    }
    const l = Math.hypot(dx, dy, 1)
    img.data.set([(-dx / l * 0.5 + 0.5) * 255, (-dy / l * 0.5 + 0.5) * 255, (1 / l * 0.5 + 0.5) * 255, 255], (y * S + x) * 4)
  }
  c.putImageData(img, 0, 0)
  const t = new THREE.CanvasTexture(cv)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(60, 30)
  t.anisotropy = 8
  return t
}

const puffTexture = () =>
  canvasTexture(256, 128, (c) => {
    const r = seeded(9)
    for (let i = 0; i < 26; i++) {
      const x = 40 + r() * 176, y = 74 - Math.sin(((x - 40) / 176) * Math.PI) * 26 * r(), d = 16 + r() * 24
      const g = c.createRadialGradient(x, y, 0, x, y, d)
      g.addColorStop(0, 'rgb(255 250 240 / .42)')
      g.addColorStop(1, 'rgb(255 250 240 / 0)')
      c.fillStyle = g
      c.fillRect(0, 0, 256, 128)
    }
  })

export interface SceneHandle {
  setActive: (on: boolean) => void
  dispose: () => void
}

/** Scène de l'accueil : Tenerife, avec le Teide, la mer, un village et des palmiers. */
export function mountTenerife(canvas: HTMLCanvasElement, host: HTMLElement, still: boolean, onReady: () => void): SceneHandle {
  const small = window.innerWidth < 760
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.5 : 1.75))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.02
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.shadowMap.autoUpdate = false

  const scene = new THREE.Scene()
  const sky = canvasTexture(8, 512, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 512)
    g.addColorStop(0, '#5c93cf')
    g.addColorStop(0.45, '#a9c9e6')
    g.addColorStop(0.72, '#f3dfbd')
    g.addColorStop(1, '#f5cf97')
    c.fillStyle = g
    c.fillRect(0, 0, 8, 512)
  })
  scene.background = sky
  scene.fog = new THREE.Fog('#dfe0dc', 110, 420)

  scene.add(new THREE.HemisphereLight('#cfe2ff', '#c79a5e', 1.25))
  const sun = new THREE.DirectionalLight('#ffdca6', 3.1)
  sun.position.set(-20, 24, 30)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048)
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.05
  Object.assign(sun.shadow.camera, { left: -30, right: 34, top: 30, bottom: -20, near: 1, far: 110 })
  scene.add(sun)

  const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.9, ...p })

  // --- L'île et la mer ------------------------------------------------------
  const land = island(small)
  scene.add(land, village())
  const normals = waveNormals()
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(900, 900),
    std({ color: '#1f7fa3', roughness: 0.3, metalness: 0.1, normalMap: normals, normalScale: new THREE.Vector2(0.55, 0.55) }),
  )
  water.rotation.x = -Math.PI / 2
  scene.add(water)

  // --- Le rivage, au premier plan ---------------------------------------------
  const beachGeo = new THREE.SphereGeometry(1, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2)
  const beach = new THREE.Mesh(beachGeo, std({ map: grain('#dcbd86', 41, 0.08, 10), roughness: 1 }))
  beach.scale.set(40, 1.7, 15)
  beach.position.set(8, -0.1, 27)
  scene.add(beach)
  const bark = std({ color: '#8a6a47' })
  const leaf = std({ color: '#ffffff', side: THREE.DoubleSide, roughness: 0.65 })
  const crowns = ([[3, 15.5, -8.5, 21], [8, 11.5, -13, 17], [15, 13, 19, 22], [21, 16, 25, 16]] as const).map(([seed, h, x, z]) => {
    const t = palm(seed, h, bark, leaf)
    t.g.position.set(x, 1.1, z)
    scene.add(t.g)
    return t.crown
  })

  // Nuages
  const puff = puffTexture()
  const clouds = Array.from({ length: 6 }, (_, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, fog: false, opacity: 0.8 }))
    s.scale.set(62 + i * 7, 20 + i * 2, 1)
    s.position.set(-130 + i * 52, 34 + ((i * 11) % 26), i % 2 ? -72 : -170)
    scene.add(s)
    return s
  })

  // Oiseaux
  const wing = new THREE.BufferGeometry()
  wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.16, 0, 0, 0.16, 0.95, 0, 0.1], 3))
  const birdMat = new THREE.MeshBasicMaterial({ color: '#3a3a40', side: THREE.DoubleSide })
  const birds = Array.from({ length: 9 }, (_, i) => {
    const g = new THREE.Group()
    const a = new THREE.Mesh(wing, birdMat)
    const b = new THREE.Mesh(wing, birdMat)
    b.scale.x = -1
    g.add(a, b)
    scene.add(g)
    return { g, a, b, k: i }
  })

  scene.traverse((m) => {
    const mesh = m as THREE.Mesh
    if (!mesh.isMesh || mesh.material === birdMat) return
    mesh.castShadow = mesh !== land && mesh !== water && mesh !== beach
    mesh.receiveShadow = mesh !== water
  })

  // --- Caméra ---------------------------------------------------------------
  const camera = new THREE.PerspectiveCamera(32, 2, 0.5, 600)
  let mx = 0, my = 0, tx = 0, ty = 0
  const pose = (t: number) => {
    const a = mx * 0.2 + (still ? 0 : Math.sin(t * 0.16) * 0.03)
    const dist = 60
    camera.position.set(Math.sin(a) * dist, 7.5 - my * 3, Math.cos(a) * dist)
    camera.lookAt(0, 13.5, 0)
  }
  const animateSky = (t: number) => {
    normals.offset.set(t * 0.012, t * 0.03)
    crowns.forEach((c, i) => { c.rotation.set(Math.sin(t * 0.9 + i) * 0.03, 0, Math.sin(t * 0.7 + i * 2) * 0.045) })
    clouds.forEach((c, i) => { c.position.x = ((((-130 + i * 52 + t * 0.6) + 156) % 312) + 312) % 312 - 156 })
    for (const { g, a, b, k } of birds) {
      const p = t * 0.12 + k * 0.07 + (k % 3) * 0.05
      g.position.set(Math.cos(p) * (19 + (k % 3) * 2), 24 + Math.sin(p * 2 + k) * 1.4 + (k % 4) * 0.7, Math.sin(p) * 13 - 6)
      g.rotation.y = -p
      const f = Math.sin(t * 7 + k * 1.7) * 0.55
      a.rotation.z = f
      b.rotation.z = -f
    }
  }

  let raf = 0
  let on = true
  let inView = true
  let first = true
  let last = 0
  const draw = (now: number) => {
    const t = now / 1000
    const dt = Math.min(0.1, t - last)
    last = t
    const k = 1 - Math.exp(-dt * 3.2)
    mx += (tx - mx) * k
    my += (ty - my) * k
    pose(t)
    animateSky(t)
    renderer.render(scene, camera)
    if (first) {
      first = false
      onReady()
    }
  }
  // Appareil modeste : on réduit d'abord la finesse de l'image, puis on fige la scène.
  let ratio = renderer.getPixelRatio()
  let frozen = false
  let slow = 0
  let prev = 0
  const watch = (now: number) => {
    const gap = now - prev
    prev = now
    if (gap > 200) return // onglet en pause : ne compte pas
    slow = gap > 38 ? slow + 1 : Math.max(0, slow - 1)
    if (slow < 45) return
    slow = 0
    if (ratio > 0.8) {
      ratio = Math.max(0.75, ratio * 0.7)
      renderer.setPixelRatio(ratio)
      resize()
    } else frozen = true
  }
  const loop = (now: number) => {
    watch(now)
    if (frozen) return
    draw(now)
    raf = requestAnimationFrame(loop)
  }
  const sync = () => {
    cancelAnimationFrame(raf)
    raf = 0
    if (!still && !frozen && on && inView && !document.hidden) raf = requestAnimationFrame(loop)
  }
  const resize = () => {
    const w = host.clientWidth
    const h = host.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    // Sur grand écran, le Teide est décalé à droite pour laisser la place au texte.
    const shift = camera.aspect > 1.5 ? 0.09 : 0
    camera.setViewOffset(w, h, -shift * w, 0, w, h)
    camera.updateProjectionMatrix()
    draw(performance.now())
  }
  const onMove = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return
    tx = e.clientX / window.innerWidth - 0.5
    ty = e.clientY / window.innerHeight - 0.5
  }
  const onTilt = (e: DeviceOrientationEvent) => {
    if (e.gamma == null || e.beta == null) return
    tx = Math.max(-0.5, Math.min(0.5, e.gamma / 50))
    ty = Math.max(-0.5, Math.min(0.5, (e.beta - 45) / 60))
  }
  renderer.shadowMap.needsUpdate = true
  const ro = new ResizeObserver(resize)
  ro.observe(host)
  const io = new IntersectionObserver(([e]) => { inView = e.isIntersecting; sync() })
  io.observe(host)
  if (!still) {
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('deviceorientation', onTilt)
    document.addEventListener('visibilitychange', sync)
  }
  resize()
  sync()

  return {
    setActive: (v) => { on = v; sync() },
    dispose: () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('deviceorientation', onTilt)
      document.removeEventListener('visibilitychange', sync)
      sky.dispose()
      disposeScene(scene)
      renderer.dispose()
    },
  }
}
