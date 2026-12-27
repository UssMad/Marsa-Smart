import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export type PartId = 'caisse' | 'froid' | 'poisson' | 'sonde' | 'boitier' | 'qr'
export const PART_IDS: PartId[] = ['caisse', 'froid', 'poisson', 'sonde', 'boitier', 'qr']

const L = 6, W = 4.2, H = 2.1
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
let seed = 7
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const paint = (w: number, h: number, f: (x: CanvasRenderingContext2D) => void) => { const k = document.createElement('canvas'); k.width = w; k.height = h; f(k.getContext('2d')!); return new THREE.CanvasTexture(k) }

function outline(l: number, w: number, r: number) {
  const s = new THREE.Shape(), x = l / 2, y = w / 2
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y)
  s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y)
  return s
}
/** Paroi aux angles arrondis, légèrement évasée vers le haut comme une vraie caisse à poisson. */
function wall(l: number, w: number, r: number, thick: number, y: number, h: number, bevel = 0.025) {
  const s = outline(l, w, r)
  if (thick) s.holes.push(outline(l - thick * 2, w - thick * 2, Math.max(0.05, r - thick)))
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 10 })
  g.rotateX(-Math.PI / 2); g.translate(0, y, 0)
  return flare(g)
}
function flare<T extends THREE.BufferGeometry>(g: T): T {
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) { const k = 0.93 + 0.07 * Math.min(1, Math.max(0, p.getY(i) / H)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k) }
  g.computeVertexNormals()
  return g
}

/** Sardine : profil réel (dos plat, ventre rond, queue fourchue) et robe peinte. */
function sardine() {
  const N = 34, M = 16, pos: number[] = [], uv: number[] = [], idx: number[] = []
  for (let i = 0; i <= N; i++) {
    const u = i / N, h = Math.max(u > 0.6 ? 0.055 : 0.004, 0.76 * u ** 0.52 * (1 - u) ** 0.78), w = h * 0.52
    for (let j = 0; j <= M; j++) { const a = -Math.PI / 2 + (j / M) * Math.PI * 2, s = Math.sin(a); pos.push(-1.35 + u * 2.35, h * s * (s < 0 ? 1.1 : 0.92), w * Math.cos(a)); uv.push(u, (s + 1) / 2) }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, a + 1, b, b, a + 1, b + 1) }
  const body = new THREE.BufferGeometry()
  body.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); body.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); body.setIndex(idx); body.computeVertexNormals()
  const fin = (pts: [number, number][], z = 0) => {
    const s = new THREE.Shape(); s.moveTo(...pts[0]); pts.slice(1).forEach((p) => s.lineTo(...p)); s.closePath()
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: false }); g.translate(0, 0, z - 0.007)
    const t = g.attributes.uv; for (let i = 0; i < t.count; i++) t.setXY(i, 0.95, 0.8)
    const k = mergeableIndex(g); return k
  }
  return mergeGeometries([body, fin([[0.96, 0.05], [1.42, 0.34], [1.24, 0.0], [1.42, -0.34], [0.96, -0.05]]), fin([[-0.22, 0.28], [0.02, 0.44], [0.16, 0.24]]), fin([[-0.72, -0.16], [-0.36, -0.36], [-0.5, -0.12]], 0.1)])
}
function mergeableIndex(g: THREE.BufferGeometry) { g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i)); g.clearGroups(); return g }

const robe = () => paint(1024, 256, (x) => {
  const g = x.createLinearGradient(0, 0, 0, 256)
  for (const [k, c] of [[0, '#081826'], [0.26, '#12364b'], [0.4, '#2a6376'], [0.47, '#7fa0a6'], [0.56, '#b4c2c5'], [0.75, '#cdd6d6'], [1, '#aeb9bb']] as const) g.addColorStop(k, c)
  x.fillStyle = g; x.fillRect(0, 0, 1024, 256)
  x.lineWidth = 1
  for (let r = 0; r < 20; r++) for (let c = 0; c < 62; c++) { x.strokeStyle = `rgba(${r < 8 ? '180,220,230' : '60,95,110'},${0.1 + rnd() * 0.16})`; x.beginPath(); x.ellipse(205 + c * 13 + (r % 2) * 6.5, 22 + r * 11, 8, 8, 0, -1.2, 1.2); x.stroke() }
  x.fillStyle = 'rgba(12,32,46,.6)'
  for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse(262 + i * 62 + rnd() * 12, 106 + rnd() * 6, 7, 10, 0, 0, 7); x.fill() }
  const head = x.createLinearGradient(0, 0, 215, 0); head.addColorStop(0, 'rgba(58,66,62,.75)'); head.addColorStop(0.7, 'rgba(150,150,120,.3)'); head.addColorStop(1, 'rgba(150,150,120,0)')
  x.fillStyle = head; x.fillRect(0, 0, 215, 256)
  x.strokeStyle = 'rgba(20,38,48,.6)'; x.lineWidth = 4
  for (const e of [196, 166]) { x.beginPath(); x.ellipse(e - 40, 140, 42, 96, 0, -1.25, 1.25); x.stroke() }
  x.beginPath(); x.moveTo(0, 138); x.lineTo(52, 166); x.stroke()
  for (const [rx, ry, c] of [[25, 42, '#c9b77e'], [21, 35, '#e9e2c4'], [13, 23, '#070d12']] as const) { x.fillStyle = c; x.beginPath(); x.ellipse(92, 104, rx, ry, 0, 0, 7); x.fill() }
  x.fillStyle = '#fff'; x.beginPath(); x.ellipse(87, 94, 4, 7, 0, 0, 7); x.fill()
})

/** Modèle illustratif, d'après les visuels du projet. Aucune cote réelle. */
export function createCrate(canvas: HTMLCanvasElement, qr: HTMLCanvasElement, light: boolean) {
  seed = 7
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, light ? 1.5 : 2))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1
  renderer.shadowMap.enabled = !light
  renderer.shadowMap.type = THREE.PCFShadowMap
  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  const env = pmrem.fromScene(new RoomEnvironment(), 0.03)
  scene.environment = env.texture
  scene.environmentIntensity = 0.5
  // Soleil bas du port, reflet froid de la mer, liseré par derrière.
  const key = new THREE.DirectionalLight(0xffdfb8, 2.5); key.position.set(-6, 9, 6)
  const cool = new THREE.DirectionalLight(0x5fd8f5, 1.9); cool.position.set(8, 3, -3)
  const rim = new THREE.DirectionalLight(0x9fe9ff, 1.3); rim.position.set(-3, 4, -8)
  key.castShadow = !light; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03; key.shadow.radius = 5
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 8, bottom: -4, near: 1, far: 26 })
  scene.add(key, cool, rim)
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 120)
  const root = new THREE.Group(); scene.add(root)

  // Grain du plastique et gouttes de condensation.
  const wet = paint(512, 512, (x) => {
    x.fillStyle = '#777'; x.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 5000; i++) { x.fillStyle = `rgba(${rnd() > 0.5 ? 255 : 0},${rnd() > 0.5 ? 255 : 0},128,.05)`; x.fillRect(rnd() * 512, rnd() * 512, 2, 2) }
    for (let i = 0; i < 260; i++) { const r = 1.5 + rnd() ** 3 * 7, a = 8 + rnd() * 496, b = 8 + rnd() * 496, g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, '#fff'); g.addColorStop(0.7, '#ccc'); g.addColorStop(1, 'rgba(119,119,119,0)'); x.fillStyle = g; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill() }
  })
  wet.wrapS = wet.wrapT = THREE.RepeatWrapping; wet.repeat.set(0.42, 0.42)

  const parts: Record<PartId, THREE.MeshStandardMaterial[]> = { caisse: [], froid: [], poisson: [], sonde: [], boitier: [], qr: [] }
  const mat = (part: PartId, color: number, o: THREE.MeshPhysicalMaterialParameters = {}) => { const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.45, emissive: 0x00b4d8, emissiveIntensity: 0, ...o }); parts[part].push(m); return m }
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const b = new THREE.Mesh(g, m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = !light; return b }
  const box = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0, r = 0.06) => mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m, x, y, z)
  const group = (...c: THREE.Object3D[]) => { const g = new THREE.Group(); if (c.length) g.add(...c); root.add(g); return g }

  const blue = mat('caisse', 0x04269a, { roughness: 0.42, envMapIntensity: 0.7, clearcoat: 0.4, clearcoatRoughness: 0.28, bumpMap: wet, bumpScale: 1.6 })
  const deep = mat('caisse', 0x06276f, { roughness: 0.6 })
  const foam = mat('caisse', 0xdfeaf0, { roughness: 0.9 })
  const shell = group(
    mesh(wall(L, W, 0.42, 0.13, 0, H), blue), mesh(wall(L, W, 0.42, 0, 0, 0.14), deep),
    mesh(wall(L + 0.34, W + 0.34, 0.55, 0.3, H - 0.1, 0.18, 0.04), blue), mesh(wall(L + 0.2, W + 0.2, 0.5, 0.12, H - 0.62, 0.09), blue), mesh(wall(L + 0.12, W + 0.12, 0.46, 0.1, 0.02, 0.14), blue),
    mesh(wall(L - 0.3, W - 0.3, 0.32, 0.12, 0.14, H - 0.3), foam),
  )
  for (const s of [-1, 1]) {
    for (const x of [-2.25, -0.75, 0.75, 2.25]) shell.add(mesh(flare(new RoundedBoxGeometry(0.13, H - 0.7, 0.12, 2, 0.04).translate(x, (H - 0.62) / 2 + 0.06, s * (W / 2 + 0.03))), blue))
    for (const z of [-1.1, 1.1]) shell.add(mesh(flare(new RoundedBoxGeometry(0.12, H - 0.7, 0.13, 2, 0.04).translate(s * (L / 2 + 0.03), (H - 0.62) / 2 + 0.06, z)), blue))
    shell.add(box(0.1, 0.27, 1.25, mat('caisse', 0x020b22, { roughness: 1 }), s * (L / 2 + 0.03), H - 0.33, 0, 0.05), box(0.16, 0.06, 1.45, blue, s * (L / 2 + 0.07), H - 0.16, 0, 0.03))
  }
  const lid = group(mesh(wall(L + 0.36, W + 0.36, 0.56, 0, 0, 0.16, 0.05).translate(0, 0, 0), blue), mesh(wall(L - 0.7, W - 0.7, 0.34, 0, 0.19, 0.05, 0.03), blue), mesh(wall(L - 0.4, W - 0.4, 0.3, 0, -0.2, 0.18), foam))
  for (const x of [-1.5, 0, 1.5]) lid.add(box(0.12, 0.06, W - 1.3, deep, x, 0.29, 0, 0.03))

  // Plaques eutectiques : deux au fond, deux contre les petits côtés, avec leurs alvéoles.
  const teal = mat('froid', 0x12b3bd, { roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.2, transparent: true }), dent = mat('froid', 0x0a8792, { roughness: 0.4, transparent: true })
  const plates = group(), base: THREE.Group[] = [], sides: THREE.Group[] = []
  const plate = (w: number, d: number, nx: number, nz: number) => {
    const g = new THREE.Group(); g.add(box(w, 0.2, d, teal, 0, 0, 0, 0.09))
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) g.add(box(0.36, 0.05, 0.2, dent, (i - (nx - 1) / 2) * (w / nx), 0.095, (j - (nz - 1) / 2) * (d / nz) + (i % 2 ? 0.09 : -0.09), 0.024))
    plates.add(g); return g
  }
  for (const s of [-1, 1]) { base.push(plate(2.42, 3.2, 3, 4)); const p = plate(1.2, 3.0, 2, 4); p.rotation.z = s * Math.PI / 2; sides.push(p) }

  const iceMat = mat('froid', 0xbfe4f6, { roughness: 0.05, transparent: true, opacity: 0.82, flatShading: true, clearcoat: 1, envMapIntensity: 1.7 })
  const iceCount = light ? 260 : 520
  const ice = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.15, 0), iceMat, iceCount), o = new THREE.Object3D()
  for (let i = 0; i < iceCount; i++) {
    const top = i < iceCount * 0.62, x = (rnd() - 0.5) * 5.1, z = (rnd() - 0.5) * 3.35, edge = Math.max(Math.abs(x) / 2.55, Math.abs(z) / 1.68)
    o.position.set(x, top ? 1.42 + edge ** 3 * 0.42 + rnd() * 0.14 : 0.45 + rnd() * 0.95, z); o.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); o.scale.set(0.6 + rnd() * 0.8, 0.6 + rnd() * 0.6, 0.6 + rnd() * 0.8); o.updateMatrix(); ice.setMatrixAt(i, o.matrix)
  }
  const iceBed = group(ice)

  const coat = robe(); coat.colorSpace = THREE.SRGBColorSpace; coat.anisotropy = 8
  const skin = mat('poisson', 0xffffff, { map: coat, roughness: 0.3, metalness: 0.32, clearcoat: 0.9, clearcoatRoughness: 0.16, envMapIntensity: 0.95, side: THREE.DoubleSide })
  const rows = 9, fishes = new THREE.InstancedMesh(sardine(), skin, rows * 4)
  let n = 0
  for (const layer of [0, 1]) for (const col of [-1, 1]) for (let i = 0; i < rows; i++) {
    o.position.set(col * 1.27 + (rnd() - 0.5) * 0.14 + (i - 4) * 0.02, 1.28 + layer * 0.33 + rnd() * 0.04, -1.36 + i * 0.335 + (rnd() - 0.5) * 0.05)
    o.rotation.set(-1.02 + (rnd() - 0.5) * 0.14, (rnd() - 0.5) * 0.09 + 0.05, (rnd() - 0.5) * 0.05); o.scale.setScalar(0.9 + rnd() * 0.09); o.updateMatrix(); fishes.setMatrixAt(n, o.matrix)
    fishes.setColorAt(n++, new THREE.Color().setHSL(0.53, 0.12, 0.86 + rnd() * 0.12))
  }
  fishes.castShadow = fishes.receiveShadow = !light
  const bed = group(fishes)

  const steel = mat('sonde', 0xd5dee3, { metalness: 1, roughness: 0.2 })
  const tip = mesh(new THREE.CapsuleGeometry(0.075, 0.8, 6, 16), steel); tip.rotation.z = Math.PI / 2; tip.position.set(0.55, 2.02, 0.15)
  const sleeve = mesh(new THREE.CylinderGeometry(0.06, 0.085, 0.28, 14), mat('sonde', 0x11171b, { roughness: 0.7 })); sleeve.rotation.z = -Math.PI / 2; sleeve.position.set(1.1, 2.02, 0.15)
  const probe = group(tip, sleeve)
  const cable = mesh(new THREE.BufferGeometry(), mat('sonde', 0x10181d, { roughness: 0.65 })); root.add(cable)

  // Boîtier clipsé sur le rebord, comme sur les visuels.
  const DEV = new THREE.Vector3(1.55, H - 0.42, W / 2 + 0.36)
  const abs = mat('boitier', 0xcfd7dc, { roughness: 0.5, bumpMap: wet, bumpScale: 0.5 }), led = new THREE.MeshBasicMaterial({ color: 0x35e0ff })
  const device = group(box(0.86, 1.28, 0.36, abs, 0, 0, 0, 0.15), box(0.7, 0.16, 0.74, abs, 0, 0.62, -0.28, 0.07), box(0.7, 0.42, 0.12, abs, 0, 0.46, -0.6, 0.05), box(0.075, 0.46, 0.03, led, 0, -0.05, 0.185, 0.013))
  const blob = (inner: string) => paint(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, inner); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128) })
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: blob('rgba(53,224,255,.8)'), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); glow.position.set(0, -0.05, 0.24); glow.scale.set(0.55, 1, 1); device.add(glow)
  const rings = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.016, 6, 40, Math.PI * 0.6), new THREE.MeshBasicMaterial({ color: 0x35e0ff, transparent: true, opacity: 0 })); m.rotation.z = Math.PI * 0.2; m.position.set(0, 0.72, 0); device.add(m); return m })

  const tex = new THREE.CanvasTexture(qr); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4
  const label = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.05), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }))
  const sticker = group(box(1.18, 1.18, 0.03, mat('qr', 0xffffff), 0, 0, -0.022, 0.014), label)

  const shade = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 8), new THREE.MeshBasicMaterial({ map: blob('rgba(0,6,12,.8)'), transparent: true, depthWrite: false })); shade.rotation.x = -Math.PI / 2; shade.position.y = -0.04; root.add(shade)
  const mistMap = blob('rgba(190,240,255,.5)'), puffs = light ? 5 : 10
  const mist = Array.from({ length: puffs }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: mistMap, transparent: true, depthWrite: false, opacity: 0 })); s.userData = { x: (rnd() - 0.5) * 4, z: (rnd() - 0.5) * 2.4, k: i / puffs }; root.add(s); return s })

  let p = 0, target = 0, turn = 0, vel = 0, tilt = 0, drag = false, mix = 0, wantIce = false, focus: PartId | null = null, back = false, cw = 1, ch = 1, t = 0
  const anchor = Object.fromEntries(PART_IDS.map((k) => [k, new THREE.Vector3()])) as Record<PartId, THREE.Vector3>
  const v = new THREE.Vector3(), look = new THREE.Vector3(0, 1.1, 0), aim = new THREE.Vector3()
  let near = 0, lastPose = ''

  function pose() {
    const e = smooth(0.1, 0.62, p), up = smooth(0.02, 0.34, p)
    lid.position.set(0, H + 0.16 + up * 1.25 + e * 2.9, -up * (1 - e) * 0.5); lid.rotation.x = -up * (1 - e) * 0.32
    base.forEach((g, i) => g.position.set((i ? 1 : -1) * (1.25 + e * 0.12), 0.42 + e * 1.55, 0))
    sides.forEach((g, i) => g.position.set((i ? 1 : -1) * (2.52 + e * 1.55), 1.12 + e * 1.0, 0))
    // Passage de A à B : les plaques s'enfoncent, la glace monte, puis l'inverse.
    plates.visible = mix < 0.99; plates.position.y = -mix * 0.9; teal.opacity = dent.opacity = 1 - mix
    iceBed.visible = mix > 0.01; iceBed.position.y = e * 1.45 - (1 - mix) * 0.7; iceMat.opacity = 0.74 * mix
    bed.position.y = e * 2.35 + Math.sin(mix * Math.PI) * 0.35; probe.position.y = e * 3.25
    device.position.copy(DEV).add(v.set(e * 0.35, e * 0.3, e * 1.45))
    sticker.position.set(-1.5, H / 2 - 0.12, W / 2 + 0.12 + e * 0.9); sticker.rotation.x = -0.065 * (1 - e)
    const a = new THREE.Vector3(1.2, 2.02 + probe.position.y, 0.15), b = device.position.clone().add(v.set(0, 0.55, -0.2)), id = `${p.toFixed(4)}`
    if (id !== lastPose) {
      lastPose = id; cable.geometry.dispose()
      cable.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, new THREE.Vector3(1.45, Math.max(a.y, H + 0.12) + 0.1, 0.9), new THREE.Vector3(b.x, Math.max(b.y, H) + 0.36, (0.9 + b.z) / 2 + 0.25), b]), 28, 0.035, 7)
    }
    anchor.caisse.set(-L / 2, H * 0.55, W / 2 - 0.2); anchor.froid.set(wantIce ? 2.1 : 2.5 + e * 1.55, 1.5 + e * 1.2, 0.3); anchor.poisson.set(-1.4, 1.75 + bed.position.y, 0.5)
    anchor.sonde.set(0.5, 2.1 + probe.position.y, 0.2); anchor.boitier.copy(device.position).add(v.set(0.3, -0.35, 0.2)); anchor.qr.copy(sticker.position).add(v.set(-0.35, -0.45, 0.1))
    return e
  }

  return {
    set progress(x: number) { target = x },
    set cooling(k: 'plates' | 'ice') { wantIce = k === 'ice' },
    set focus(k: PartId | null) { focus = k },
    grab() { drag = true; vel = 0; back = false },
    move(dx: number, dy: number) { vel = dx * 0.009; turn += vel; tilt = Math.max(-0.35, Math.min(0.5, tilt + dy * 0.004)) },
    release() { drag = false },
    recenter() { vel = 0; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); back = true },
    resize(w: number, h: number) { cw = w; ch = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix() },
    /** Avance d'une image et place les repères à l'écran. */
    frame(dt: number, frozen: boolean, place: (id: PartId, x: number, y: number) => void) {
      const ease = (k: number) => (frozen ? 1 : 1 - Math.exp(-dt * k))
      t += frozen ? 0 : dt
      p += (target - p) * ease(9); mix += ((wantIce ? 1 : 0) - mix) * ease(6)
      if (back) { turn -= turn * ease(6); tilt -= tilt * ease(6); if (Math.abs(turn) + Math.abs(tilt) < 0.002) back = false }
      else if (!drag) { turn += vel; vel *= Math.exp(-dt * 3.2) }
      root.rotation.set(tilt, -0.46 + turn + Math.sin(t * 0.32) * 0.34, 0)
      root.position.y = Math.sin(t * 0.9) * 0.07; shade.position.y = -0.04 - root.position.y
      const e = pose()
      root.updateMatrixWorld()
      const r = cw / ch
      // La caméra se rapproche de la pièce choisie sans perdre l'ensemble de vue.
      aim.set(0, (r < 1.1 ? 0.95 : 0.6) + e * (r < 1.1 ? 1.75 : 1.45), 0); near += ((focus ? 1 : 0) - near) * ease(3.5)
      if (focus) aim.lerp(v.copy(anchor[focus]).applyMatrix4(root.matrixWorld), 0.26)
      look.lerp(aim, ease(3.5))
      const fit = r < 1 ? 1.0 / Math.max(0.42, r) : r < 1.35 ? 1.16 : 1, dist = (14.6 + e * 8) * fit * (1 - near * 0.1), el = 0.5 - e * 0.16
      camera.position.set(look.x * 0.6, Math.sin(el) * dist + 0.8 + e * 1.4, Math.cos(el) * dist); camera.lookAt(look)
      for (const id of PART_IDS) for (const m of parts[id]) m.emissiveIntensity += ((focus === id && id !== 'caisse' ? 0.2 : focus === id ? 0.07 : 0) - m.emissiveIntensity) * ease(6)
      const beat = 0.65 + 0.35 * Math.sin(t * 3)
      led.color.setHex(0x35e0ff).multiplyScalar(beat); (glow.material as THREE.SpriteMaterial).opacity = beat * 0.75
      rings.forEach((m, i) => { const k = frozen ? 0.25 + i * 0.25 : (t * 0.45 + i / 3) % 1; m.scale.setScalar(0.5 + k * 1.7); (m.material as THREE.MeshBasicMaterial).opacity = Math.sin(k * Math.PI) * 0.8 })
      mist.forEach((s) => { const k = (s.userData.k + t * 0.09) % 1; s.position.set(s.userData.x * (1 + k * 0.3), 1.7 + e * 1.3 + k * 1.3, s.userData.z); s.scale.setScalar(1.3 + k * 2); (s.material as THREE.SpriteMaterial).opacity = Math.sin(k * Math.PI) * 0.26 * smooth(0.04, 0.2, p) })
      renderer.render(scene, camera)
      for (const id of PART_IDS) { v.copy(anchor[id]).applyMatrix4(root.matrixWorld).project(camera); place(id, (v.x * 0.5 + 0.5) * cw, (0.5 - v.y * 0.5) * ch) }
    },
    /** Prépare les matières et les images sans bloquer le défilement. Les pièces masquées sont montrées le temps de la compilation. */
    async warm() {
      const hidden: THREE.Object3D[] = [], maps = new Set<THREE.Texture>()
      scene.traverse((x) => { if (!x.visible) { hidden.push(x); x.visible = true } for (const k of [(x as THREE.Mesh).material].flat()) if (k) for (const m of Object.values(k)) if (m instanceof THREE.Texture && m.image) maps.add(m) })
      const ready = renderer.compileAsync(scene, camera)
      hidden.forEach((x) => { x.visible = false })
      await ready
      for (const m of maps) { renderer.initTexture(m); await new Promise((r) => setTimeout(r)) }
    },
    refreshQr() { tex.needsUpdate = true },
    dispose() {
      scene.traverse((x) => { const m = x as THREE.Mesh; m.geometry?.dispose(); for (const k of [m.material].flat()) if (k) { (k as THREE.MeshBasicMaterial).map?.dispose(); k.dispose() } })
      env.dispose(); pmrem.dispose(); wet.dispose(); renderer.dispose()
    },
  }
}
