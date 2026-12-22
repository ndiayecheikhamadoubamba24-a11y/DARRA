import * as THREE from 'three'
import { canvasTexture, disposeScene, grain, seeded } from './textures'

const WALL = '#ecd3a4'
const TRIM = '#f8e8c8'

function archPath(p: THREE.Shape | THREE.Path, cx: number, half: number, spring: number, top: number, base = 0) {
  p.moveTo(cx - half, base)
  p.lineTo(cx - half, spring)
  p.bezierCurveTo(cx - half, spring + (top - spring) * 0.62, cx - half * 0.42, top - (top - spring) * 0.16, cx, top)
  p.bezierCurveTo(cx + half * 0.42, top - (top - spring) * 0.16, cx + half, spring + (top - spring) * 0.62, cx + half, spring)
  p.lineTo(cx + half, base)
  p.lineTo(cx - half, base)
}

/** Mur percé d'arcs brisés, avec un encadrement en relief. */
function arcade(count: number, bay: number, height: number, wall: THREE.Material, trim: THREE.Material) {
  const g = new THREE.Group()
  const w = count * bay
  const shape = new THREE.Shape()
  shape.moveTo(-w / 2, 0)
  shape.lineTo(w / 2, 0)
  shape.lineTo(w / 2, height)
  shape.lineTo(-w / 2, height)
  shape.lineTo(-w / 2, 0)
  const half = bay * 0.34
  for (let i = 0; i < count; i++) {
    const cx = -w / 2 + bay * (i + 0.5)
    const hole = new THREE.Path()
    archPath(hole, cx, half, height * 0.46, height * 0.8, 0.02)
    shape.holes.push(hole)

    const frame = new THREE.Shape()
    archPath(frame, cx, half + 0.2, height * 0.46, height * 0.8 + 0.26)
    const inner = new THREE.Path()
    archPath(inner, cx, half, height * 0.46, height * 0.8, 0.02)
    frame.holes.push(inner)
    const fm = new THREE.Mesh(new THREE.ExtrudeGeometry(frame, { depth: 0.12, bevelEnabled: false, curveSegments: 16 }), trim)
    fm.position.z = 0.6
    g.add(fm)
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.6, bevelEnabled: false, curveSegments: 16 })
  scaleUv(geo, 0.12)
  g.add(new THREE.Mesh(geo, wall))
  return g
}

function scaleUv(geo: THREE.BufferGeometry, k: number) {
  const uv = geo.attributes.uv as THREE.BufferAttribute
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * k, uv.getY(i) * k)
}

const box = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) => {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)
  b.position.set(x, y, z)
  return b
}

/** Coupole légèrement en bulbe, avec son croissant doré. */
function dome(r: number, mat: THREE.Material, gold: THREE.Material, drum: THREE.Material) {
  const g = new THREE.Group()
  const pts: THREE.Vector2[] = []
  for (let i = 0; i <= 28; i++) {
    const t = i / 28
    const a = t * Math.PI * 0.5
    pts.push(new THREE.Vector2(Math.max(0.001, r * Math.cos(a) * (1 + 0.1 * Math.sin(t * Math.PI))), r * (1.08 * Math.sin(a) + 0.16 * t ** 5)))
  }
  const base = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.05, r * 1.12, r * 0.42, 24), drum)
  base.position.y = r * 0.21
  const shell = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), mat)
  shell.position.y = r * 0.42
  g.add(base, shell, finial(r * 0.42, gold, r * 1.64))
  return g
}

function finial(s: number, gold: THREE.Material, y: number) {
  const g = new THREE.Group()
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(s * 0.05, s * 0.08, s * 1.3, 8), gold)
  rod.position.y = s * 0.6
  const ball = new THREE.Mesh(new THREE.SphereGeometry(s * 0.19, 14, 10), gold)
  ball.position.y = s * 0.35
  const moon = new THREE.Mesh(new THREE.TorusGeometry(s * 0.3, s * 0.07, 8, 22, Math.PI * 1.5), gold)
  moon.position.y = s * 1.52
  moon.rotation.z = Math.PI * 0.75
  g.add(rod, ball, moon)
  g.position.y = y
  return g
}

function minaret(h: number, m: Record<'wall' | 'trim' | 'dark' | 'copper' | 'gold', THREE.Material>) {
  const g = new THREE.Group()
  const w = 2.9
  g.add(box(w + 0.5, 1.2, w + 0.5, m.trim, 0, 0.6))
  g.add(box(w, h * 0.62, w, m.wall, 0, h * 0.31))
  // Fenêtres hautes et bandeaux
  for (let f = 0; f < 4; f++) {
    const face = new THREE.Group()
    for (const y of [h * 0.3, h * 0.45]) {
      const s = new THREE.Shape()
      archPath(s, 0, 0.3, 0.9, 1.5)
      const win = new THREE.Mesh(new THREE.ShapeGeometry(s, 10), m.dark)
      win.position.set(0, y, w / 2 + 0.02)
      face.add(win)
    }
    for (const x of [-w / 2 + 0.17, w / 2 - 0.17]) face.add(box(0.34, h * 0.62, 0.12, m.trim, x, h * 0.31, w / 2))
    face.rotation.y = (f * Math.PI) / 2
    g.add(face)
  }
  let y = h * 0.62
  const ring = (r1: number, r2: number, hh: number, mat: THREE.Material) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, hh, 8), mat)
    c.rotation.y = Math.PI / 8
    c.position.y = y + hh / 2
    y += hh
    g.add(c)
  }
  const gallery = (r: number, hh: number) => {
    const core = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.62, r * 0.62, hh, 8), m.dark)
    core.position.y = y + hh / 2
    g.add(core)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, hh, 8), m.trim)
      p.position.set(Math.cos(a) * r, y + hh / 2, Math.sin(a) * r)
      g.add(p)
    }
    y += hh
  }
  ring(2.35, 1.85, 0.7, m.trim)
  ring(2.35, 2.35, 0.55, m.wall)
  gallery(1.6, 1.7)
  ring(1.95, 1.8, 0.4, m.trim)
  ring(1.3, 1.35, h * 0.11, m.wall)
  ring(1.65, 1.3, 0.4, m.trim)
  gallery(1.05, 1.2)
  ring(1.3, 1.2, 0.28, m.trim)
  const d = dome(1.02, m.copper, m.gold, m.wall)
  d.position.y = y
  g.add(d)
  return g
}

/** Arbre au feuillage dense : des centaines de petites touffes. */
function tree(seed: number, size: number, leaf: THREE.Material, bark: THREE.Material, count: number) {
  const r = seeded(seed)
  const g = new THREE.Group()
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(size * 0.05, size * 0.09, size * 1.1, 7), bark)
  trunk.position.y = size * 0.55
  g.add(trunk)
  const blobs = Array.from({ length: 7 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2 + r()
    const d = i === 6 ? 0 : size * (0.32 + r() * 0.2)
    return { c: new THREE.Vector3(Math.cos(a) * d, size * (1.15 + r() * 0.5 + (i === 6 ? 0.35 : 0)), Math.sin(a) * d), r: size * (0.36 + r() * 0.12) }
  })
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(size * 0.3, size * 0.3), leaf, count)
  const o = new THREE.Object3D()
  const col = new THREE.Color()
  const v = new THREE.Vector3()
  for (let i = 0; i < count; i++) {
    const b = blobs[i % blobs.length]
    v.set(r() - 0.5, r() - 0.5, r() - 0.5).normalize()
    o.position.copy(b.c).addScaledVector(v, b.r * (0.7 + r() * 0.35))
    o.lookAt(o.position.clone().add(v).add(new THREE.Vector3(r() - 0.5, r() - 0.2, r() - 0.5)))
    o.rotateZ(r() * 6.28)
    o.scale.setScalar(0.7 + r() * 0.7)
    o.updateMatrix()
    im.setMatrixAt(i, o.matrix)
    // Plus clair en haut, plus sombre au cœur
    im.setColorAt(i, col.setHSL(0.24 + r() * 0.06, 0.42, 0.42 + v.y * 0.16 + r() * 0.12))
  }
  g.add(im)
  return g
}

const leafTexture = () => {
  const r = seeded(77)
  return canvasTexture(128, 128, (c) => {
    c.clearRect(0, 0, 128, 128)
    for (let i = 0; i < 34; i++) {
      c.save()
      c.translate(64 + (r() - 0.5) * 84, 64 + (r() - 0.5) * 84)
      c.rotate(r() * 6.28)
      c.fillStyle = `hsl(0 0% ${70 + r() * 30}%)`
      c.beginPath()
      c.ellipse(0, 0, 13, 5.5, 0, 0, 6.28)
      c.fill()
      c.restore()
    }
  })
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

export interface MosqueHandle {
  setActive: (on: boolean) => void
  dispose: () => void
}

/** Scène de l'accueil : la mosquée, le minaret, les arbres et les oiseaux, en fin de journée. */
export function mountMosque(canvas: HTMLCanvasElement, host: HTMLElement, still: boolean, onReady: () => void): MosqueHandle {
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
  scene.fog = new THREE.Fog('#efd9b6', 55, 150)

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
  const wall = std({ map: grain(WALL, 11) })
  const trim = std({ map: grain(TRIM, 23, 0.04) })
  const inside = std({ color: '#b98f58' })
  const dark = std({ color: '#4a3018', roughness: 0.7 })
  const green = std({ color: '#0f7a4d', roughness: 0.38, metalness: 0.15 })
  const copper = std({ color: '#b5572a', roughness: 0.42, metalness: 0.25 })
  const gold = std({ color: '#f0bf45', roughness: 0.28, metalness: 0.75, emissive: '#7a5310', emissiveIntensity: 0.5 })
  const mats = { wall, trim, dark, copper, gold }

  // --- Bâtiment -------------------------------------------------------------
  const mosque = new THREE.Group()
  const H = 6.2
  const bay = 3.4
  const front = arcade(8, bay, H, wall, trim)
  const W = 8 * bay
  const D = 5 * bay
  front.position.set(0, 0.5, D / 2 - 0.6)
  const side = arcade(5, bay, H, wall, trim)
  side.rotation.y = -Math.PI / 2
  side.position.set(-W / 2 + 0.6, 0.5, 0)
  mosque.add(front, side)
  // Mur intérieur derrière la galerie, avec ses portes
  mosque.add(box(W - 5, H, D - 5, inside, 1, H / 2 + 0.5, -1))
  for (let i = 0; i < 6; i++) {
    const s = new THREE.Shape()
    archPath(s, 0, 0.8, 2.3, 3.5)
    const door = new THREE.Mesh(new THREE.ShapeGeometry(s, 10), dark)
    door.position.set(-W / 2 + 5.2 + i * bay, 0.55, (D - 5) / 2 - 0.97)
    mosque.add(door)
  }
  // Soubassement, marches, toit et corniches
  mosque.add(box(W + 1, 0.5, D + 1, trim, 0, 0.25, 0))
  mosque.add(box(W + 2.2, 0.25, D + 2.2, trim, 0, 0.125, 0))
  mosque.add(box(W + 0.5, 0.35, D + 0.5, trim, 0, H + 0.62, 0))
  mosque.add(box(W, 0.9, D, wall, 0, H + 1.2, 0))
  mosque.add(box(W + 0.4, 0.22, D + 0.4, trim, 0, H + 1.72, 0))
  // Merlons
  const merlon = new THREE.Shape()
  merlon.moveTo(-0.32, 0)
  merlon.lineTo(-0.32, 0.4)
  merlon.lineTo(0, 0.85)
  merlon.lineTo(0.32, 0.4)
  merlon.lineTo(0.32, 0)
  const mGeo = new THREE.ExtrudeGeometry(merlon, { depth: 0.24, bevelEnabled: false })
  const nF = 26
  const nS = 16
  const merlons = new THREE.InstancedMesh(mGeo, trim, nF + nS)
  const o = new THREE.Object3D()
  for (let i = 0; i < nF; i++) {
    o.position.set(-W / 2 + 0.5 + (i * (W - 1)) / (nF - 1), H + 1.8, D / 2 - 0.2)
    o.rotation.set(0, 0, 0)
    o.updateMatrix()
    merlons.setMatrixAt(i, o.matrix)
  }
  for (let i = 0; i < nS; i++) {
    o.position.set(-W / 2, H + 1.8, -D / 2 + 0.5 + (i * (D - 1)) / (nS - 1))
    o.rotation.set(0, Math.PI / 2, 0)
    o.updateMatrix()
    merlons.setMatrixAt(nF + i, o.matrix)
  }
  mosque.add(merlons)
  // Coupoles
  const big = dome(4, green, gold, trim)
  big.position.set(3.4, H + 1.6, -1.5)
  mosque.add(big)
  for (const [x, z] of [[-W / 2 + 1.6, D / 2 - 1.6], [W / 2 - 1.6, D / 2 - 1.6]]) {
    const d = dome(1.25, green, gold, trim)
    d.position.set(x, H + 1.7, z)
    mosque.add(d)
  }
  const tower = minaret(27, mats)
  tower.position.set(-6.4, 0, -3.4)
  mosque.add(tower)
  const tower2 = minaret(20, mats)
  tower2.position.set(W / 2 + 1, 0, -D / 2 - 2)
  mosque.add(tower2)
  // Lanternes allumées sous les arcades
  const lampMat = new THREE.MeshBasicMaterial({ color: '#ffd88a' })
  const lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 10, 8), lampMat, 8)
  for (let i = 0; i < 8; i++) {
    o.position.set(-W / 2 + bay * (i + 0.5), H * 0.66, D / 2 - 1.6)
    o.rotation.set(0, 0, 0)
    o.updateMatrix()
    lamps.setMatrixAt(i, o.matrix)
  }
  mosque.add(lamps)
  for (const x of [-8, 0, 8]) {
    const l = new THREE.PointLight('#ffb45a', 26, 12, 1.8)
    l.position.set(x, H * 0.62, D / 2 - 1.7)
    mosque.add(l)
  }
  scene.add(mosque)

  // --- Alentours --------------------------------------------------------------
  const ground = new THREE.Mesh(new THREE.CircleGeometry(150, 48), std({ map: grain('#d9b479', 41, 0.08, 40), roughness: 1 }))
  ground.rotation.x = -Math.PI / 2
  scene.add(ground)
  const path = new THREE.Mesh(new THREE.PlaneGeometry(6, 40), std({ map: grain('#efdcb4', 52, 0.05, 6), roughness: 1 }))
  path.rotation.x = -Math.PI / 2
  path.position.set(0, 0.02, D / 2 + 20)
  scene.add(path)

  const leaf = std({ map: leafTexture(), alphaTest: 0.45, side: THREE.DoubleSide, color: '#b9d487' })
  const bark = std({ color: '#7b5633' })
  const n = small ? 380 : 760
  const place = (seed: number, size: number, x: number, z: number, c = n) => {
    const t = tree(seed, size, leaf, bark, c)
    t.position.set(x, 0, z)
    scene.add(t)
  }
  place(3, 4.6, 12.5, 15.5)
  place(19, 5.2, -21, 3)
  place(31, 5.6, 25, 4)
  place(47, 4.8, -27, -12, n / 2)
  place(58, 5.5, 34, -10, n / 2)
  place(71, 6, -14, -26, n / 2)
  place(83, 6, 14, -28, n / 2)
  // Haies basses
  for (let i = 0; i < 9; i++) {
    const t = tree(100 + i, 1.1, leaf, bark, 90)
    t.position.set(-W / 2 + 1 + i * 3.3 + (i > 3 ? 1.5 : 0), -0.9, D / 2 + 3)
    if (Math.abs(t.position.x) > 3.5) scene.add(t)
  }

  // Nuages
  const puff = puffTexture()
  const clouds = Array.from({ length: 6 }, (_, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, fog: false, opacity: 0.8 }))
    s.scale.set(34 + i * 4, 13 + i, 1)
    s.position.set(-70 + i * 30, 27 + ((i * 7) % 15), -80)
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
    if (!mesh.isMesh || mesh.material === lampMat || mesh.material === birdMat) return
    mesh.castShadow = mesh !== ground && mesh !== path
    mesh.receiveShadow = true
  })

  // --- Caméra ---------------------------------------------------------------
  const camera = new THREE.PerspectiveCamera(32, 2, 0.5, 260)
  let mx = 0, my = 0, tx = 0, ty = 0
  const pose = (t: number) => {
    const a = -0.42 + mx * 0.34 + (still ? 0 : Math.sin(t * 0.16) * 0.05)
    const dist = camera.aspect > 1.5 ? 60 : 66
    camera.position.set(Math.sin(a) * dist, 5.4 - my * 3, Math.cos(a) * dist)
    camera.lookAt(0, camera.aspect > 1.5 ? 13.6 : 13, 0)
  }
  const animateSky = (t: number) => {
    clouds.forEach((c, i) => { c.position.x = ((((-70 + i * 30 + t * 0.35) + 95) % 190) + 190) % 190 - 95 })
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
    // Sur grand écran, la mosquée est décalée à droite pour laisser la place au texte.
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
