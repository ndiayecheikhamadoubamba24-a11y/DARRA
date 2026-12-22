import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { canvasTexture, disposeScene, grain, seeded } from './textures'

export type ObjectName = 'coran' | 'causerie' | 'social' | 'jeunesse' | 'sport' | 'lanterne'

const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.6, ...p })
const add = (g: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
  const mesh = new THREE.Mesh(geo, m)
  mesh.position.set(x, y, z)
  mesh.rotation.set(rx, ry, rz)
  g.add(mesh)
  return mesh
}
const wood = (c: string, seed: number) =>
  canvasTexture(256, 256, (x) => {
    const r = seeded(seed)
    x.fillStyle = c
    x.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 90; i++) {
      x.strokeStyle = r() > 0.5 ? 'rgb(40 18 4 / .16)' : 'rgb(255 220 170 / .1)'
      x.lineWidth = 0.6 + r() * 2.4
      const y = r() * 256
      x.beginPath()
      x.moveTo(0, y)
      x.bezierCurveTo(80, y + (r() - 0.5) * 16, 170, y + (r() - 0.5) * 16, 256, y + (r() - 0.5) * 8)
      x.stroke()
    }
  })
const goldMat = () => std({ color: '#e2ad3b', metalness: 0.9, roughness: 0.28 })

/** Lignes d'écriture suggérées (traits abstraits, sans texte réel). */
const page = (flip: boolean) =>
  canvasTexture(256, 340, (c) => {
    const r = seeded(flip ? 5 : 8)
    c.fillStyle = '#fbf3df'
    c.fillRect(0, 0, 256, 340)
    c.strokeStyle = '#c9a227'
    c.lineWidth = 5
    c.strokeRect(20, 20, 216, 300)
    c.strokeStyle = '#1c6a48'
    c.lineWidth = 2
    c.strokeRect(29, 29, 198, 282)
    c.strokeStyle = '#3b2f22'
    c.lineCap = 'round'
    for (let y = 54; y < 300; y += 24) {
      let x = 216
      while (x > 48) {
        const w = 10 + r() * 24
        c.lineWidth = 2.6
        c.beginPath()
        c.moveTo(x, y)
        c.quadraticCurveTo(x - w / 2, y + 5 + r() * 5, Math.max(42, x - w), y - r() * 4)
        c.stroke()
        x -= w + 7
      }
    }
  })

function rehal() {
  const g = new THREE.Group()
  const w1 = std({ map: wood('#8a4b22', 3), roughness: 0.5 })
  const w2 = std({ map: wood('#9a5829', 4), roughness: 0.5 })
  const board = new RoundedBoxGeometry(2.1, 0.1, 1.9, 3, 0.04)
  add(g, board, w1, 0.34, 0.72, 0, 0, 0, 0.72)
  add(g, board, w2, -0.34, 0.72, 0, 0, 0, -0.72)
  const cover = std({ color: '#0c5136', roughness: 0.45 })
  const edge = std({ color: '#f1e3c0' })
  for (const s of [1, -1]) {
    const half = new THREE.Group()
    add(half, new RoundedBoxGeometry(1.3, 0.05, 1.72, 3, 0.02), cover, 0.65, 0, 0)
    // Pages bombées
    const geo = new THREE.BoxGeometry(1.22, 0.16, 1.6, 18, 1, 1)
    const p = geo.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < p.count; i++) {
      const u = (p.getX(i) + 0.61) / 1.22
      if (p.getY(i) > 0) p.setY(i, 0.08 + Math.sin(u * Math.PI * 0.9) * 0.1)
    }
    geo.computeVertexNormals()
    const top = std({ map: page(s < 0), roughness: 0.9 })
    const m = new THREE.Mesh(geo, [edge, edge, top, edge, edge, edge])
    m.position.set(0.62, 0.11, 0)
    half.add(m)
    if (s > 0) half.rotation.z = 0.42
    else {
      half.rotation.order = 'YXZ'
      half.rotation.set(0, Math.PI, 0.42)
    }
    half.position.y = 1.02
    g.add(half)
  }
  add(g, new THREE.BoxGeometry(0.06, 0.015, 1.2), std({ color: '#b3261e' }), 0.05, 1.12, 0.62, 0.35)
  g.rotation.set(0.2, 0, 0)
  return g
}

function causerie() {
  const g = new THREE.Group()
  const rug = canvasTexture(512, 512, (c) => {
    c.fillStyle = '#0d5a3b'
    c.fillRect(0, 0, 512, 512)
    c.strokeStyle = '#e0b23e'
    for (const [w, r] of [[14, 236], [5, 208], [5, 92]]) {
      c.lineWidth = w
      c.beginPath()
      c.arc(256, 256, r, 0, 7)
      c.stroke()
    }
    for (let i = 0; i < 24; i++) {
      c.save()
      c.translate(256, 256)
      c.rotate((i / 24) * 6.283)
      c.fillStyle = i % 2 ? '#e0b23e' : '#f5e6c4'
      c.beginPath()
      c.moveTo(0, -196)
      c.lineTo(14, -174)
      c.lineTo(0, -152)
      c.lineTo(-14, -174)
      c.fill()
      c.restore()
    }
  })
  add(g, new THREE.CylinderGeometry(2.1, 2.1, 0.06, 64), [std({ color: '#c89a2c' }), std({ map: rug, roughness: 0.95 }), std({ color: '#0d5a3b' })] as unknown as THREE.Material, 0, 0, 0)
  const colors = ['#f3e6c8', '#c8553d', '#f3e6c8', '#d9a532', '#f3e6c8', '#c8553d', '#f3e6c8']
  colors.forEach((c, i) => {
    const a = Math.PI * 0.16 + (i / 6) * Math.PI * 1.68 + Math.PI * 0.5
    const m = add(g, new RoundedBoxGeometry(0.62, 0.26, 0.62, 5, 0.12), std({ color: c, roughness: 0.85 }), Math.cos(a) * 1.55, 0.16, Math.sin(a) * 1.55)
    m.rotation.y = -a
  })
  // Pupitre et micro
  const w = std({ map: wood('#8a4b22', 6) })
  add(g, new RoundedBoxGeometry(0.72, 0.95, 0.42, 3, 0.05), w, 0, 0.5, 0.1)
  add(g, new RoundedBoxGeometry(0.86, 0.08, 0.6, 3, 0.03), w, 0, 1.02, 0.12, 0.3)
  add(g, new THREE.BoxGeometry(0.5, 0.05, 0.36), std({ color: '#fbf3df' }), 0, 1.09, 0.14, 0.3)
  add(g, new THREE.CylinderGeometry(0.16, 0.16, 0.03, 24), goldMat(), 0, 0.6, 0.32, Math.PI / 2)
  const metal = std({ color: '#30343a', metalness: 0.8, roughness: 0.35 })
  add(g, new THREE.CylinderGeometry(0.022, 0.022, 0.7, 10), metal, 0.24, 1.38, 0.02, 0.15, 0, 0.12)
  add(g, new THREE.CapsuleGeometry(0.09, 0.14, 8, 16), metal, 0.2, 1.76, 0.1, 0.9)
  return g
}

function social() {
  const g = new THREE.Group()
  const w = std({ map: wood('#b9803f', 9), roughness: 0.7 })
  // Caisse de solidarité
  for (const y of [0.2, 0.52, 0.84]) {
    add(g, new RoundedBoxGeometry(2.3, 0.27, 0.09, 2, 0.02), w, 0, y, 0.72)
    add(g, new RoundedBoxGeometry(2.3, 0.27, 0.09, 2, 0.02), w, 0, y, -0.72)
    add(g, new RoundedBoxGeometry(0.09, 0.27, 1.4, 2, 0.02), w, 1.12, y, 0)
    add(g, new RoundedBoxGeometry(0.09, 0.27, 1.4, 2, 0.02), w, -1.12, y, 0)
  }
  const cloth = std({ map: grain('#efe0bd', 14, 0.09), roughness: 0.95 })
  add(g, new THREE.SphereGeometry(0.5, 24, 18), cloth, -0.62, 0.86, 0.05).scale.set(1, 1.25, 0.95)
  add(g, new THREE.TorusGeometry(0.13, 0.05, 10, 20), std({ color: '#0c5136' }), -0.62, 1.48, 0.05, Math.PI / 2)
  add(g, new THREE.ConeGeometry(0.2, 0.26, 16), cloth, -0.62, 1.62, 0.05, Math.PI)
  const fruit = [['#e07a1f', 0.1, 1.02, 0.3], ['#d94a2b', 0.52, 1.04, 0.32], ['#e9a92b', 0.82, 1.0, 0.0], ['#7fa83a', 0.38, 1.12, -0.16], ['#e07a1f', 0.8, 1.0, -0.38], ['#d94a2b', 0.02, 1.0, -0.32]] as const
  for (const [c, x, y, z] of fruit) add(g, new THREE.SphereGeometry(0.25, 22, 16), std({ color: c, roughness: 0.4 }), x, y, z)
  // Cœur doré
  const h = new THREE.Shape()
  h.moveTo(0, -0.62)
  h.bezierCurveTo(-0.95, 0.02, -0.72, 0.68, -0.33, 0.68)
  h.bezierCurveTo(-0.12, 0.68, 0, 0.5, 0, 0.36)
  h.bezierCurveTo(0, 0.5, 0.12, 0.68, 0.33, 0.68)
  h.bezierCurveTo(0.72, 0.68, 0.95, 0.02, 0, -0.62)
  const heart = add(g, new THREE.ExtrudeGeometry(h, { depth: 0.16, bevelEnabled: true, bevelSize: 0.09, bevelThickness: 0.1, bevelSegments: 8, curveSegments: 24 }), goldMat(), 0.34, 2.02, -0.05, 0, -0.25, -0.08)
  heart.scale.setScalar(0.72)
  return g
}

function jeunesse() {
  const g = new THREE.Group()
  // Tablettes d'apprentissage en bois (àlluwa)
  const tablet = (seed: number, c: string) => {
    const s = new THREE.Shape()
    s.moveTo(-0.55, 0)
    s.lineTo(0.55, 0)
    s.lineTo(0.55, 1.35)
    s.quadraticCurveTo(0.5, 1.72, 0.14, 1.78)
    s.lineTo(0.14, 2.12)
    s.quadraticCurveTo(0, 2.26, -0.14, 2.12)
    s.lineTo(-0.14, 1.78)
    s.quadraticCurveTo(-0.5, 1.72, -0.55, 1.35)
    s.lineTo(-0.55, 0)
    const t = new THREE.Group()
    add(t, new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 3 }), std({ map: wood(c, seed), roughness: 0.65 }))
    const ink = page(seed % 2 === 0)
    add(t, new THREE.PlaneGeometry(0.86, 1.14), std({ map: ink, roughness: 0.95, color: '#f1d9ab' }), 0, 0.76, 0.1)
    return t
  }
  const a = tablet(12, '#a5652f')
  a.position.set(-0.75, 0, -0.1)
  a.rotation.set(-0.16, 0.28, 0.06)
  const b = tablet(13, '#8a4b22')
  b.position.set(0.12, 0, -0.42)
  b.rotation.set(-0.16, -0.08, -0.05)
  g.add(a, b)
  // Livres empilés et calame
  const cols = ['#0c5136', '#c8553d', '#d9a532', '#1c6a7a']
  cols.forEach((c, i) => {
    const k = new THREE.Group()
    add(k, new RoundedBoxGeometry(1.25, 0.24, 0.9, 3, 0.03), std({ color: c, roughness: 0.5 }))
    add(k, new THREE.BoxGeometry(1.2, 0.18, 0.92), std({ color: '#f6ebd0' }), 0.05, 0, 0.01)
    k.position.set(1.1, 0.12 + i * 0.245, 0.42)
    k.rotation.y = [0.12, -0.14, 0.06, -0.22][i]
    g.add(k)
  })
  add(g, new THREE.CylinderGeometry(0.15, 0.19, 0.26, 20), std({ color: '#20333f', roughness: 0.25 }), 1.0, 1.12, 0.42)
  add(g, new THREE.CylinderGeometry(0.025, 0.012, 0.95, 8), std({ color: '#d8b06a' }), 1.1, 1.5, 0.42, 0, 0, -0.3)
  return g
}

function ball() {
  const g = new THREE.Group()
  const ico = new THREE.IcosahedronGeometry(1, 0)
  const pos = ico.attributes.position
  const pent: THREE.Vector3[] = []
  const hex: THREE.Vector3[] = []
  for (let i = 0; i < pos.count; i += 3) {
    const tri = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(pos, i + k).normalize())
    for (const v of tri) if (!pent.some((p) => p.distanceTo(v) < 0.01)) pent.push(v)
    hex.push(tri[0].clone().add(tri[1]).add(tri[2]).normalize())
  }
  ico.dispose()
  const geo = new THREE.SphereGeometry(1.1, 200, 140)
  const p = geo.attributes.position as THREE.BufferAttribute
  const col = new Float32Array(p.count * 3)
  const v = new THREE.Vector3()
  const black = new THREE.Color('#16211c')
  const white = new THREE.Color('#fbfaf5')
  const seam = new THREE.Color('#a9aaa2')
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize()
    const dp = Math.max(...pent.map((c) => c.dot(v)))
    const ds = hex.map((c) => c.dot(v)).sort((x, y) => y - x)
    // Les pentagones sont un peu plus petits que les hexagones
    const a = dp - 0.0285
    const gap = Math.abs(a > ds[0] ? a - ds[0] : ds[0] - Math.max(a, ds[1]))
    const s = Math.max(0, 1 - gap / 0.018)
    const c = (a > ds[0] ? black : white).clone().lerp(seam, s * 0.75)
    c.toArray(col, i * 3)
    p.setXYZ(i, v.x * (1.1 - s * 0.025), v.y * (1.1 - s * 0.025), v.z * (1.1 - s * 0.025))
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
  geo.computeVertexNormals()
  add(g, geo, std({ vertexColors: true, roughness: 0.42 }), 0, 1.1, 0, 0.35, 0.5, 0.2)
  // Pelouse
  add(g, new THREE.CylinderGeometry(2.1, 2.0, 0.16, 48), std({ color: '#3f7d2c', roughness: 1 }), 0, -0.06, 0)
  const r = seeded(21)
  const blade = new THREE.ConeGeometry(0.022, 0.24, 4)
  const im = new THREE.InstancedMesh(blade, std({ color: '#ffffff', roughness: 0.9 }), 2600)
  const o = new THREE.Object3D()
  const c = new THREE.Color()
  for (let i = 0; i < 2600; i++) {
    const a = r() * 6.283
    const d = Math.sqrt(r()) * 2.03
    o.position.set(Math.cos(a) * d, 0.1, Math.sin(a) * d)
    o.rotation.set((r() - 0.5) * 0.7, r() * 3, (r() - 0.5) * 0.7)
    o.scale.set(1, 0.6 + r() * 0.8, 1)
    o.updateMatrix()
    im.setMatrixAt(i, o.matrix)
    im.setColorAt(i, c.setHSL(0.26 + r() * 0.05, 0.55, 0.26 + r() * 0.16))
  }
  g.add(im)
  return g
}

function lantern() {
  const g = new THREE.Group()
  const gold = goldMat()
  const glass = new THREE.MeshBasicMaterial({ map: canvasTexture(8, 128, (c) => {
    const k = c.createLinearGradient(0, 0, 0, 128)
    k.addColorStop(0, '#e08a24')
    k.addColorStop(0.55, '#fff0bd')
    k.addColorStop(1, '#f0a132')
    c.fillStyle = k
    c.fillRect(0, 0, 8, 128)
  }) })
  add(g, new THREE.CylinderGeometry(0.72, 0.6, 1.7, 6, 1, true), glass, 0, 0, 0)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    const bar = add(g, new THREE.CylinderGeometry(0.05, 0.05, 1.76, 8), gold, Math.sin(a) * 0.68, 0, Math.cos(a) * 0.68)
    bar.rotation.set(Math.cos(a) * 0.07, 0, -Math.sin(a) * 0.07)
    // Croisillons
    const f = new THREE.Group()
    for (const s of [-1, 1]) add(f, new THREE.CylinderGeometry(0.02, 0.02, 1.3, 6), gold, 0, 0, 0.6, 0, 0, s * 0.42)
    add(f, new THREE.TorusGeometry(0.19, 0.025, 8, 24), gold, 0, 0, 0.61)
    f.rotation.y = a + Math.PI / 6
    g.add(f)
  }
  add(g, new THREE.CylinderGeometry(0.86, 0.8, 0.13, 6), gold, 0, 0.9, 0)
  add(g, new THREE.CylinderGeometry(0.3, 0.84, 0.55, 6), gold, 0, 1.23, 0)
  add(g, new THREE.SphereGeometry(0.3, 20, 14, 0, 6.3, 0, 1.6), gold, 0, 1.48, 0)
  add(g, new THREE.CylinderGeometry(0.05, 0.05, 0.3, 8), gold, 0, 1.86, 0)
  add(g, new THREE.TorusGeometry(0.15, 0.04, 8, 22), gold, 0, 2.1, 0)
  add(g, new THREE.CylinderGeometry(0.7, 0.76, 0.13, 6), gold, 0, -0.9, 0)
  add(g, new THREE.CylinderGeometry(0.7, 0.2, 0.36, 6), gold, 0, -1.14, 0)
  add(g, new THREE.SphereGeometry(0.13, 14, 10), gold, 0, -1.4, 0)
  return g
}

const BUILD: Record<ObjectName, () => THREE.Group> = { coran: rehal, causerie, social, jeunesse, sport: ball, lanterne: lantern }

/** Dessine les objets demandés avec un seul moteur 3D, puis le libère : la page ne garde que des images. */
export async function renderObjects(names: ObjectName[]): Promise<Partial<Record<ObjectName, string>>> {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  const pmrem = new THREE.PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  const env = pmrem.fromScene(room, 0.04)
  const out: Partial<Record<ObjectName, string>> = {}

  for (const name of names) {
    const tall = name === 'lanterne'
    const [w, h] = tall ? [260, 440] : [760, 520]
    renderer.setSize(w, h, false)
    const scene = new THREE.Scene()
    scene.environment = env.texture
    scene.environmentIntensity = 0.55
    const key = new THREE.DirectionalLight('#ffe3b8', 2.8)
    key.position.set(-3.5, 6, 5)
    key.castShadow = true
    key.shadow.mapSize.setScalar(1024)
    key.shadow.normalBias = 0.03
    Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 })
    scene.add(key)
    const rim = new THREE.DirectionalLight('#bfe6d0', 1.1)
    rim.position.set(5, 3, -4)
    scene.add(rim)
    const obj = BUILD[name]()
    obj.traverse((o) => { o.castShadow = o.receiveShadow = !tall })
    scene.add(obj)
    const bounds = new THREE.Box3().setFromObject(obj)
    if (!tall) {
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ opacity: 0.24 }))
      floor.rotation.x = -Math.PI / 2
      floor.position.y = bounds.min.y + 0.002
      floor.receiveShadow = true
      scene.add(floor)
    }
    // Cadrage automatique sur l'objet
    const camera = new THREE.PerspectiveCamera(26, w / h, 0.1, 60)
    const c = bounds.getCenter(new THREE.Vector3())
    const s = bounds.getSize(new THREE.Vector3())
    const dir = new THREE.Vector3(...(tall ? [0.25, 0.05, 1] : name === 'causerie' ? [0.15, 0.75, 1] : [0.28, 0.42, 1])).normalize()
    const half = Math.tan(((26 / 2) * Math.PI) / 180)
    const dist = Math.max((s.y * 0.5 + (tall ? 0 : s.z * 0.18)) / half, (s.x * 0.5) / (half * (w / h))) * 1.12 + s.z * 0.5
    camera.position.copy(c).addScaledVector(dir, dist)
    camera.lookAt(c)
    renderer.render(scene, camera)
    out[name] = renderer.domElement.toDataURL('image/webp', 0.92)
    disposeScene(scene)
    // Rend la main au navigateur entre deux objets
    await new Promise((r) => setTimeout(r, 0))
  }
  env.dispose()
  disposeScene(room)
  pmrem.dispose()
  renderer.dispose()
  renderer.forceContextLoss()
  return out
}
