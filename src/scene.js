import * as T from 'three'
import { OrbitControls } from '../lib/OrbitControls.js'
import { $, mobileLayout, bindControls } from './controls.js'

const view = $('view')
const renderer = new T.WebGLRenderer({ antialias: true, alpha: true })
const compact = matchMedia('(max-width:780px), (max-height:480px)')
renderer.setPixelRatio(Math.min(devicePixelRatio, compact.matches ? 1.5 : 2))
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
view.append(renderer.domElement)
const scene = new T.Scene(),
  camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 80)
const controls = new OrbitControls(camera, renderer.domElement)
Object.assign(controls, {
  enablePan: false,
  enableZoom: false,
  minZoom: 1,
  maxZoom: 1,
  maxPolarAngle: 1.43,
})
const V = (...p) => new T.Vector3(...p)
function texture(color, wood = false) {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const ctx = c.getContext('2d')
  ctx.fillStyle = color
  ctx.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 36000; i++) {
    ctx.fillStyle = Math.random() < 0.5 ? '#54270411' : '#ffffff19'
    ctx.fillRect(Math.random() * 512, Math.random() * 512, wood ? 14 : 2, 1.5)
  }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}
function material(map) {
  return new T.MeshStandardMaterial({ map, roughness: 0.9 })
}
const w = 1.65,
  d = 2.95,
  h = 1.9,
  n = 0.4,
  k = 0.75
const plinth = 0.05,
  baseH = 0.08,
  finish = 0.032
const area = w * k + (w - n) * (d - k)
const points = [
  [0, 0],
  [w, 0],
  [w, d],
  [n, d],
  [n, k],
  [0, k],
]
const mat = (color, wood) => material(texture(color, wood))
const white = mat('#efe7dd'),
  green = mat('#84965f'),
  wood = mat('#99613b', true),
  stone = mat('#a39789'),
  dark = mat('#164432'),
  frame = mat('#d1c6b5'),
  paper = mat('#bd9568'),
  metal = mat('#27272b'),
  glass = mat('#4f5550'),
  clean = mat('#f8f4ea'),
  oak = mat('#d3ae80', true),
  gray = mat('#aea8a2')
const group = (parent = scene) => {
  const g = new T.Group()
  parent.add(g)
  return g
}
const ceiling = group(),
  storage = group(),
  marks = group()
function box(parent, material, x, y, z, X, Y, Z) {
  const m = new T.Mesh(new T.BoxGeometry(X, Y, Z), material)
  parent.add(m)
  m.position.set(x, y, z)
  m.receiveShadow = true
  m.castShadow = parent === storage
  return m
}
const slab = 0.08,
  wallDepth = 0.064
// Use a single texture coordinate system across the L and the wall footprints.
function floorPiece(parent, x, z, width, depth) {
  const part = box(parent, stone, x, -slab / 2, z, width, slab, depth)
  const { position, uv } = part.geometry.attributes
  for (let j = 0; j < position.count; j++) {
    if (part.geometry.attributes.normal.getY(j) !== 1) continue
    uv.setXY(j, (x + position.getX(j)) / w, 1 - (z + position.getZ(j)) / d)
  }
  return part
}
const walls = points.map(([x, z], i) => {
  const [X, Z] = points[(i + 1) % 6],
    len = Math.hypot(X - x, Z - z)
  const g = group()
  g.position.set(x, 0, z)
  g.rotation.y = -Math.atan2(Z - z, X - x)
  const piece = (l, r, low, high, m) =>
    box(g, m, (l + r) / 2, (low + high) / 2, -wallDepth / 2, r - l, high - low, wallDepth)
  // The existing wall sits outside the measured interior. Cut its base with it.
  floorPiece(g, len / 2, -wallDepth / 2, len, wallDepth)
  const paint = (l, r) => {
    piece(l, r, 0, 1.04, green)
    piece(l, r, 1.04, h, white)
  }
  if (i === 0) {
    paint(0, 0.28)
    paint(1.5, w)
    piece(0.28, 1.5, 0, 1.04, green)
    piece(0.28, 1.5, 1.78, h, white)
    piece(0.28, 1.5, 1.04, 1.78, glass)
    for (const u of [0.31, 1.09, 1.47]) box(g, frame, u, 1.41, 0.018, 0.056, 0.74, 0.06)
    for (const y of [1.07, 1.75]) box(g, frame, 0.89, y, 0.018, 1.22, 0.06, 0.06)
    box(g, frame, 0.89, 1.035, 0.04, 1.3, 0.025, 0.11)
    for (const u of [1.04, 1.14]) box(g, metal, u, 1.41, 0.032, 0.014, 0.018, 0.025)
  } else if (i === 2) {
    piece(0, 0.28, 0, h, stone)
    piece(1.02, len, 0, h, stone)
    piece(0.28, 1.02, 1.72, h, wood)
    for (const u of [0.28, 1.02]) box(g, dark, u, 0.86, 0, 0.045, 1.72, 0.1)
    for (const y of [0.018, 1.71]) box(g, dark, 0.65, y, 0, 0.77, 0.036, 0.1)
  } else paint(0, len)
  if (i === 1 || i === 3 || i === 5) box(g, wood, len / 2, h - 0.07, 0.04, len, 0.13, 0.08)
  const bases = []
  for (const [u, v] of i === 2
    ? [
        [0, 0.28],
        [1.02, len],
      ]
    : [[0, len]])
    bases.push(box(g, stone, (u + v) / 2, baseH / 2, plinth / 2, v - u, baseH, plinth))
  return { g, bases, len, nx: (Z - z) / len, nz: (x - X) / len }
})
for (const [x, z, width, depth] of [
  [0, 0, w, k],
  [n, k, w - n, d - k],
]) {
  floorPiece(scene, x + width / 2, z + depth / 2, width, depth)
  const panel = box(ceiling, gray, x + width / 2, h + 0.016, z + depth / 2, width, 0.032, depth)
  const rows = Math.round(depth / 0.105)
  for (let j = 0; j < rows; j++) {
    const rib = new T.Mesh(new T.CylinderGeometry(0.032, 0.032, width, 16), gray)
    rib.rotation.z = Math.PI / 2
    rib.position.set(panel.position.x, h + 0.018, z + ((j + 0.5) * depth) / rows)
    ceiling.add(rib)
  }
}
for (const x of [w - 0.34, w - 0.04])
  for (const z of [0.41, 1.22]) box(storage, wood, x, 0.615, z, 0.035, 1.23, 0.035)
for (const y of [0.08, 0.45, 0.84, 1.22]) box(storage, wood, w - 0.19, y, 0.815, 0.34, 0.03, 0.85)
function carton(x, y, z, width, height, depth) {
  box(storage, paper, x, y + height / 2, z, width, height, depth)
  box(storage, frame, x, y + height + 0.001, z, 0.045, 0.003, depth)
  box(storage, frame, x, y + height - 0.04, z + depth / 2, 0.045, 0.08, 0.003)
}
carton(0.64, 0, 0.26, 0.34, 1.01, 0.43)
carton(0.21, 0, 0.24, 0.38, 0.63, 0.44)
carton(w - 0.2, 0.465, 0.86, 0.32, 0.33, 0.57)
carton(w - 0.2, 0.095, 0.67, 0.29, 0.26, 0.42)
for (let i = 0; i < 4; i++)
  box(storage, i % 2 ? wood : frame, 0.1 + i * 0.04, 0.56, 0.46, 0.024, 1.12, 0.37).rotation.z =
    0.05
const tilt = 0.34
const plank = box(
  storage,
  frame,
  w - (0.96 * Math.sin(tilt) + 0.07 * Math.cos(tilt)) / 2,
  (0.96 * Math.cos(tilt) + 0.07 * Math.sin(tilt)) / 2,
  1.47,
  0.07,
  0.96,
  0.04,
)
plank.rotation.z = -tilt
const basket = new T.Mesh(
  new T.CylinderGeometry(0.045, 0.12, 0.26, 18, 2, true),
  new T.MeshBasicMaterial({ color: 0x252320, wireframe: true }),
)
basket.position.set(w - 0.19, 1.37, 0.72)
storage.add(basket)
const lamp = new T.PointLight(0xffe3bd, 1.6, 4)
lamp.position.set(1.19, 1.73, 2.22)
lamp.castShadow = true
lamp.shadow.camera.near = 0.03
lamp.shadow.bias = -0.0004
lamp.shadow.mapSize.setScalar(compact.matches ? 512 : 1024)
const bulb = new T.Mesh(
  new T.SphereGeometry(0.046, 24, 16),
  new T.MeshBasicMaterial({ color: 0xfff9dd }),
)
bulb.position.copy(lamp.position)
const ambient = new T.HemisphereLight(0xfffaf6, 0xffeee0, 1.75)
scene.add(lamp, bulb, ambient)
const holder = box(scene, metal, 1.19, 1.84, 2.22, 0.04, 0.12, 0.04)
const sun = new T.DirectionalLight(0xffffff, 1)
sun.position.set(-3, 6, 3)
scene.add(sun)
const photo = $('windowPhoto')
photo.decode().then(() => {
  for (const [m, x, y, W, H] of [
    [green, 4, 300, 87, 190],
    [white, 8, 100, 75, 173],
    [stone, 180, 555, 135, 115],
    [gray, 215, 3, 125, 17],
  ]) {
    const c = m.map.image,
      ctx = c.getContext('2d')
    ctx.globalAlpha = 0.52
    ctx.drawImage(photo, x, y, W, H, 0, 0, 512, 512)
    m.map.needsUpdate = true
  }
  render()
})
const osbMap = texture('#cea16b')
osbMap.wrapS = osbMap.wrapT = T.MirroredRepeatWrapping
osbMap.anisotropy = 4
const osb = material(osbMap)
$('osb')
  .decode()
  .then(() => {
    const c = osbMap.image
    c.getContext('2d').drawImage($('osb'), 225, 218, 195, 89, 0, 0, 512, 512)
    osbMap.needsUpdate = true
    render()
  })
// Map every face in metres so that long walls and narrow edges share one flake scale.
function panelUV(mesh) {
  const { position, normal, uv } = mesh.geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const u = normal.getX(i) ? position.getZ(i) : position.getX(i)
    const v = normal.getY(i) ? position.getZ(i) : position.getY(i)
    uv.setXY(i, (u + 1.63) / 0.7, (v + 2.13) / 0.55)
  }
  uv.needsUpdate = true
}
const rack = group()
const edge = mat('#805333', true)
const shade = osb.clone()
shade.color.set('#baa486')
const rackW = w - 2 * plinth,
  rackD = k - 2 * plinth
rack.position.set(plinth, 0, plinth)
const timber = 0.045,
  beam = 0.07,
  board = 0.02
const levels = [0.615, 1.08, 1.545]
const framing = group(rack)
function rail(x, y, z, width, height, depth) {
  const part = box(framing, wood, x, y, z, width, height, depth)
  part.castShadow = true
  part.add(
    new T.LineSegments(
      new T.EdgesGeometry(part.geometry),
      new T.LineBasicMaterial({ color: 0x54351f }),
    ),
  )
}
const gaps = [...levels, h].map((level, i) => {
  const bottom = levels[i - 1] ?? 0,
    top = level - (i < levels.length ? board + beam : 0)
  return { center: (bottom + top) / 2, cm: Math.round((top - bottom) * 100 + 1e-8) }
})
for (const y of levels) {
  const shelf = box(
    rack,
    [edge, edge, y < levels[2] ? shade : osb, shade, edge, edge],
    rackW / 2,
    y - board / 2,
    rackD / 2,
    rackW,
    board,
    rackD,
  )
  panelUV(shelf)
  shelf.castShadow = true
  const outline = new T.LineSegments(
    new T.EdgesGeometry(shelf.geometry),
    new T.LineBasicMaterial({ color: 0x573418, transparent: true, opacity: 0.8 }),
  )
  shelf.add(outline)
}
const half = timber / 2
for (const y of levels) {
  const underside = y - board
  rail(rackW / 2, underside - beam / 2, rackD - half, rackW - 2 * timber, beam, timber)
  for (const x of [rackW / 4 + half / 2, (3 * rackW) / 4 - half / 2])
    rail(x, underside - half, half, (rackW - 3 * timber) / 2, timber, timber)
  for (const x of [half, rackW / 3, (2 * rackW) / 3, rackW - half])
    rail(x, underside - half, rackD / 2, timber, timber, rackD - 2 * timber)
}
for (const [i, y] of [...levels, h].entries()) {
  const low = levels[i - 1] ?? 0,
    high = i < levels.length ? y - board : y
  for (const z of [half, rackD - half])
    for (const x of [half, rackW - half, rackW / 2]) {
      if (z > half && x === rackW / 2) continue
      rail(x, (low + high) / 2, z, timber, high - low, timber)
    }
}
for (const obj of ceiling.children) if (obj.geometry.type === 'BoxGeometry') panelUV(obj)

// Illustrative sheet joints, independent of the original paint boundaries.
const seam = new T.MeshBasicMaterial({ color: 0x472b19 })
const frames = []
function border(parent, center, size) {
  const g = group(parent)
  g.position.copy(center)
  const [X, Y, Z] = size
  const t = 0.008
  for (const s of [-1, 1])
    for (const r of [-1, 1]) {
      box(g, seam, 0, (s * Y) / 2, (r * Z) / 2, X + t, t, t)
      box(g, seam, (s * X) / 2, 0, (r * Z) / 2, t, Y + t, t)
      box(g, seam, (s * X) / 2, (r * Y) / 2, 0, t, t, Z + t)
    }
  frames.push(g)
}
const lining = walls.map(({ g, len }, i) => {
  const face = group(g)
  const start = i === 4 ? -finish : 0,
    end = i === 3 ? len + finish : len
  const sections =
    i === 2
      ? [
          [0, 0.28],
          [1.02, len],
        ]
      : [[start, end]]
  for (const [left, right] of sections) {
    const span = right - left
    const count = i === 0 ? 1 : Math.ceil(span / 1.25)
    for (let j = 0; j < count; j++) {
      const width = span / count,
        x = left + (j + 0.5) * width
      const panel = box(face, osb, x, (h + baseH) / 2, 0.026, width, h - baseH, 0.012)
      panelUV(panel)
      border(face, V(x, (h + baseH) / 2, 0.026), [width, h - baseH, 0.012])
      const supports = Math.ceil(width / 0.55)
      for (let a = 0; a <= supports; a++)
        box(
          face,
          wood,
          x - width / 2 + 0.018 + (a * (width - 0.036)) / supports,
          (h + baseH) / 2,
          0.01,
          0.036,
          h - baseH,
          0.02,
        )
    }
  }
  if (i === 2) {
    const lintel = box(face, osb, 0.65, 1.81, 0.026, 0.74, 0.18, 0.012)
    panelUV(lintel)
    border(face, lintel.position, [0.74, 0.18, 0.012])
  }
  return face
})
for (const mesh of [...ceiling.children, ...rack.children]) {
  if (!mesh.isMesh || mesh.geometry.type !== 'BoxGeometry' || mesh.geometry.parameters.width < 0.1)
    continue
  const { width, height, depth } = mesh.geometry.parameters
  border(mesh, V(0, 0, 0), [width, height, depth])
}

// Loose objects are independent of the built-in furniture.
const things = { visible: false },
  fittings = group(),
  contents = group(),
  bicycles = group(contents)
const paint = (color) => new T.MeshStandardMaterial({ color, roughness: 0.72 })
const tyre = paint(0x171a20),
  steel = paint(0x9ca8b0),
  scarlet = paint(0xd43b26),
  gold = paint(0xf5aa21),
  ivory = paint(0xf8ecd5),
  sea = paint(0x17668a)
const bar = (parent, m, a, b, r = 0.009) => {
  const delta = b.clone().sub(a)
  const obj = new T.Mesh(new T.CylinderGeometry(r, r, delta.length(), 10), m)
  obj.position.lerpVectors(a, b, 0.5)
  obj.quaternion.setFromUnitVectors(V(0, 1, 0), delta.normalize())
  parent.add(obj)
  return obj
}
function ring(parent, m, p, r, t) {
  const mesh = new T.Mesh(new T.TorusGeometry(r, t, 8, 56), m)
  mesh.rotation.y = Math.PI / 2
  mesh.position.copy(p)
  parent.add(mesh)
}
function detailed(g, m, x, y, z, X, Y, Z) {
  const part = box(g, m, x, y, z, X, Y, Z)
  part.add(
    new T.LineSegments(
      new T.EdgesGeometry(part.geometry),
      new T.LineBasicMaterial({ color: 0x39291d, transparent: true, opacity: 0.64 }),
    ),
  )
  return part
}
const L = n + finish,
  R = w - finish
const displayY = h - 0.3
function ledge(side, z0, z1, depth = 0.2, offset = 0) {
  const x = side === L ? L + offset + depth / 2 : R - offset - depth / 2
  detailed(fittings, oak, x, displayY - 0.011, (z0 + z1) / 2, depth, 0.022, z1 - z0)
}
ledge(R, 0.8, 2.06)
ledge(R, 2.12, 2.78)
ledge(R, 2.06, 2.12, 0.15, 0.05)
const centers = [1.12, 2.19]
for (const z of [0.87, 1.65, 2.72]) {
  bar(fittings, metal, V(R, 1.435, z), V(R - 0.164, 1.575, z), 0.008)
}
function bike(z, color) {
  const g = group(bicycles)
  g.position.set(L + 0.125, 0, z)
  const p = (y, s = 0, x = 0) => V(x, y, s)
  const tube = (a, b, m = color, r = 0.015) => bar(g, m, a, b, r)
  for (const y of [0.39, 1.4]) {
    ring(g, tyre, p(y), 0.315, 0.024)
    ring(g, steel, p(y), 0.288, 0.008)
    for (let j = 0; j < 18; j++) {
      const angle = (j * Math.PI) / 9
      tube(
        p(y, 0, j % 2 ? 0.024 : -0.024),
        p(y + 0.287 * Math.sin(angle), 0.287 * Math.cos(angle)),
        steel,
        0.002,
      )
    }
    tube(p(y, 0, -0.045), p(y, 0, 0.045), tyre, 0.017)
  }
  const rear = p(0.39),
    hub = p(0.8, 0.065),
    seat = p(0.69, 0.5),
    head = p(1.255, 0.475),
    fork = p(1.3, 0.32)
  tube(rear, hub)
  tube(rear, seat)
  tube(hub, seat)
  tube(seat, head)
  tube(head, fork)
  tube(fork, hub, color, 0.023)
  for (const dx of [-0.038, 0.038]) tube(p(1.4, 0, dx), fork, tyre, 0.012)
  tube(seat, p(0.64, 0.615), steel)
  box(g, tyre, 0, 0.655, 0.615, 0.12, 0.215, 0.046).rotation.x = -0.09
  tube(head, p(1.29, 0.575), tyre)
  tube(p(1.29, 0.575), p(1.36, 0.59), tyre)
  tube(p(1.36, 0.27), p(1.36, 0.69), tyre, 0.014)
  for (const s of [0.31, 0.65]) tube(p(1.36, s - 0.04), p(1.36, s + 0.04), color, 0.019)
  ring(g, tyre, p(0.8, 0.065, 0.038), 0.082, 0.011)
  for (const sign of [-1, 1]) {
    tube(p(0.8, 0.065, 0.05 * sign), p(0.8 + sign * 0.145, 0.065, 0.05 * sign), steel)
    box(g, tyre, sign * 0.075, 0.8 + sign * 0.145, 0.065, 0.05, 0.035, 0.08)
    tube(p(0.39, sign * 0.035, 0.04), p(0.8, 0.065 + sign * 0.082, 0.04), tyre, 0.004)
  }
  const hookZ = z - 0.085
  detailed(bicycles, metal, L + 0.016, 1.766, hookZ, 0.032, 0.15, 0.067)
  bar(bicycles, metal, V(L, 1.8, hookZ), V(L + 0.198, 1.8, hookZ), 0.014)
  bar(bicycles, metal, V(L + 0.198, 1.8, hookZ), V(L + 0.198, 1.675, hookZ), 0.014)
  bar(bicycles, metal, V(L + 0.198, 1.675, hookZ), V(L + 0.088, 1.675, hookZ), 0.014)
}
bike(centers[0], sea)
bike(centers[1], scarlet)
function packageBox(x, y, z, width, height, depth, tree = false) {
  detailed(contents, paper, x, y + height / 2, z, width, height, depth)
  box(contents, frame, x, y + height + 0.002, z, 0.046, 0.004, depth)
  box(contents, frame, x, y + height / 2, z + depth / 2 + 0.002, 0.046, height, 0.004)
  box(
    contents,
    ivory,
    x + width * 0.23,
    y + height * 0.64,
    z + depth / 2 + 0.003,
    0.126,
    0.08,
    0.004,
  )
  if (tree) {
    for (let j = 0; j < 3; j++) {
      const cone = new T.Mesh(new T.ConeGeometry(0.071 - 0.012 * j, 0.09, 12), paint(0x205433))
      cone.position.set(x - 0.32, y + 0.075 + j * 0.044, z + depth / 2 + 0.004)
      cone.scale.z = 0.04
      contents.add(cone)
    }
    box(contents, dark, x - 0.32, y + 0.034, z + depth / 2 + 0.004, 0.013, 0.041, 0.006)
  }
}
packageBox(0.91, 0, 0.405, 0.45, 0.45, 0.45)
packageBox(0.84, levels[2], 0.39, 1.18, 0.266, 0.43, true)
// Workbench and open storage
const benchY = 1.0,
  legHeight = benchY - 0.04,
  benchDepth = 0.25
const benchStart = d / Math.ceil(d / 1.25),
  benchEnd = d - finish - 0.05
const benchLength = benchEnd - benchStart,
  workZ = (benchStart + benchEnd) / 2
detailed(fittings, oak, R - benchDepth / 2, benchY - 0.02, workZ, benchDepth, 0.04, benchLength)
for (const z of [benchStart + 0.03, benchEnd - 0.03])
  for (const x of [R - benchDepth + 0.025, R - 0.05])
    box(fittings, wood, x, legHeight / 2, z, 0.036, legHeight, 0.036)
for (const y of [0.15, 0.5])
  detailed(fittings, wood, R - 0.13, y, workZ, 0.23, 0.025, benchLength - 0.096)
for (const [y, z, m] of [
  [0.162, 1.84, sea],
  [0.162, 2.28, tyre],
  [0.512, 1.85, scarlet],
]) {
  detailed(contents, m, R - 0.14, y + 0.086, z, 0.208, 0.17, 0.35)
  box(contents, steel, R - 0.246, y + 0.108, z, 0.006, 0.032, 0.107)
}
box(contents, tyre, R - 0.17, benchY + 0.025, 1.82, 0.1, 0.05, 0.14)
box(contents, sea, R - 0.17, benchY + 0.106, 1.84, 0.058, 0.14, 0.064)
box(contents, sea, R - 0.17, benchY + 0.177, 1.82, 0.084, 0.084, 0.18)
bar(contents, metal, V(R - 0.17, benchY + 0.177, 1.91), V(R - 0.17, benchY + 0.177, 1.98), 0.029)
// Small brick models. Local z runs along each ledge.
function model(x, z) {
  const g = group(contents)
  g.position.set(x, displayY, z)
  return g
}
function brick(g, m, y, z, X, Y, Z, x = 0) {
  box(g, m, x, y, z, X, Y, Z)
  const count = Math.floor(Z / 0.027)
  for (let i = 0; i < count; i++)
    bar(
      g,
      m,
      V(x, y + Y / 2, z + (i - (count - 1) / 2) * 0.027),
      V(x, y + Y / 2 + 0.006, z + (i - (count - 1) / 2) * 0.027),
      0.008,
    )
}
const ship = model(R - 0.104, 1.065)
brick(ship, wood, 0.027, 0, 0.12, 0.05, 0.38)
brick(ship, tyre, 0.062, 0, 0.136, 0.028, 0.46)
brick(ship, scarlet, 0.085, -0.15, 0.13, 0.052, 0.1)
for (const z of [-0.12, 0.026, 0.157]) {
  const top = z === 0.026 ? 0.271 : 0.231
  bar(ship, tyre, V(0, 0.05, z), V(0, top, z), 0.006)
  for (const y of [0.124, 0.185]) {
    if (z > 0.15 && y > 0.15) continue
    box(ship, ivory, -0.01, y, z, 0.013, 0.054, 0.108).rotation.x = 0.14
    box(ship, scarlet, -0.019, y, z, 0.005, 0.052, 0.018).rotation.x = 0.14
  }
  box(ship, tyre, 0, top - 0.014, z - 0.03, 0.009, 0.029, 0.059)
}
function fighter(x, z) {
  const g = model(x, z)
  brick(g, steel, 0.043, 0, 0.061, 0.05, 0.32)
  brick(g, sea, 0.079, 0.045, 0.047, 0.035, 0.082)
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      const wing = box(g, ivory, s * 0.051, 0.067 + t * 0.023, -0.055, 0.1, 0.012, 0.111)
      wing.rotation.z = s * t * 0.45
      bar(
        g,
        scarlet,
        V(s * 0.087, 0.067 + t * 0.04, -0.134),
        V(s * 0.087, 0.067 + t * 0.04, 0.076),
        0.008,
      )
    }
}
fighter(R - 0.104, 1.51)
function walker(x, z) {
  const g = model(x, z),
    joint = paint(0x505762),
    armor = paint(0xc2c8ce)
  // Four articulated legs with staggered feet and round hinge plates.
  for (const side of [-1, 1])
    for (const end of [-1, 1]) {
      const X = side * 0.039,
        hip = end * 0.061,
        knee = hip + side * end * 0.015,
        foot = hip + side * end * 0.026
      box(g, joint, X, 0.01, foot, 0.05, 0.02, 0.057)
      box(g, steel, X, 0.026, foot, 0.036, 0.016, 0.04)
      bar(g, armor, V(X, 0.03, foot), V(X, 0.09, knee), 0.013)
      bar(g, steel, V(X, 0.09, knee), V(X, 0.159, hip), 0.016)
      for (const [y, Z, r] of [
        [0.09, knee, 0.018],
        [0.156, hip, 0.022],
      ]) {
        bar(g, joint, V(X - 0.019, y, Z), V(X + 0.019, y, Z), r)
        bar(g, armor, V(X + side * 0.019, y, Z), V(X + side * 0.024, y, Z), r * 0.65)
      }
    }
  box(g, joint, 0, 0.169, 0, 0.084, 0.041, 0.17)
  box(g, steel, 0, 0.211, 0, 0.118, 0.07, 0.198)
  for (const side of [-1, 1]) {
    for (const Z of [-0.065, 0, 0.065]) box(g, armor, side * 0.061, 0.211, Z, 0.009, 0.062, 0.059)
    box(g, steel, side * 0.048, 0.248, 0, 0.039, 0.013, 0.19).rotation.z = -side * 0.55
  }
  brick(g, armor, 0.256, 0, 0.076, 0.015, 0.177)
  bar(g, joint, V(0, 0.205, 0.09), V(0, 0.195, 0.147), 0.024)
  brick(g, steel, 0.195, 0.164, 0.08, 0.052, 0.071)
  box(g, tyre, 0, 0.203, 0.201, 0.074, 0.013, 0.006)
  box(g, scarlet, 0, 0.203, 0.205, 0.052, 0.005, 0.003)
  for (const side of [-1, 1])
    bar(g, joint, V(side * 0.022, 0.176, 0.19), V(side * 0.022, 0.176, 0.238), 0.006)
}
walker(R - 0.104, 1.825)
const crane = model(R - 0.11, 2.34)
brick(crane, scarlet, 0.055, 0, 0.126, 0.056, 0.35)
brick(crane, gold, 0.114, -0.111, 0.12, 0.07, 0.098)
for (const x of [-0.063, 0.063])
  for (const z of [-0.135, -0.06, 0.09, 0.146]) ring(crane, tyre, V(x, 0.033, z), 0.022, 0.011)
for (const x of [-0.027, 0.027]) {
  bar(crane, scarlet, V(x, 0.111, -0.05), V(x, 0.256, 0.247), 0.016)
  bar(crane, scarlet, V(x, 0.156, -0.05), V(x, 0.256, 0.247), 0.009)
}
bar(crane, tyre, V(0, 0.25, 0.23), V(0, 0.12, 0.23), 0.004)
box(crane, gold, 0, 0.105, 0.23, 0.037, 0.034, 0.025)
for (const z of [2.695]) {
  const g = model(R - 0.1, z)
  brick(g, scarlet, 0.037, 0, 0.095, 0.065, 0.11)
  brick(g, ivory, 0.097, 0, 0.08, 0.058, 0.08)
  brick(g, sea, 0.14, 0, 0.072, 0.03, 0.075)
}

const wiring = group(),
  proposed = group(wiring)
const blue = new T.MeshBasicMaterial({ color: 0x46ddff }),
  ink = new T.MeshBasicMaterial({ color: 0x082736 })
const shell = new T.MeshBasicMaterial({ color: 0xfffaf2 }),
  red = new T.MeshBasicMaterial({ color: 0xef4c38 })
const source = V(w - finish - 0.024, benchY + 0.15, 2.09)
const center = V((w + n) / 2, h - 0.015, (k + d) / 2)
const pull = V(1.47, h - 0.015, d - 0.115)
const rise = V(source.x, center.y, source.z),
  turn = V(pull.x, center.y, source.z)
const overlay = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
overlay.style.cssText =
  'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;stroke:none'
view.append(overlay)
const routes = []
const route = (parent, ...pts) => {
  const line = document.createElementNS(overlay.namespaceURI, 'polyline')
  line.setAttribute('fill', 'none')
  line.setAttribute('stroke', '#50e6ff')
  line.setAttribute('stroke-width', '2.5')
  overlay.append(line)
  routes.push({ parent, line, pts })
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1],
      b = pts[i],
      delta = b.clone().sub(a)
    const size = delta.clone().set(Math.abs(delta.x), Math.abs(delta.y), Math.abs(delta.z))
    const mid = a.clone().lerp(b, 0.5)
    box(parent, ink, ...mid, size.x + 0.027, size.y + 0.027, size.z + 0.027)
  }
}
route(
  proposed,
  V(source.x, source.y + 0.06, source.z),
  rise,
  turn,
  pull,
  V(center.x, center.y, pull.z),
  center,
)
const oldWire = group(wiring)
const doorCorner = V(w - 0.115, h - 0.095, d - 0.08)
const plug = group(oldWire)
box(plug, shell, 0, 0, 0, 0.086, 0.066, 0.066)
box(plug, metal, -0.05, 0, 0, 0.02, 0.032, 0.032)
const lead = new T.Mesh(new T.BufferGeometry(), new T.MeshStandardMaterial({ color: 0xfff9e4 }))
oldWire.add(lead)
function connect(on) {
  plug.position.set(w - 0.095, on ? 0.79 : 1.02, on ? source.z : d - 0.17)
  const end = plug.position.clone().add(V(-0.06, 0, 0))
  const curve = new T.CatmullRomCurve3([
    V(1.19, h - 0.01, 2.22),
    V(w - 0.145, h - 0.075, 2.35),
    doorCorner,
    V(w - 0.115, 1.6, d - 0.09),
    on ? V(w - 0.145, 0.99, 2.61) : V(w - 0.17, 0.81, d - 0.09),
    on ? V(w - 0.21, 0.73, 2.24) : V(w - 0.23, 0.79, d - 0.15),
    end,
  ])
  lead.geometry.dispose()
  lead.geometry = new T.TubeGeometry(curve, 64, 0.011, 10, false)
}
function socket(parent, p, m) {
  const g = group(parent)
  g.position.copy(p)
  socket.body = g
  box(g, m, 0, 0, 0, 0.048, 0.13, 0.13)
  box(g, shell, -0.027, 0, 0, 0.014, 0.094, 0.094)
  for (const z of [-0.019, 0.019]) box(g, ink, -0.036, 0, z, 0.01, 0.015, 0.012)
}
socket(wiring, source, red)
box(proposed, shell, ...pull, 0.09, 0.047, 0.09)
const cord = box(proposed, ink, pull.x, 1.55, pull.z, 0.012, 0.66, 0.012)
const grip = box(proposed, blue, pull.x, 1.22, pull.z, 0.042, 0.09, 0.042)
const pullButton = document.createElement('button')
pullButton.className = 'label pull'
pullButton.title = 'Потягни вниз або натисни, щоб перемкнути світло'
pullButton.tabIndex = -1
pullButton.setAttribute('aria-hidden', 'true')
view.append(pullButton)
let lit = $('light').getAttribute('aria-checked') === 'true',
  dragY = null
function toggleLight() {
  setLight(!lit)
  render()
}
function setLight(on) {
  lit = on
  connect(on)
  socket.body.position.y = after ? source.y : 0.79
  socket.body.position.x = source.x + (after ? 0 : finish)
  lamp.intensity = on ? (after ? 1.15 : 1.6) : 0
  bulb.material.color.setHex(on ? 0xfff9dd : 0x89898b)
  sun.intensity = on ? 1 : 0.34
  ambient.intensity = on ? 1.75 : 0.65
  $('light').setAttribute('aria-checked', String(on))
  pullButton.setAttribute(
    'aria-label',
    after ? (on ? 'Світло ON' : 'Світло OFF') : on ? 'Вийняти вилку' : 'Вставити вилку',
  )
  pullButton.textContent = pullButton.getAttribute('aria-label')
  pullButton.title = after
    ? 'Потягни вниз або натисни, щоб перемкнути світло'
    : 'Живлення через подовжувач'
  pullButton.setAttribute('aria-pressed', String(on))
}
function stretch(t) {
  grip.position.y = 1.22 - t
  cord.scale.y = 1 + t / 0.66
  cord.position.y = 1.55 - t / 2
  render()
}
pullButton.onpointerdown = (e) => {
  dragY = e.clientY
  pullButton.setPointerCapture(e.pointerId)
}
pullButton.onpointermove = (e) => {
  if (after && dragY !== null) stretch(T.MathUtils.clamp((e.clientY - dragY) / 180, 0, 0.18))
}
pullButton.onpointerup = () => {
  dragY = null
  stretch(0)
  toggleLight()
}
pullButton.onpointercancel = () => {
  dragY = null
  stretch(0)
}
pullButton.onclick = (e) => {
  if (!e.detail) toggleLight()
}

let after = false,
  topView = false
function select(i) {
  after = !!i
  proposed.visible = after
  oldWire.visible = !after
  lamp.position.copy(after ? V(center.x, h - 0.099, center.z) : V(1.19, 1.73, 2.22))
  bulb.position.copy(lamp.position)
  holder.position.copy(lamp.position)
  holder.position.y = after ? h - 0.03 : 1.84
  holder.scale.y = after ? 0.5 : 1
  setLight(lit)
  walls.forEach(({ g, bases }, i) => {
    for (const obj of g.children) {
      if (bases.includes(obj)) continue
      if (i === 2 && obj.material === dark) {
        obj.position.z = after ? finish : 0
        continue
      }
      obj.visible = obj === lining[i] ? after : !after
    }
  })
  frames.forEach((frame) => (frame.visible = after))
  rack.visible = after
  ceiling.children.forEach((o, j) => {
    o.material = after ? osb : gray
    o.visible = !after || o.geometry.type === 'BoxGeometry'
  })
  fittings.visible = after
  $('before').setAttribute('aria-pressed', String(!i))
  $('after').setAttribute('aria-pressed', String(!!i))
  $('before').parentElement.classList.toggle('after', after)
  render()
}
const labels = []
function label(text, cls = '') {
  const el = document.createElement('span')
  el.className = 'label ' + cls
  el.textContent = text
  view.append(el)
  return el
}
const fmt = (v) => v.toLocaleString('uk-UA', { maximumFractionDigits: 2 })
const lineMat = new T.LineBasicMaterial({
  color: 0xffffff,
  transparent: true,
  opacity: 0.84,
  depthTest: false,
})
function ruler(text) {
  const line = new T.LineSegments(new T.BufferGeometry(), lineMat)
  marks.add(line)
  line.frustumCulled = false
  const el = label(text)
  return (p, q, t, hidden = false) => {
    line.visible = !hidden
    el.hidden = hidden || !marks.visible
    line.geometry.setFromPoints([
      p,
      q,
      p.clone().add(t),
      p.clone().sub(t),
      q.clone().add(t),
      q.clone().sub(t),
    ])
    place(el, p.clone().lerp(q, 0.5))
  }
}
const rulers = walls.map(({ len }, i) => ruler(fmt(len) + ' м'))
const height = ruler('1,9 м'),
  surface = label(fmt(Math.round(area * 10) / 10) + ' м²', 'area')
function place(el, p, below = 0) {
  const pt = p.project(camera)
  if (el.hidden) return
  const width = el.offsetWidth,
    H = el.offsetHeight
  const x = T.MathUtils.clamp(
    ((pt.x + 1) * view.clientWidth) / 2,
    width / 2 + 2,
    view.clientWidth - width / 2 - 2,
  )
  let y = ((1 - pt.y) * view.clientHeight) / 2 + below
  const overlaps = (v) =>
    placed.some(
      (r) => Math.abs(x - r.x) < (width + r.width) / 2 + 4 && Math.abs(v - r.y) < (H + r.H) / 2 + 4,
    )
  for (let j = 1; j < 10 && overlaps(y); j++) y += (j % 2 ? 1 : -1) * j * (H + 5)
  y = T.MathUtils.clamp(y, H / 2 + 1, view.clientHeight - H / 2 - 1)
  placed.push({ x, y, width, H })
  el.style.left = x + 'px'
  el.style.top = y + 'px'
}
const rackLabels = gaps.map((g) => g.cm + ' см').map((t) => label(t, 'shelf'))
const aisle = ruler(Math.round((R - L - benchDepth - 0.2) * 100) + ' см')
const placed = []
function render() {
  placed.length = 0
  storage.visible = !after && things.visible
  contents.visible = after && things.visible
  camera.updateMatrixWorld()
  // Reserve the cord control first so dimension labels move around it.
  pullButton.hidden = !wiring.visible
  const anchor = (after ? grip : plug).position.clone()
  anchor.y -= grip.geometry.parameters.height / 2
  if (mobileLayout.matches) {
    place(pullButton, anchor, -3)
    placed.length = 0
  } else place(pullButton, anchor, 12 + pullButton.offsetHeight / 2)
  const dir = camera.position.clone().sub(controls.target)
  topView = controls.getPolarAngle() < 0.04
  walls.forEach(({ g, nx, nz }, i) => {
    g.visible = topView || nx * dir.x + nz * dir.z < 0
    const y = g.visible ? h + 0.03 : 0
    const end = (j) => V(points[j][0] + nx * 0.16, y, points[j][1] + nz * 0.16)
    rulers[i](end(i), end((i + 1) % 6), V(nx * 0.035, 0, nz * 0.035))
  })
  aisle(
    V(L + 0.2, benchY, 2.15),
    V(R - benchDepth, benchY, 2.15),
    V(0, 0, 0.04),
    !after || !topView || ceiling.visible,
  )
  height(V(w + 0.16, 0, d + 0.14), V(w + 0.16, h, d + 0.14), V(0.05, 0, 0), topView)
  surface.hidden = !marks.visible
  place(surface, V(1, ceiling.visible ? h : 0, 1.68))
  rackLabels.forEach((el, i) => {
    el.hidden = !after || !marks.visible || ceiling.visible || (topView && i < gaps.length)
    place(
      el,
      V(
        dir.x > 0 ? w - plinth - half - 0.13 : plinth + half + 0.13,
        gaps[i].center,
        k - plinth + 0.02,
      ),
    )
  })
  overlay.style.display = wiring.visible ? 'block' : 'none'
  for (const { line, pts, parent } of routes) {
    line.style.display = parent.visible ? 'block' : 'none'
    line.setAttribute(
      'points',
      pts
        .map((p) => {
          const q = p.clone().project(camera)
          return [((1 + q.x) * view.clientWidth) / 2, ((1 - q.y) * view.clientHeight) / 2].join(',')
        })
        .join(' '),
    )
  }
  renderer.render(scene, camera)
}
// Look across the open side toward the rack and the workbench.
controls.target.set(w / 2, h / 2, d / 2)
camera.position.copy(controls.target).add(V(-5.02, 2.37, 5))
controls.update()
controls.saveState()
function reset() {
  controls.reset()
  render()
}
function resize() {
  const W = view.clientWidth,
    H = view.clientHeight
  renderer.setSize(W, H)
  const scale =
    Math.max(
      3.9 / Math.max(1, W - (compact.matches ? 12 : 64)),
      4.25 / Math.max(1, H - (compact.matches ? 12 : 40)),
    ) / 2
  Object.assign(camera, { left: -W * scale, right: W * scale, top: H * scale, bottom: -H * scale })
  camera.updateProjectionMatrix()
  render()
}
$('before').onclick = () => select(0)
$('after').onclick = () => select(1)
for (const [id, item] of [
  ['dims', marks],
  ['things', things],
  ['roof', ceiling],
  ['wires', wiring],
]) {
  const button = $(id)
  item.visible = button.getAttribute('aria-checked') === 'true'
  button.onclick = () => {
    item.visible = !item.visible
    button.setAttribute('aria-checked', String(item.visible))
    render()
  }
}
bindControls({ pullButton, resize, reset, toggleLight })
renderer.domElement.addEventListener(
  'wheel',
  (e) => {
    if (e.ctrlKey || !e.deltaY) return
    e.preventDefault()
    const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? view.clientHeight : 1)
    const orbit = new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target))
    orbit.phi = T.MathUtils.clamp(orbit.phi + delta * 0.003, 0.00001, controls.maxPolarAngle)
    camera.position.setFromSpherical(orbit).add(controls.target)
    controls.update()
  },
  { passive: false },
)
let pendingFrame = 0
controls.addEventListener('change', () => {
  if (!pendingFrame)
    pendingFrame = requestAnimationFrame(() => {
      pendingFrame = 0
      render()
    })
})
select(Number($('after').getAttribute('aria-pressed') === 'true'))
new ResizeObserver(resize).observe(view)
