import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// "What's in my bag": the things in the bottom of the bag, modelled in 3D and laid out
// flat on the lining, the way the celebrity bag tours shoot them from above. Each thing
// stands for part of the CV. Drag them around (mouse or pen); click one to look closer.
//
// Units are roughly 6 cm each. The floor is the y = 0 plane; the top of the screen is -z.

const LINING = '#5b4033'

// LAYOUTS: where each thing lies, [x, z, turn], for wide and for tall screens.
const LAYOUTS = {
  wide: {
    bounds: [21, 11.6],
    laptop: [-6.9, 0.3, 0.2],
    notebook: [-1.3, -0.95, 0.16],
    wallet: [7.6, -2.9, 0.08],
    perfume: [0.7, 2.75, -0.2],
    pens: [-2.2, 3.6, -0.08],
    cards: [7.5, 3.2, 0.16],
    lipstick: [2.35, 4.35, 1.15],
    cap: [4.1, 0.4, -0.18],
    earbuds: [2.4, -2.6, 0.5],
  },
  tall: {
    bounds: [10.6, 22],
    laptop: [0, -7.7, 0.16],
    notebook: [-1.95, -2.8, 0.12],
    wallet: [-2.15, 1.1, 0.1],
    perfume: [-2.2, 5.75, 0.4],
    pens: [1.4, 7.0, -0.5],
    cards: [-2.3, 8.6, 0.12],
    lipstick: [4.2, 6.9, 0.35],
    cap: [1.8, 2.9, -0.3],
    earbuds: [2.0, -1.5, 0.4],
  }
}

// The handwritten notes beside each thing.
const NOTES = {
  about: 'my notebook: about me',
  experience: 'all the hats I wear',
  music: 'play a song',
  contact: 'my card, say hi',
  skills: 'my fragrance: what I bring',
  tools: 'my laptop: the stack',
  ncad: 'NCAD',
  ddi: 'DDI',
  maynooth: 'Maynooth'
}

// TEXTURES

function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  draw(ctx, width, height)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  // drawn again once the web fonts have loaded, if they were still loading the first time
  if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(() => {
    ctx.reset?.()
    ctx.clearRect(0, 0, width, height)
    draw(ctx, width, height)
    texture.needsUpdate = true
  })
  return texture
}

function noiseTexture(size, repeat) {
  const texture = canvasTexture(size, size, (ctx) => {
    const image = ctx.createImageData(size, size)
    for (let i = 0; i < image.data.length; i += 4) {
      const v = 110 + Math.random() * 80
      image.data[i] = image.data[i + 1] = image.data[i + 2] = v
      image.data[i + 3] = 255
    }
    ctx.putImageData(image, 0, 0)
  })
  texture.colorSpace = THREE.NoColorSpace
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(repeat, repeat)
  return texture
}

function twillTexture() {
  const texture = canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#b9ada5'
    ctx.fillRect(0, 0, w, h)
    for (let i = -h; i < w; i += 6) {
      ctx.strokeStyle = 'rgba(0,0,0,.16)'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(i, 0)
      ctx.lineTo(i + h * 0.6, h)
      ctx.stroke()
      ctx.strokeStyle = 'rgba(255,255,255,.1)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(i + 3, 0)
      ctx.lineTo(i + 3 + h * 0.6, h)
      ctx.stroke()
    }
    for (let n = 0; n < 1400; n++) {
      ctx.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},.05)`
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 1)
    }
  })
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(9, 9)
  return texture
}

const loader = new THREE.TextureLoader()

// An image cropped to fill a plane of the given aspect (width / height), like object-fit: cover.
function coverTexture(url, aspect, focusX = 0.5, focusY = 0.5) {
  const texture = loader.load(url, (tex) => {
    const imageAspect = tex.image.width / tex.image.height
    if (imageAspect > aspect) {
      tex.repeat.set(aspect / imageAspect, 1)
      tex.offset.set((1 - tex.repeat.x) * focusX, 0)
    } else {
      tex.repeat.set(1, imageAspect / aspect)
      tex.offset.set(0, (1 - tex.repeat.y) * (1 - focusY))
    }
  })
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

// MATERIALS

const grain = noiseTexture(256, 3)

const leather = (color, roughness = 0.6) =>
  new THREE.MeshStandardMaterial({ color, roughness, bumpMap: grain, bumpScale: 0.8 })
const metal = (color, roughness = 0.22) =>
  new THREE.MeshStandardMaterial({ color, metalness: 1, roughness })
const paper = (color = '#f3ede3') => new THREE.MeshStandardMaterial({ color, roughness: 0.85 })
const gloss = (color, roughness = 0.25) =>
  new THREE.MeshPhysicalMaterial({ color, roughness, clearcoat: 1, clearcoatRoughness: 0.1 })
const printed = (map, roughness = 0.6) => new THREE.MeshStandardMaterial({ map, roughness })

function mesh(geometry, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material)
  m.position.set(x, y, z)
  m.castShadow = true
  m.receiveShadow = true
  return m
}

// A flat printed surface lying face up.
function decal(width, depth, map, y, { roughness = 0.6, material } = {}) {
  const geometry = new THREE.PlaneGeometry(width, depth)
  geometry.rotateX(-Math.PI / 2)
  const m = new THREE.Mesh(geometry, material ?? printed(map, roughness))
  m.position.y = y
  m.receiveShadow = true
  return m
}

const box = (w, h, d, r = 0.04, segments = 3) => new RoundedBoxGeometry(w, h, d, segments, r)

// A shape drawn in x/y, extruded and laid flat with its top face up and its +y toward -z.
function flatShape(shape, depth, bevel = 0.012) {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 24
  })
  geometry.rotateX(-Math.PI / 2)
  geometry.translate(0, bevel, 0)
  return geometry
}

function roundedRectShape(w, h, r, x = 0, y = 0) {
  const shape = new THREE.Shape()
  const l = x - w / 2
  const b = y - h / 2
  shape.moveTo(l + r, b)
  shape.lineTo(l + w - r, b)
  shape.quadraticCurveTo(l + w, b, l + w, b + r)
  shape.lineTo(l + w, b + h - r)
  shape.quadraticCurveTo(l + w, b + h, l + w - r, b + h)
  shape.lineTo(l + r, b + h)
  shape.quadraticCurveTo(l, b + h, l, b + h - r)
  shape.lineTo(l, b + r)
  shape.quadraticCurveTo(l, b, l + r, b)
  return shape
}

// THINGS: each returns a group lying on the floor, centred on its origin. A mesh (or group)
// with userData.detail opens that detail when clicked.

const smooth = (t) => {
  const x = Math.min(1, Math.max(0, t))
  return x * x * x * (x * (x * 6 - 15) + 10)
}

function tagged(object, detail, anchor) {
  object.userData.detail = detail
  object.userData.anchor = anchor
  return object
}

// Draws a Trinity knot (triquetra in a circle) as a doubled line, so it reads as interlace.
function trinityKnot(ctx, cx, cy, size, outer, inner, innerStyle) {
  const shape = () => {
    ctx.beginPath()
    for (let k = 0; k < 3; k++) {
      const a = -Math.PI / 2 + (k * Math.PI * 2) / 3
      const tx = cx + Math.cos(a) * size
      const ty = cy + Math.sin(a) * size
      const mx = (cx + tx) / 2
      const my = (cy + ty) / 2
      const px = -Math.sin(a) * size * 0.62
      const py = Math.cos(a) * size * 0.62
      // a pointed loop out from the middle and back
      ctx.moveTo(cx - Math.cos(a) * size * 0.18, cy - Math.sin(a) * size * 0.18)
      ctx.quadraticCurveTo(mx + px, my + py, tx, ty)
      ctx.quadraticCurveTo(mx - px, my - py, cx - Math.cos(a) * size * 0.18, cy - Math.sin(a) * size * 0.18)
    }
    ctx.moveTo(cx + size * 0.6, cy)
    ctx.arc(cx, cy, size * 0.6, 0, Math.PI * 2)
  }
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  shape()
  ctx.lineWidth = outer
  ctx.stroke()
  if (inner) {
    const keep = ctx.strokeStyle
    ctx.strokeStyle = innerStyle
    shape()
    ctx.lineWidth = inner
    ctx.stroke()
    ctx.strokeStyle = keep
  }
}

function linenCanvas(ctx, w, h, base, light, dark) {
  ctx.fillStyle = base
  ctx.fillRect(0, 0, w, h)
  for (let y = 0; y < h; y += 3) {
    ctx.fillStyle = Math.random() < 0.5 ? light : dark
    ctx.fillRect(0, y, w, 1)
  }
  for (let x = 0; x < w; x += 3) {
    ctx.fillStyle = Math.random() < 0.5 ? light : dark
    ctx.fillRect(x, 0, 1, h)
  }
  for (let n = 0; n < 4000; n++) {
    ctx.fillStyle = Math.random() < 0.5 ? light : dark
    ctx.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 4, 1)
  }
}

// A hand-bound cloth hardback with a blind-debossed Trinity knot and a paper band.
function notebook() {
  const g = new THREE.Group()
  const W = 3.05
  const D = 4.25
  const cloth = '#e3a0ad' // light pink linen (a shade deeper than it looks: the bag's light washes it out)

  // the knot sits in the upper half of the cover, above the band
  const knotAt = (w, h) => [w * 0.5, h * 0.33, w * 0.2]
  // the cover canvas has the cover's proportions, so the knot stays round
  const coverH = Math.round(1024 * D / W)
  const coverMap = canvasTexture(1024, coverH, (ctx, w, h) => {
    linenCanvas(ctx, w, h, cloth, 'rgba(255,255,255,.06)', 'rgba(0,0,0,.08)')
    const [x, y, s] = knotAt(w, h)
    ctx.strokeStyle = 'rgba(120,40,60,.22)'
    trinityKnot(ctx, x, y, s, 30, 0)
  })
  const coverBump = canvasTexture(1024, coverH, (ctx, w, h) => {
    linenCanvas(ctx, w, h, '#808080', 'rgba(255,255,255,.18)', 'rgba(0,0,0,.18)')
    const [x, y, s] = knotAt(w, h)
    ctx.strokeStyle = '#1e1e1e'
    trinityKnot(ctx, x, y, s, 30, 12, '#4a4a4a')
  })
  coverBump.colorSpace = THREE.NoColorSpace
  const top = new THREE.MeshStandardMaterial({ map: coverMap, bumpMap: coverBump, bumpScale: 3, roughness: 0.85 })
  const plainCloth = new THREE.MeshStandardMaterial({
    map: canvasTexture(256, 256, (ctx, w, h) => linenCanvas(ctx, w, h, cloth, 'rgba(255,255,255,.06)', 'rgba(0,0,0,.08)')),
    roughness: 0.85
  })

  // The hinge runs up the left edge, halfway through the book. Everything above it (cover, band
  // and the first half of the pages) turns on it; the rest stays lying on the floor.
  const HINGE = 0.21
  const PAGE_W = W - 0.07
  const PAGE_D = D - 0.14
  const hinge = new THREE.Group()
  hinge.position.set(-W / 2, HINGE, 0)
  g.add(hinge)

  g.add(mesh(box(W, 0.06, D, 0.012, 2), plainCloth, 0, 0.03, 0))
  hinge.add(mesh(box(W, 0.06, D, 0.012, 2), [plainCloth, plainCloth, top, plainCloth, plainCloth, plainCloth], W / 2, 0.18, 0))
  const spine = mesh(box(0.14, 0.42, D, 0.06, 4), plainCloth, -W / 2 + 0.05, 0.21, 0)
  g.add(spine)

  // the pages: a block whose top swells near the spine and dips into the gutter, as an open
  // book's does. Its cut edges show the sheets.
  const swell = (u) => 0.062 * Math.sin(Math.PI * Math.min(1, u * 1.25) ** 0.45) - 0.12 * Math.exp(-u * 34)
  const block = new THREE.Shape()
  block.moveTo(0, -0.15)
  for (let n = 0; n <= 70; n++) {
    const u = (n / 70) ** 1.7
    block.lineTo(u * PAGE_W, swell(u))
  }
  block.lineTo(PAGE_W, -0.15)
  const blockGeometry = toCreasedNormals(new THREE.ExtrudeGeometry(block, { depth: PAGE_D, bevelEnabled: false }).translate(0, 0, -PAGE_D / 2), 0.6)
  const sheetsMap = canvasTexture(64, 256, (ctx, w, h) => {
    ctx.fillStyle = '#efe6d2'
    ctx.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 5) {
      ctx.fillStyle = `rgba(110,90,62,${0.12 + Math.random() * 0.22})`
      ctx.fillRect(0, y, w, 1.6)
    }
  })
  sheetsMap.wrapS = sheetsMap.wrapT = THREE.RepeatWrapping
  sheetsMap.repeat.set(1, 4)
  const fibres = canvasTexture(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#f8eedb'
    ctx.fillRect(0, 0, w, h)
    for (let n = 0; n < 9000; n++) {
      ctx.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.22)' : 'rgba(150,120,80,.05)'
      ctx.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 5, 1)
    }
    ctx.fillStyle = 'rgba(120,88,84,.42)'
    for (let y = 16; y < h; y += 32) for (let x = 16; x < w; x += 32) {
      ctx.beginPath()
      ctx.arc(x, y, 1.9, 0, Math.PI * 2)
      ctx.fill()
    }
  })
  // (and the notebook is dot grid, as a designer's is)
  fibres.wrapS = fibres.wrapT = THREE.RepeatWrapping
  fibres.repeat.set(0.3, 0.3)
  const pageMaterial = new THREE.MeshStandardMaterial({ map: fibres, roughness: 0.92 })
  const blockMaterials = [new THREE.MeshStandardMaterial({ map: sheetsMap, roughness: 0.95 }), pageMaterial]
  const right = mesh(blockGeometry, blockMaterials)
  right.position.copy(hinge.position)
  g.add(right)
  const left = mesh(blockGeometry, blockMaterials)
  left.scale.y = -1
  hinge.add(left)

  // loose leaves that follow the cover over, each bending as it goes
  const LEAF_STEPS = 24
  const leafMaterial = new THREE.MeshStandardMaterial({ color: '#f6efe0', roughness: 0.92, side: THREE.DoubleSide })
  const leaves = Array.from({ length: 5 }, () => {
    const leaf = mesh(new THREE.PlaneGeometry(1, 1, LEAF_STEPS, 1), leafMaterial)
    leaf.position.copy(hinge.position)
    leaf.frustumCulled = false
    leaf.visible = false
    g.add(leaf)
    return leaf
  })
  const turnLeaf = (leaf, angle) => {
    leaf.visible = angle > 0.02 && angle < Math.PI - 0.02
    if (!leaf.visible) return
    const { position } = leaf.geometry.attributes
    const step = PAGE_W / LEAF_STEPS
    let x = 0
    let y = 0.01
    for (let n = 0; n <= LEAF_STEPS; n++) {
      position.setXYZ(n, x, y, -PAGE_D / 2)
      position.setXYZ(n + LEAF_STEPS + 1, x, y, PAGE_D / 2)
      const a = angle - Math.sin(angle) * 1.1 * (n / LEAF_STEPS)
      x += Math.cos(a) * step
      y += Math.sin(a) * step
    }
    position.needsUpdate = true
    leaf.geometry.computeVertexNormals()
  }

  // the paper band round the cover
  const bandZ = 0.75
  const bandDepth = 1.35
  hinge.add(mesh(box(W + 0.004, 0.074, bandDepth, 0.012, 2), paper('#f3ecdc'), W / 2, 0.18, bandZ))
  const bandPrint = canvasTexture(1024, 456, (ctx, w, h) => {
    ctx.fillStyle = '#f3ecdc'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#2d241e'
    ctx.textAlign = 'center'
    ctx.font = '500 34px Georgia, "Times New Roman", serif'
    ctx.fillText('A B O U T   M E', w / 2, 82)
    ctx.strokeStyle = '#2d241e'
    trinityKnot(ctx, w / 2, 210, 70, 13, 5, '#f3ecdc')
    ctx.font = 'italic 34px Georgia, "Times New Roman", serif'
    ctx.fillText('Sadhbh Nealon, Ireland', w / 2, 375)
  })
  const bandTop = decal(W, bandDepth - 0.02, bandPrint, 0.219, { roughness: 0.8 })
  bandTop.position.x = W / 2
  bandTop.position.z = bandZ
  hinge.add(bandTop)

  // OPENING, 0 shut to 1 lying open
  g.userData.openable = {
    lift: 0.7,
    duration: 1050,
    set(t) {
      hinge.rotation.z = Math.PI * smooth(t / 0.72)
      const flat = smooth((t - 0.1) / 0.5)
      spine.scale.y = 1 - flat * 0.86
      spine.position.y = 0.21 - flat * 0.18
      leaves.forEach((leaf, n) => turnLeaf(leaf, Math.PI * smooth((t - 0.2 - n * 0.075) / 0.5)))
    },
    // the surface that gets written on: both pages, or on a phone just the right one
    face: (narrow) => ({
      object: g,
      centre: [narrow ? -W / 2 + PAGE_W / 2 : -W / 2, HINGE, 0],
      right: [1, 0, 0],
      up: [0, 0, -1],
      width: narrow ? PAGE_W : PAGE_W * 2,
      height: PAGE_D,
      margin: narrow ? [0.02, 0.1, 0.02, 0.1] : [0.35, 0.16, 0.35, 0.16]
    })
  }
  return tagged(g, 'about', [0, 0.44, -0.6])
}

function wallet() {
  const g = new THREE.Group()
  g.add(mesh(box(2.5, 0.22, 1.7, 0.08), leather('#9a5634', 0.55), 0, 0.11, 0))
  // stitching round the edge
  const stitch = new THREE.LineDashedMaterial({ color: '#e7d6c4', dashSize: 0.06, gapSize: 0.05 })
  const points = roundedRectShape(2.32, 1.52, 0.12).getPoints(12).map((p) => new THREE.Vector3(p.x, 0.222, -p.y))
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), stitch)
  line.computeLineDistances()
  g.add(line)
  // business card: the same card as the Contact note, name and role above, details at the foot
  const card = canvasTexture(1240, 720, (ctx, w, h) => {
    ctx.fillStyle = '#f8f8f6'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = 'rgba(42,38,34,.35)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.roundRect(30, 30, w - 60, h - 60, 26)
    ctx.moveTo(662, 372)
    ctx.lineTo(662, 600)
    ctx.stroke()
    ctx.textBaseline = 'alphabetic'
    ctx.textAlign = 'start'
    ctx.fillStyle = '#2a2622'
    ctx.font = '400 100px "Instrument Serif", Georgia, serif'
    ctx.fillText('Sadhbh Nealon', 106, 290)
    ctx.font = '500 28px "DM Sans", sans-serif'
    ctx.letterSpacing = '5px'
    ctx.fillText('CREATIVE TECHNOLOGIST', 106, 350)
    ctx.letterSpacing = '0px'
    ctx.font = 'italic 400 28px "Libre Baskerville", Georgia, serif'
    ctx.fillText('Ireland · Open to relocation', 106, 412)
    ctx.font = '400 31px "DM Sans", sans-serif'
    ;['nealon.sadhbh@gmail.com', 'linkedin.com/in/sadhbh-nealon', 'Download CV ↓'].forEach((line, i) => ctx.fillText(line, 720, 424 + i * 70))
  })
  const cardGroup = new THREE.Group()
  cardGroup.add(mesh(box(2.0, 0.016, 1.16, 0.006, 1), paper('#fbfbf8'), 0, 0.008, 0))
  cardGroup.add(decal(1.98, 1.14, card, 0.0165, { roughness: 0.7 }))
  cardGroup.position.set(0.25, 0.22, -0.55)
  cardGroup.rotation.y = -0.1
  g.add(cardGroup)
  return tagged(g, 'contact', [0.2, 0.25, -0.6])
}

// The cap: all the hats I wear. A scanned model (public/cap.glb), loaded in the background and
// sized to sit where the cap goes, brim towards the front (+z).
const CAP_LENGTH = 6.0 // about 27 cm, brim to back
const CAP_TURN = 0
const CAP_MIDDLE = 1.2
const CAP_PRINT = { x: 0.15, y: 0.6, z: -0.44, width: 2.42, height: 2.72 } // what's printed on the lining

// The inside of the cap, made to fit the scan, whose own inside is rough: a cotton lining in six panels
// with taped seams meeting under the button, and a sweatband stitched round the edge.
function capLining() {
  const g = new THREE.Group()
  const [CX, CZ, RX, RZ] = [0, -0.63, 1.85, 2.25] // the opening
  // from the middle of the crown out to the edge: how far out, how deep
  const PROFILE = [[0, 0.92], [0.2, 0.91], [0.4, 0.88], [0.56, 0.8], [0.67, 0.69], [0.75, 0.54], [0.81, 0.34], [0.855, 0.1], [0.89, -0.15], [0.92, -0.42]]
  // the edge sits higher at the front, where the brim joins it
  const edge = (angle) => -1.12 + 0.62 * smooth((Math.sin(angle) - 0.25) / 0.6)
  const AROUND = 96
  const surface = (rows, at, material) => {
    const position = []
    const uv = []
    const index = []
    for (let r = 0; r < rows; r++) {
      for (let a = 0; a <= AROUND; a++) {
        const point = at(r, (a / AROUND) * Math.PI * 2, a / AROUND)
        position.push(...point.at)
        uv.push(...point.uv)
        if (r && a) {
          const n = r * (AROUND + 1) + a
          index.push(n, n - 1, n - AROUND - 1, n - 1, n - AROUND - 2, n - AROUND - 1)
        }
      }
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    geometry.setIndex(index)
    geometry.computeVertexNormals()
    const m = new THREE.Mesh(geometry, material)
    g.add(m)
  }

  const cotton = canvasTexture(1480, 1800, (ctx, w, h) => {
    // olive ripstop with its yellow check
    ctx.fillStyle = '#434d1d'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(20,26,4,.16)'
    for (let y = 0; y < h; y += 5) ctx.fillRect(0, y, w, 1.6)
    ctx.fillStyle = 'rgba(222,214,74,.26)'
    for (let x = 12; x < w; x += 54) ctx.fillRect(x, 0, 2.4, h)
    for (let y = 12; y < h; y += 54) ctx.fillRect(0, y, w, 2.4)
    // the panels' seams, fading out towards the middle, where the words are
    for (let n = 0; n < 6; n++) {
      ctx.save()
      ctx.translate(w / 2, h / 2)
      ctx.scale(1, h / w)
      ctx.rotate((n / 6) * Math.PI * 2 + Math.PI / 2)
      const fade = (colour, alpha) => {
        const run = ctx.createLinearGradient(w * 0.3, 0, w * 0.42, 0)
        run.addColorStop(0, `rgba(${colour},0)`)
        run.addColorStop(1, `rgba(${colour},${alpha})`)
        return run
      }
      ctx.fillStyle = fade('18,24,4', 0.3)
      ctx.fillRect(0, -22, w, 44)
      ctx.setLineDash([11, 8])
      ctx.lineWidth = 2.6
      ctx.strokeStyle = fade('228,218,96', 0.75)
      ctx.beginPath()
      for (const y of [-15, 15]) { ctx.moveTo(0, y); ctx.lineTo(w, y) }
      ctx.stroke()
      ctx.restore()
    }
    // deeper where the crown turns down into its sides
    ctx.save()
    ctx.translate(w / 2, h / 2)
    ctx.scale(1, h / w)
    const shade = ctx.createRadialGradient(0, 0, w * 0.3, 0, 0, w * 0.5)
    shade.addColorStop(0, 'rgba(14,18,2,0)')
    shade.addColorStop(1, 'rgba(14,18,2,.6)')
    ctx.fillStyle = shade
    ctx.fillRect(-w, -w, w * 2, w * 2)
    ctx.restore()
  })
  cotton.anisotropy = 8
  surface(PROFILE.length, (r, angle) => {
    const [out, y] = PROFILE[r]
    // each panel sags a hair between its seams
    const sag = 0.02 * Math.sin(angle * 3 + Math.PI / 2) ** 2 * out
    return {
      at: [CX + Math.cos(angle) * RX * out, Math.max(y, edge(angle)) + sag, CZ + Math.sin(angle) * RZ * out],
      uv: [0.5 + Math.cos(angle) * out / 2, 0.5 - Math.sin(angle) * out / 2]
    }
  }, new THREE.MeshStandardMaterial({ map: cotton, roughness: 0.95, side: THREE.DoubleSide }))

  const band = canvasTexture(2048, 128, (ctx, w, h) => {
    ctx.fillStyle = '#343c15'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(255,255,220,.06)'
    for (let x = 0; x < w; x += 5) ctx.fillRect(x, 0, 2, h)
    ctx.strokeStyle = '#d9cd4c'
    ctx.lineWidth = 4
    ctx.setLineDash([13, 9])
    ctx.beginPath()
    for (const y of [20, h - 20]) { ctx.moveTo(0, y); ctx.lineTo(w, y) }
    ctx.stroke()
  })
  band.anisotropy = 8
  // rolled over the edge, down the side, and standing a little way off it at the bottom
  const BAND = [[1.03, 0.0, 0], [1.02, -0.05, 0.08], [0.985, -0.06, 0.2], [0.95, 0.02, 0.36], [0.915, 0.22, 0.7], [0.9, 0.42, 1]]
  surface(BAND.length, (r, angle, round) => {
    const [out, y, v] = BAND[r]
    return {
      at: [CX + Math.cos(angle) * RX * out, edge(angle) + y, CZ + Math.sin(angle) * RZ * out],
      uv: [round, v]
    }
  }, new THREE.MeshStandardMaterial({ map: band, roughness: 0.9, side: THREE.DoubleSide }))
  // measured on the scan at full length; the scan is set down a little smaller and off centre
  g.scale.setScalar(0.865)
  g.position.set(0.155, 0.865 * CAP_MIDDLE - CAP_MIDDLE, 0.040)
  g.visible = false
  return g
}

function cap() {
  const wrap = new THREE.Group()
  // it turns over about its middle, brim end over crown, to show the underside
  const turner = new THREE.Group()
  turner.position.y = CAP_MIDDLE
  wrap.add(turner)
  const lining = capLining()
  turner.add(lining)
  new GLTFLoader().load('/cap.glb', (gltf) => {
    const model = gltf.scene
    model.traverse((child) => {
      if (!child.isMesh) return
      child.castShadow = true
      child.receiveShadow = true
      // cloth, not plastic
      child.material.roughness = 0.85
      child.material.metalness = 0
    })
    // the scene's empties carry offsets of their own: use the model as it sits, then centre it
    model.rotation.y = CAP_TURN
    model.updateMatrixWorld(true)
    const bounds = new THREE.Box3().setFromObject(model)
    const size = bounds.getSize(new THREE.Vector3())
    const scale = CAP_LENGTH / Math.max(size.x, size.z)
    model.scale.multiplyScalar(scale)
    model.updateMatrixWorld(true)
    bounds.setFromObject(model)
    const centre = bounds.getCenter(new THREE.Vector3())
    model.position.x -= centre.x
    model.position.z -= centre.z
    model.position.y -= bounds.min.y + CAP_MIDDLE
    turner.add(model)
  })
  wrap.userData.openable = {
    lift: 0.6,
    duration: 1000,
    set(t) {
      const over = smooth(t / 0.9)
      lining.visible = over > 0.02 // out of sight while the cap is the right way up
      turner.rotation.x = -Math.PI * over
      turner.position.y = CAP_MIDDLE + Math.sin(Math.PI * over) * 2.2
    },
    // the inside of the crown, upside down: what was towards the brim is now at the top
    face: (narrow) => ({
      object: turner,
      centre: [CAP_PRINT.x, CAP_PRINT.y, CAP_PRINT.z],
      right: [1, 0, 0],
      up: [0, 0, 1],
      width: CAP_PRINT.width,
      height: CAP_PRINT.height,
      size: 440,
      margin: narrow ? [0.12, 1.2, 0.12, 1.2] : [1.0, 0.32, 1.0, 0.49]
    })
  }
  return tagged(wrap, 'experience', [0, 1.4, 0])
}

// A spray of mist, two quick puffs, in the bottle's own millimetres. Each droplet shoots out, slows in
// the air, spreads and fades; `set` takes how far through the spray it is, 0 to 1.
function mist() {
  const COUNT = 1100
  const way = new Float32Array(COUNT * 3)
  const kind = new Float32Array(COUNT * 3) // when it leaves, how far it gets, how big it is
  const aim = new THREE.Vector3(0.8, -0.24, 0.56).normalize()
  const v = new THREE.Vector3()
  for (let i = 0; i < COUNT; i++) {
    const soft = i % 4 === 0 // a few big soft ones make the cloud, the rest are fine droplets
    v.randomDirection().multiplyScalar(0.36 * Math.sqrt(Math.random())).add(aim).normalize().toArray(way, i * 3)
    kind.set([(i % 2) * 0.3 + Math.random() * 0.13, 45 + Math.random() * 95, soft ? 12 + Math.random() * 16 : 0.35 + Math.random() * 0.75], i * 3)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(way, 3))
  geometry.setAttribute('kind', new THREE.BufferAttribute(kind, 3))
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { spray: { value: 0 }, high: { value: 450 } }, // high: half the canvas, in pixels
    vertexShader: `
      attribute vec3 kind;
      uniform float spray;
      uniform float high;
      varying float shown;
      void main() {
        float life = clamp((spray - kind.x) / 0.55, 0.0, 1.0);
        vec3 at = position * kind.y * (1.0 - exp(-4.0 * life));
        at.y -= 7.0 * life * life;
        vec4 eye = modelViewMatrix * vec4(at, 1.0);
        gl_Position = projectionMatrix * eye;
        float soft = step(6.0, kind.z);
        float across = kind.z * mix(1.0, 0.35 + 1.5 * life, soft) * length(modelMatrix[0].xyz);
        gl_PointSize = max(1.2, across * projectionMatrix[1][1] * high / -eye.z);
        shown = smoothstep(0.0, 0.05, life) * pow(1.0 - life, 1.4) * mix(0.8, 0.11, soft);
      }`,
    fragmentShader: `
      varying float shown;
      void main() {
        float edge = 1.0 - smoothstep(0.1, 0.5, length(gl_PointCoord - 0.5));
        gl_FragColor = vec4(1.0, 0.96, 0.89, shown * edge);
      }`
  })
  const cloud = new THREE.Points(geometry, material)
  cloud.frustumCulled = false
  cloud.renderOrder = 8
  cloud.raycast = () => {}
  cloud.visible = false
  const canvas = new THREE.Vector2()
  cloud.onBeforeRender = (renderer) => { material.uniforms.high.value = renderer.getDrawingBufferSize(canvas).y / 2 }
  let last = 0
  return {
    cloud,
    set(t) {
      // only on the way out: nothing goes back up the nozzle as the bottle is put away
      cloud.visible = t > 0 && t < 1 && t >= last
      last = t
      material.uniforms.spray.value = t
    }
  }
}

// A perfume bottle lying on its back, from a CAD model by kathzerrato, converted for the web
// (public/about/fragrance.glb, in millimetres). The label is drawn here.
function perfume() {
  const g = new THREE.Group()
  const MM = 0.0205
  const BACK = 19 // the model's back face is this far behind its middle

  // the floor under it: a soft shadow, with light through the scent falling in the middle
  const glow = canvasTexture(256, 360, (ctx, w, h) => {
    ctx.filter = 'blur(16px)'
    ctx.fillStyle = 'rgba(0,0,0,.55)'
    ctx.fillRect(w * 0.18, h * 0.2, w * 0.66, h * 0.66)
    ctx.filter = 'blur(20px)'
    ctx.fillStyle = 'rgba(200,120,30,.22)'
    ctx.fillRect(w * 0.26, h * 0.36, w * 0.5, h * 0.44)
  })
  const floorGlow = decal(2.4, 3.4, null, 0.004, {
    material: new THREE.MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false })
  })
  floorGlow.position.set(0.05, 0.004, 0.1)
  g.add(floorGlow)

  const clearGlass = () => new THREE.MeshPhysicalMaterial({
    color: '#000000', roughness: 0.06, transparent: true, opacity: 0.6, depthWrite: false,
    blending: THREE.AdditiveBlending, envMapIntensity: 1.5
  })
  // scale a material's light from `facing` (seen straight on) to `edge` (seen side on)
  const atEdges = (material, facing, edge) => {
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
        float side = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)));
        outgoingLight *= mix(${facing.toFixed(2)}, ${edge.toFixed(2)}, smoothstep(0.08, 0.75, side));
        #include <opaque_fragment>`)
    }
    material.customProgramCacheKey = () => `edges-${facing}-${edge}`
    return material
  }

  const materials = {
    // amber you can see the leather through, deeper where the glass curves away
    liquid: atEdges(new THREE.MeshPhysicalMaterial({
      color: '#a8651a', roughness: 0.5, transparent: true, opacity: 0.8, depthWrite: false,
      specularIntensity: 0.12, envMapIntensity: 0.1
    }), 1, 0.5),
    // clear glass is nothing but its reflections, brightest where it curves away
    stopper: atEdges(clearGlass(), 0.3, 1.5),
    glass: atEdges(clearGlass(), 0.03, 1.3),
    gold: new THREE.MeshStandardMaterial({ color: '#d8a640', metalness: 1, roughness: 0.18, envMapIntensity: 1.6 }),
    white: new THREE.MeshStandardMaterial({ color: '#ecebe6', roughness: 0.5 }),
    black: new THREE.MeshStandardMaterial({ color: '#0c0b0c', roughness: 0.6 }),
    tube: new THREE.MeshStandardMaterial({ color: '#f3dfae', roughness: 0.3, transparent: true, opacity: 0.35, depthWrite: false })
  }
  materials.inner = materials.glass
  // how full it is: nothing is drawn above the level, and the surface shows as a paler line
  const level = { value: 1e6 }
  let full = 0
  let depth = 0
  const tint = materials.liquid.onBeforeCompile
  materials.liquid.onBeforeCompile = (shader) => {
    tint(shader)
    shader.uniforms.level = level
    shader.vertexShader = `varying float vHeight;\n${shader.vertexShader}`
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vHeight = position.y;')
    shader.fragmentShader = `varying float vHeight;\nuniform float level;\n${shader.fragmentShader}`
      .replace('#include <opaque_fragment>', `
        if (vHeight > level) discard;
        outgoingLight = mix(outgoingLight, vec3(1.0, 0.72, 0.36), 0.6 * smoothstep(level - 0.9, level - 0.2, vHeight));
        #include <opaque_fragment>`)
  }
  materials.liquid.customProgramCacheKey = () => 'liquid-level'
  g.userData.shiny = [materials.stopper, materials.glass, materials.gold]

  const stand = new THREE.Group()
  stand.scale.setScalar(MM)
  stand.rotation.x = -Math.PI / 2
  stand.position.y = BACK * MM
  g.add(stand)
  new GLTFLoader().load('/about/fragrance.glb', (gltf) => {
    const parts = []
    gltf.scene.traverse((child) => { if (child.isMesh) parts.push(child) })
    parts.forEach((part) => {
      part.material = materials[part.name] ?? materials.glass
      if (part.name === 'liquid') {
        part.geometry.computeBoundingBox()
        const { min, max } = part.geometry.boundingBox
        full = max.y
        depth = max.y - min.y
      }
      part.castShadow = part.name === 'gold' || part.name === 'stopper'
      part.renderOrder = { liquid: 2, tube: 1, stopper: 4 }[part.name] ?? (part.material === materials.glass ? 3 : 0)
      stand.add(part)
    })
  })

  // the paper band round the neck, with my initials
  const band = new THREE.Mesh(new THREE.CylinderGeometry(12.45, 12.45, 4, 64, 1, true), new THREE.MeshStandardMaterial({ color: '#f6f4ee', roughness: 0.8 }))
  band.position.y = 34.2
  stand.add(band)
  const initials = canvasTexture(128, 96, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = '#141213'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '600 66px "Helvetica Neue", Arial, sans-serif'
    ctx.fillText('SN', w / 2, h / 2)
  })
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.45), new THREE.MeshBasicMaterial({ map: initials, transparent: true, depthWrite: false }))
  mark.position.set(0, 34.2, 12.6)
  mark.renderOrder = 5
  stand.add(mark)

  // the label
  const label = canvasTexture(1024, 1008, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = '#fdfcf9'
    ctx.beginPath()
    ctx.roundRect(0, 0, w, h, 32)
    ctx.fill()
    ctx.fillStyle = '#0f0e0f'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const line = (text, y, size, weight, spacing, stretch = 1) => {
      ctx.save()
      ctx.translate(w / 2, h * y)
      ctx.scale(stretch, 1)
      ctx.font = `${weight} ${size}px "Helvetica Neue", Arial, sans-serif`
      ctx.letterSpacing = `${spacing}px`
      ctx.fillText(text, spacing / 2, 0)
      ctx.restore()
    }
    line('N°1', 0.2, 168, 500, 4)
    line('SADHBH', 0.42, 172, 800, 4, 1.18)
    line('IRELAND', 0.59, 84, 600, 10)
    line('EAU DE PARFUM', 0.82, 92, 600, 9)
  })
  const LABEL_W = 40
  const card = new THREE.Mesh(new THREE.PlaneGeometry(LABEL_W, 39.4, 48, 1), new THREE.MeshStandardMaterial({ map: label, transparent: true, roughness: 0.75 }))
  card.position.set(0, -8, 19.25)
  card.renderOrder = 6
  card.receiveShadow = true
  stand.add(card)

  // its back: plain paper, where what I bring is written
  const plain = canvasTexture(1024, 1008, (ctx, w, h) => {
    ctx.fillStyle = '#fbf9f3'
    ctx.beginPath()
    ctx.roundRect(0, 0, w, h, 32)
    ctx.fill()
    ctx.strokeStyle = 'rgba(15,14,15,.75)'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.roundRect(34, 34, w - 68, h - 68, 22)
    ctx.stroke()
  })
  const reverse = new THREE.Mesh(card.geometry, new THREE.MeshStandardMaterial({ map: plain, transparent: true, roughness: 0.85, side: THREE.BackSide }))
  reverse.renderOrder = 6
  card.add(reverse)

  // THE LABEL COMES OFF: it curls up from its left edge, lifts away, and turns over beside the
  // bottle (on a phone, in front of it) to show its back
  const flat = card.geometry.attributes.position.clone()
  const peel = (amount) => {
    const { position } = card.geometry.attributes
    const line = -LABEL_W / 2 + amount * LABEL_W
    const r = 5
    for (let i = 0; i < flat.count; i++) {
      const x = flat.getX(i)
      const past = line - x // how far this strip is beyond the line where the label leaves the glass
      if (past <= 0) position.setXYZ(i, x, flat.getY(i), 0)
      else if (past < Math.PI * r) position.setXYZ(i, line - r * Math.sin(past / r), flat.getY(i), r * (1 - Math.cos(past / r)))
      else position.setXYZ(i, line + past - Math.PI * r, flat.getY(i), 2 * r)
    }
    position.needsUpdate = true
    card.geometry.computeVertexNormals()
  }
  // THE SPRAY comes first: the stopper lifts off, then the mist, from the hole in the nozzle
  const spray = mist()
  spray.cloud.position.set(0, 50.5, 6)
  stand.add(spray.cloud)
  g.userData.openable = {
    lift: 0,
    duration: 4300,
    set(whole) {
      const stopper = stand.children.find((part) => part.name === 'stopper')
      if (stopper) stopper.position.y = 130 * smooth(whole / 0.24)
      spray.set(THREE.MathUtils.clamp((whole - 0.16) / 0.5, 0, 1))
      // each puff takes a little out of the bottle
      const used = smooth((whole - 0.18) / 0.36)
      level.value = used ? full + 1 - (depth * 0.13 + 1) * used : 1e6
      const t = Math.max(0, (whole - 0.4) / 0.6)
      const away = smooth((t - 0.36) / 0.6)
      const small = g.userData.openable.narrow
      peel(0.8 * smooth(t / 0.42) * (1 - smooth((t - 0.44) / 0.36)))
      card.position.set((small ? 0 : 84) * away, -8 - (small ? 10 : 2) * away, 19.25 + 34 * away + 24 * Math.sin(Math.PI * away))
      card.rotation.y = Math.PI * away
      card.scale.setScalar(1 + 0.6 * away)
    },
    // the back of the label
    face: (narrow) => ({
      object: card,
      centre: [0, 0, -0.1],
      right: [-1, 0, 0],
      up: [0, 1, 0],
      width: 35,
      height: 34.4,
      size: 440,
      margin: narrow ? [0.2, 1.2, 0.2, 0.9] : [2.05, 0.92, 0.45, 0.72]
    })
  }

  return tagged(g, 'skills', [0, BACK * 2 * MM, 0])
}

function pens() {
  const g = new THREE.Group()
  const along = (geometry) => geometry.rotateZ(Math.PI / 2)
  // pencil
  const pencil = new THREE.Group()
  pencil.add(mesh(along(new THREE.CylinderGeometry(0.1, 0.1, 2.5, 6)), gloss('#e2b33c', 0.4)))
  pencil.add(mesh(along(new THREE.CylinderGeometry(0.1, 0.02, 0.36, 6)), new THREE.MeshStandardMaterial({ color: '#e7c79b', roughness: 0.8 }), 1.43, 0, 0))
  pencil.add(mesh(along(new THREE.CylinderGeometry(0.03, 0.001, 0.1, 6)), new THREE.MeshStandardMaterial({ color: '#2a2420', roughness: 0.4 }), 1.63, 0, 0))
  pencil.add(mesh(along(new THREE.CylinderGeometry(0.105, 0.105, 0.2, 16)), metal('#c9c3b8', 0.3), -1.35, 0, 0))
  pencil.add(mesh(along(new THREE.CylinderGeometry(0.1, 0.1, 0.2, 16)), new THREE.MeshStandardMaterial({ color: '#e59aa4', roughness: 0.8 }), -1.55, 0, 0))
  pencil.rotation.x = Math.PI / 6
  pencil.position.set(0, 0.1, -0.35)
  g.add(pencil)
  // black gel pen with a clip
  const pen = new THREE.Group()
  pen.add(mesh(along(new THREE.CylinderGeometry(0.085, 0.085, 2.1, 32)), gloss('#1b1918', 0.35)))
  pen.add(mesh(along(new THREE.CylinderGeometry(0.095, 0.095, 0.75, 32)), gloss('#1b1918', 0.2), -0.85, 0.005, 0))
  pen.add(mesh(along(new THREE.CylinderGeometry(0.07, 0.025, 0.25, 24)), metal('#bdb8b0'), 1.17, 0, 0))
  pen.add(mesh(box(0.6, 0.03, 0.05, 0.012), metal('#cfcac2'), -0.8, 0.1, 0))
  pen.position.set(0.1, 0.095, 0.02)
  pen.rotation.y = 0.06
  g.add(pen)
  // white fineliner, grey cap
  const liner = new THREE.Group()
  liner.add(mesh(along(new THREE.CylinderGeometry(0.075, 0.075, 1.9, 32)), gloss('#f1eee9', 0.3)))
  liner.add(mesh(along(new THREE.CylinderGeometry(0.082, 0.082, 0.6, 32)), gloss('#7d8a92', 0.3), -0.95, 0, 0))
  liner.add(mesh(along(new THREE.CylinderGeometry(0.04, 0.012, 0.2, 16)), metal('#aaa'), 1.05, 0, 0))
  liner.position.set(-0.15, 0.08, 0.36)
  liner.rotation.y = -0.05
  g.add(liner)
  return g
}

// A closed laptop, its lid covered in stickers of the software I use.
const STICKERS = [
  // [draw, x, z, size, turn]: x/z on the lid, size in units
  ['blender', -1.85, -1.05, 1.05, -0.2],
  ['solidworks', -0.35, -1.25, 1.15, 0.08],
  ['three', 1.35, -1.0, 1.0, 0.16],
  ['figma', 2.25, 0.25, 0.95, -0.12],
  ['python', -1.95, 0.45, 0.72, 0.12],
  ['ps', -1.05, 0.85, 0.66, -0.1],
  ['ai', -0.3, 0.25, 0.66, 0.18],
  ['id', 0.45, 0.95, 0.66, -0.06],
  ['pr', 1.2, 0.35, 0.66, 0.1],
  ['html', -0.15, -0.35, 1.25, -0.05],
  ['gltf', 1.0, 1.35, 1.0, 0.05]
]

function sticker(kind) {
  return canvasTexture(256, 256, (ctx, w, h) => {
    const square = (bg, fg, text, radius = 46) => {
      ctx.fillStyle = '#fff'
      ctx.beginPath()
      ctx.roundRect(8, 8, w - 16, h - 16, radius + 8)
      ctx.fill()
      ctx.fillStyle = bg
      ctx.beginPath()
      ctx.roundRect(22, 22, w - 44, h - 44, radius)
      ctx.fill()
      ctx.fillStyle = fg
      ctx.font = '700 120px "DM Sans", sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(text, w / 2, h / 2 + 6)
    }
    const pill = (bg, fg, text, size) => {
      ctx.fillStyle = '#fff'
      ctx.beginPath()
      ctx.roundRect(6, 74, w - 12, 108, 54)
      ctx.fill()
      ctx.fillStyle = bg
      ctx.beginPath()
      ctx.roundRect(18, 86, w - 36, 84, 42)
      ctx.fill()
      ctx.fillStyle = fg
      ctx.font = `800 ${size}px "Bricolage Grotesque", sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(text, w / 2, 130)
    }
    ctx.lineJoin = 'round'
    switch (kind) {
      case 'blender': {
        ctx.fillStyle = '#fff'
        ctx.beginPath()
        ctx.arc(w / 2, h / 2, 120, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#e87d0d'
        ctx.beginPath()
        ctx.arc(w / 2, h / 2, 106, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = '#fff'
        ctx.lineWidth = 16
        ctx.beginPath()
        ctx.arc(w / 2 + 12, h / 2 - 22, 40, 0, Math.PI * 2)
        ctx.stroke()
        ctx.fillStyle = '#265787'
        ctx.beginPath()
        ctx.arc(w / 2 + 12, h / 2 - 22, 22, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#fff'
        ctx.font = '800 40px "Bricolage Grotesque", sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText('blender', w / 2, h / 2 + 70)
        break
      }
      case 'solidworks':
        pill('#da291c', '#fff', 'SolidWorks', 40)
        break
      case 'three': {
        square('#111', '#fff', '')
        ctx.strokeStyle = '#fff'
        ctx.lineWidth = 7
        ctx.beginPath()
        ctx.moveTo(70, 70)
        ctx.lineTo(186, 128)
        ctx.lineTo(96, 186)
        ctx.closePath()
        ctx.moveTo(128, 99)
        ctx.lineTo(141, 157)
        ctx.lineTo(83, 128)
        ctx.closePath()
        ctx.stroke()
        ctx.fillStyle = '#fff'
        ctx.font = '700 30px "DM Sans", sans-serif'
        ctx.fillText('three.js', w / 2, 214)
        break
      }
      case 'figma': {
        ctx.fillStyle = '#fff'
        ctx.beginPath()
        ctx.roundRect(62, 14, 132, 228, 60)
        ctx.fill()
        const r = 30
        const dots = [['#f24e1e', 98, 50], ['#ff7262', 158, 50], ['#a259ff', 98, 110], ['#1abcfe', 158, 110], ['#0acf83', 98, 170]]
        dots.forEach(([c, x, y]) => {
          ctx.fillStyle = c
          ctx.beginPath()
          ctx.arc(x, y + 18, r, 0, Math.PI * 2)
          ctx.fill()
        })
        break
      }
      case 'python':
        square('#306998', '#ffd43b', 'Py')
        break
      case 'ps':
        square('#001e36', '#31a8ff', 'Ps')
        break
      case 'ai':
        square('#330000', '#ff9a00', 'Ai')
        break
      case 'id':
        square('#49021f', '#ff3366', 'Id')
        break
      case 'pr':
        square('#00005b', '#9999ff', 'Pr')
        break
      case 'html':
        pill('#f4e7dc', '#e44d26', '</> HTML·CSS', 34)
        break
      case 'gltf':
        pill('#6aa84f', '#fff', 'glTF', 60)
        break
    }
  })
}

const KEY_ROWS = [
  [['esc', 1.5], '', '', '', '', '', '', '', '', '', '', '', '', ['', 1]],
  ['§', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', ['⌫', 1.5]],
  [['⇥', 1.5], 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']', '#'],
  [['⇪', 1.75], 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'", ['↵', 1.75]],
  [['⇧', 2.25], 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/', ['⇧', 2.25]],
  ['fn', 'ctrl', 'alt', ['⌘', 1.25], ['', 5], ['⌘', 1.25], 'alt', '◂', '▾', '▸']
]

// A 13" laptop, about 30 × 21 cm (the student cards, 8.6 cm wide, set the scale). Inside the lid
// is a glass screen; on the deck, a keyboard of separate keys and a trackpad.
function laptop() {
  const g = new THREE.Group()
  const W = 6.44
  const D = 4.485
  const BASE = 0.15
  const aluminium = new THREE.MeshStandardMaterial({ color: '#b9bcc0', metalness: 0.85, roughness: 0.38 })
  const deck = new THREE.MeshStandardMaterial({ color: '#c3c6ca', metalness: 0.7, roughness: 0.46 })
  g.add(mesh(box(W, BASE, D, 0.07, 4), deck, 0, BASE / 2, 0))

  // KEYBOARD: a dark well, the caps standing in it, their letters printed on top
  const UNIT = 0.35
  const ROW = 0.335
  const KEYS_W = 14.5 * UNIT
  const keysTop = -D / 2 + 0.42
  const rowDepth = (n) => (n === 0 ? 0.24 : ROW)
  const rowZ = (n) => keysTop + (n === 0 ? 0 : 0.24 + (n - 1) * ROW)
  const keysDepth = rowZ(6) - keysTop
  const flat = (w, d, r, y, z, material) => {
    const shape = new THREE.ShapeGeometry(roundedRectShape(w, d, r, 0, 0), 8)
    shape.computeBoundingBox()
    const mid = shape.boundingBox.getCenter(new THREE.Vector3())
    shape.translate(-mid.x, -mid.y, 0).rotateX(-Math.PI / 2)
    const m = new THREE.Mesh(shape, material)
    m.position.set(0, y, z)
    m.receiveShadow = true
    g.add(m)
    return m
  }
  flat(KEYS_W + 0.08, keysDepth + 0.08, 0.07, BASE + 0.0015, keysTop + keysDepth / 2, new THREE.MeshStandardMaterial({ color: '#0e0f10', roughness: 0.8 }))
  const cap = new THREE.MeshStandardMaterial({ color: '#1f2022', roughness: 0.58 })
  const caps = new Map()
  const legends = []
  KEY_ROWS.forEach((row, n) => {
    let x = -KEYS_W / 2
    row.forEach((key) => {
      const [legend, units] = Array.isArray(key) ? key : [key, 1]
      const w = units * UNIT
      const size = `${units}|${rowDepth(n)}`
      if (!caps.has(size)) caps.set(size, { w, d: rowDepth(n), places: [] })
      caps.get(size).places.push([x + w / 2, rowZ(n) + rowDepth(n) / 2])
      if (legend) legends.push([legend, x + w / 2, rowZ(n) + rowDepth(n) / 2])
      x += w
    })
  })
  const place = new THREE.Matrix4()
  caps.forEach(({ w, d, places }) => {
    const keys = new THREE.InstancedMesh(box(w - 0.045, 0.034, d - 0.045, 0.014, 3), cap, places.length)
    places.forEach(([x, z], n) => keys.setMatrixAt(n, place.makeTranslation(x, BASE + 0.017, z)))
    keys.castShadow = keys.receiveShadow = true
    keys.computeBoundingSphere()
    g.add(keys)
  })
  const legendMap = canvasTexture(2048, Math.round(2048 * keysDepth / KEYS_W), (ctx, w, h) => {
    const k = w / KEYS_W
    ctx.fillStyle = 'rgba(240,240,242,.9)'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    legends.forEach(([legend, x, z]) => {
      ctx.font = `500 ${legend.length > 1 ? 30 : 46}px "DM Sans", "Segoe UI Symbol", sans-serif`
      ctx.fillText(legend, (x + KEYS_W / 2) * k, (z - keysTop) * k + 3)
    })
  })
  const print = decal(KEYS_W, keysDepth, null, BASE + 0.0352, {
    material: new THREE.MeshStandardMaterial({ map: legendMap, transparent: true, roughness: 0.6, depthWrite: false })
  })
  print.position.z = keysTop + keysDepth / 2
  g.add(print)

  // speaker grilles either side of the keys
  const holes = canvasTexture(128, 1024, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(20,21,23,.75)'
    for (let y = 8; y < h; y += 16) for (let x = 8; x < w; x += 16) {
      ctx.beginPath()
      ctx.arc(x, y, 3.6, 0, Math.PI * 2)
      ctx.fill()
    }
  })
  for (const side of [-1, 1]) {
    const grille = decal(0.25, keysDepth, null, BASE + 0.0015, {
      material: new THREE.MeshStandardMaterial({ map: holes, transparent: true, roughness: 0.8, depthWrite: false })
    })
    grille.position.x = side * (KEYS_W / 2 + 0.3)
    grille.position.z = keysTop + keysDepth / 2
    g.add(grille)
  }

  const padZ = 1.18
  flat(2.78, 1.74, 0.1, BASE + 0.001, padZ, new THREE.MeshStandardMaterial({ color: '#85888c', metalness: 0.5, roughness: 0.6 }))
  flat(2.755, 1.715, 0.09, BASE + 0.002, padZ, new THREE.MeshStandardMaterial({ color: '#c0c3c7', metalness: 0.55, roughness: 0.36 }))

  // THE LID, turning on the hinge along the back
  const LID = 0.1
  const lid = new THREE.Group()
  lid.position.set(0, 0.192, -D / 2 + 0.03)
  g.add(lid)
  const barrel = new THREE.CylinderGeometry(0.065, 0.065, W * 0.78, 24)
  barrel.rotateZ(Math.PI / 2)
  g.add(mesh(barrel, new THREE.MeshStandardMaterial({ color: '#3a3c40', metalness: 0.6, roughness: 0.45 }), 0, 0.17, -D / 2 + 0.03))
  lid.add(mesh(box(W, LID, D, 0.045, 4), aluminium, 0, LID / 2, D / 2 - 0.03))
  STICKERS.forEach(([kind, x, z, size, turn], i) => {
    const material = new THREE.MeshStandardMaterial({
      map: sticker(kind), transparent: true, alphaTest: 0.5, roughness: 0.42,
      polygonOffset: true, polygonOffsetFactor: -1 - i, polygonOffsetUnits: -1 - i
    })
    const plane = decal(size * 1.15, size * 1.15, null, LID + 0.002 + i * 0.0006, { material })
    plane.position.x = x * 1.15
    plane.position.z = z * 1.15 + D / 2 - 0.03
    plane.rotation.y = turn
    lid.add(plane)
  })

  // the inside of the lid, facing down while it's shut: black glass edge to edge, then the display
  const inside = (w, h, r, depth, z, material) => {
    const geometry = new THREE.ShapeGeometry(roundedRectShape(w, h, r, 0, 0), 10)
    geometry.computeBoundingBox()
    const mid = geometry.boundingBox.getCenter(new THREE.Vector3())
    geometry.translate(-mid.x, -mid.y, 0)
    const { position, uv } = geometry.attributes
    for (let n = 0; n < position.count; n++) uv.setXY(n, position.getX(n) / w + 0.5, position.getY(n) / h + 0.5)
    geometry.rotateX(Math.PI / 2)
    const m = new THREE.Mesh(geometry, material)
    m.position.set(0, -depth, z)
    lid.add(m)
    return m
  }
  const SCREEN_W = W - 0.3
  const SCREEN_H = D - 0.42
  const screenZ = D / 2 + 0.03
  inside(W - 0.07, D - 0.07, 0.13, 0.001, D / 2 - 0.03, new THREE.MeshStandardMaterial({ color: '#050506', roughness: 0.16 }))
  const wallpaper = loader.load('/about/wallpaper.jpg')
  wallpaper.colorSpace = THREE.SRGBColorSpace
  wallpaper.anisotropy = 8
  const display = new THREE.MeshBasicMaterial({ map: wallpaper, color: 0x000000, toneMapped: false })
  inside(SCREEN_W, SCREEN_H, 0.07, 0.003, screenZ, display)
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.022, 20).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#20283a', roughness: 0.1 }))
  lens.position.set(0, -0.004, D - 0.12)
  lid.add(lens)
  // the light the screen throws on the keys
  const glow = new THREE.PointLight('#cfe0ff', 0, 7, 2)
  glow.position.set(0, -0.9, D * 0.45)
  lid.add(glow)

  g.userData.openable = {
    lift: 0,
    duration: 1700,
    set(t) {
      lid.rotation.x = -THREE.MathUtils.degToRad(116) * smooth(t / 0.8)
      const lit = smooth((t - 0.62) / 0.3)
      display.color.setScalar(lit)
      glow.intensity = lit * 5
    },
    face: (narrow) => ({
      object: lid,
      centre: [0, -0.003, screenZ],
      right: [1, 0, 0],
      up: [0, 0, 1],
      width: SCREEN_W,
      height: SCREEN_H,
      // room round the screen: the keyboard takes up the space below it
      margin: narrow ? [0.12, 0.4, 0.12, 3] : [1.1, 0.32, 1.1, 2.75]
    })
  }
  g.userData.openable.set(0)
  const port = [W / 2, 0.1, -D * 0.12] // the headphone socket, in its right side
  g.userData.port = port
  return tagged(g, 'tools', [0.69, 0.3, 2.1])
}

function studentCards() {
  const g = new THREE.Group()
  const cards = [
    ['maynooth', 'Maynooth University', 'BSc Product Design, Marketing & Innovation', '2017 – 2021', '#3f5f7f', 0.2, 0.18, 0.18],
    ['ddi', 'Dublin Design Institute', 'QQI Graphic Design', '2022 – 2023', '#8a4a5c', -0.05, 0.05, -0.02],
    ['ncad', 'NCAD', 'CEAD Drawing & Visual Investigation', '2024 – 2025', '#2f6a55', -0.2, -0.14, -0.16]
  ]
  const placed = []
  cards.forEach(([detail, school, course, years, colour, x, z, turn], i) => {
    const card = new THREE.Group()
    card.add(mesh(box(1.9, 0.016, 1.2, 0.006, 1), paper('#f6f3ee'), 0, 0.008, 0))
    const print = canvasTexture(1920, 1212, (ctx) => {
      ctx.scale(3, 3) // drawn at 640 by 404, sharp enough to read close up
      const [w, h] = [640, 404]
      ctx.fillStyle = '#f6f3ee'
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = colour
      ctx.fillRect(0, 0, w, 96)
      ctx.fillStyle = '#fff'
      ctx.font = '800 44px "Bricolage Grotesque", sans-serif'
      ctx.fillText(school, 32, 64)
      ctx.fillStyle = '#d9cfc5'
      ctx.fillRect(32, 130, 150, 190)
      ctx.fillStyle = '#2d241e'
      ctx.font = '700 34px "DM Sans", sans-serif'
      ctx.fillText('Sadhbh Nealon', 212, 166)
      ctx.font = '600 25px "DM Sans", sans-serif'
      ctx.fillStyle = '#3a2b22'
      const words = course.split(' ')
      let line = ''
      let y = 212
      words.forEach((word) => {
        const test = line ? `${line} ${word}` : word
        if (ctx.measureText(test).width > 390) {
          ctx.fillText(line, 212, y)
          line = word
          y += 32
        } else line = test
      })
      ctx.fillText(line, 212, y)
      ctx.font = '700 26px "DM Sans", sans-serif'
      ctx.fillStyle = colour
      ctx.fillText(years, 212, 330)
      ctx.fillStyle = 'rgba(0,0,0,.6)'
      for (let b = 0; b < 40; b++) ctx.fillRect(32 + b * 14, 356, b % 3 ? 5 : 9, 30)
    })
    card.add(decal(1.88, 1.18, print, 0.0165, { roughness: 0.45 }))
    card.position.set(x, i * 0.018, z)
    card.rotation.y = turn
    placed.push({ detail, card, rest: { x, y: i * 0.018, z, turn } })
    g.add(tagged(card, detail, [0.4, 0.03, -0.3]))
  })

  // OPENED: the three side by side, newest first (one above the other on a phone)
  const ORDER = ['ncad', 'ddi', 'maynooth']
  g.userData.openable = {
    lift: 0.5,
    duration: 900,
    set(t) {
      const out = smooth(t)
      placed.forEach(({ detail, card, rest }) => {
        const n = ORDER.indexOf(detail) - 1
        const [x, z] = g.userData.openable.narrow ? [0, n * 1.45] : [n * 2.15, 0]
        card.position.set(rest.x + (x - rest.x) * out, rest.y + (0.02 - rest.y) * out, rest.z + (z - rest.z) * out)
        card.rotation.y = rest.turn * (1 - out)
      })
    },
    face: (narrow) => ({
      object: g,
      centre: [0, 0.08, 0],
      right: [1, 0, 0],
      up: [0, 0, -1],
      width: narrow ? 1.9 : 6.2,
      height: narrow ? 4.1 : 1.2,
      margin: narrow ? [0.3, 0.5, 0.3, 0.9] : [0.4, 0.5, 0.4, 0.6]
    })
  }
  g.userData.note = 'study'
  g.userData.anchor = [0, 0.05, 0]
  return g
}

// A pomegranate lip balm tube, lying on its side.
function lipstick() {
  const g = new THREE.Group()
  const r = 0.19
  const length = 1.3
  // The label wraps the tube: canvas x runs round it, canvas y along it. The strip facing up
  // is a quarter of the way round.
  const label = canvasTexture(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#f4c64e'
    ctx.fillRect(0, 0, w, h)
    // faint honeycomb
    ctx.strokeStyle = 'rgba(200,140,20,.35)'
    ctx.lineWidth = 3
    const s = 38
    for (let y = 0; y < h + s; y += s * 1.5) {
      for (let x = 0; x < w + s; x += s * Math.sqrt(3)) {
        const ox = (Math.round(y / (s * 1.5)) % 2) * s * Math.sqrt(3) / 2
        ctx.beginPath()
        for (let k = 0; k < 6; k++) {
          const a = Math.PI / 6 + (k * Math.PI) / 3
          ctx.lineTo(x + ox + Math.cos(a) * s, y + Math.sin(a) * s)
        }
        ctx.closePath()
        ctx.stroke()
      }
    }
    const face = w * 0.25
    // red flavour panel beside the name
    ctx.fillStyle = '#a3262f'
    ctx.fillRect(face - 150, h * 0.08, 95, h * 0.84)
    ctx.save()
    ctx.translate(face, h / 2)
    ctx.rotate(Math.PI / 2)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#c8202e'
    ctx.font = '700 118px Georgia, "Times New Roman", serif'
    ctx.fillText('BURT’S BEES', 0, 10)
    ctx.fillStyle = '#f8e7c8'
    ctx.font = '700 44px Georgia, "Times New Roman", serif'
    ctx.fillText('POMEGRANATE', -40, 102)
    ctx.restore()
  })
  const tube = new THREE.CylinderGeometry(r, r, length, 48, 1, true)
  tube.rotateZ(Math.PI / 2)
  g.add(mesh(tube, new THREE.MeshPhysicalMaterial({ map: label, roughness: 0.35, clearcoat: 0.6 }), 0, r, 0))
  // the yellow base, and the cap in pomegranate red
  const base = new THREE.CylinderGeometry(r * 1.01, r * 1.01, 0.12, 48)
  base.rotateZ(Math.PI / 2)
  g.add(mesh(base, gloss('#f2b93a', 0.3), length / 2 + 0.06, r, 0))
  const cap = new THREE.CylinderGeometry(r * 1.04, r * 1.04, 0.42, 48)
  cap.rotateZ(Math.PI / 2)
  g.add(mesh(cap, gloss('#a51f2f', 0.25), -length / 2 - 0.19, r, 0))
  return g
}

// The earbuds' jack: its cord at the origin and its pin along +x.
function headphoneJack(white) {
  const jack = new THREE.Group()
  const plug = new THREE.CylinderGeometry(0.075, 0.07, 0.42, 20)
  plug.rotateZ(Math.PI / 2)
  jack.add(mesh(plug, white, 0.21, 0, 0))
  const pin = new THREE.CylinderGeometry(0.03, 0.03, 0.26, 16)
  pin.rotateZ(Math.PI / 2)
  jack.add(mesh(pin, metal('#c9c6c2', 0.2), 0.53, 0, 0))
  return jack
}

// Wired white earbuds, the cord lying in loose loops.
function earbuds() {
  const g = new THREE.Group()
  const white = gloss('#f6f5f2', 0.3)
  const cord = (points, segments) => {
    const rest = points.map(([x, z]) => new THREE.Vector3(x, 0.04, z))
    const curve = new THREE.CatmullRomCurve3(rest.map((point) => point.clone()), false, 'catmullrom', 0.5)
    const tube = mesh(new THREE.BufferGeometry(), white)
    tube.frustumCulled = false
    g.add(tube)
    const draw = () => {
      tube.geometry.dispose()
      tube.geometry = new THREE.TubeGeometry(curve, segments, 0.034, 8, false)
    }
    draw()
    return { rest, curve, draw }
  }
  const lead = cord([[1.35, 1.0], [0.95, 1.18], [0.25, 0.92], [-0.5, 1.12], [-1.1, 0.62], [-0.92, -0.08], [-0.22, -0.3], [0.48, 0.08], [0.6, 0.66], [0.12, 0.5], [-0.3, -0.6]], 200)
  const left = [[-0.3, -0.6], [-0.66, -0.88], [-0.86, -1.3]]
  const right = [[-0.3, -0.6], [0.08, -0.92], [0.5, -1.12]]
  const leftCord = cord(left, 60)
  const rightCord = cord(right, 60)

  // the volume remote, on the right-hand cord
  const remote = mesh(box(0.15, 0.1, 0.5, 0.05), white)
  const AHEAD = new THREE.Vector3(0, 0, 1)
  const placeRemote = () => {
    remote.position.copy(rightCord.curve.getPoint(0.42))
    remote.position.y += 0.02
    remote.quaternion.setFromUnitVectors(AHEAD, rightCord.curve.getTangent(0.42))
  }
  placeRemote()
  g.add(remote)

  const jack = headphoneJack(white)
  jack.position.set(1.35, 0.075, 0.98)
  g.add(jack)
  const jackRest = jack.position.clone()

  // the earbuds, carrying on from the end of each cord
  const bud = (points) => {
    const [x0, z0] = points[points.length - 2]
    const [x1, z1] = points[points.length - 1]
    const dx = x1 - x0
    const dz = z1 - z0
    const b = new THREE.Group()
    const stem = new THREE.CylinderGeometry(0.068, 0.058, 0.5, 20)
    stem.rotateX(Math.PI / 2)
    b.add(mesh(stem, white, 0, 0.07, -0.25))
    const head = mesh(new THREE.SphereGeometry(0.21, 32, 20), white, 0.04, 0.16, -0.6)
    head.scale.set(1, 0.78, 1.08)
    b.add(head)
    const grille = new THREE.CircleGeometry(0.075, 24)
    grille.rotateX(-Math.PI / 2)
    const mesh_ = new THREE.Mesh(grille, new THREE.MeshStandardMaterial({ color: '#8c8a86', metalness: 0.6, roughness: 0.5 }))
    mesh_.position.set(0.09, 0.325, -0.64)
    b.add(mesh_)
    b.position.set(x1, 0, z1)
    b.rotation.y = Math.atan2(-dx, -dz)
    g.add(b)
    return { b, from: b.position.clone(), lying: b.quaternion.clone() }
  }
  const buds = [{ ...bud(left), side: -1, cord: leftCord }, { ...bud(right), side: 1, cord: rightCord }]

  const level = new THREE.Object3D() // the bag's own axes, for framing

  // PLUGGED IN, THEN PUT ON: the jack goes over to the laptop's side and clicks in. The camera is the
  // visitor's head, looking down into the bag, so next the buds lift off the lining, part, and come up past either side of the screen to the ears, drawing the cord up after them.
  const EAR = 1.45 // half the width of a head, and a little
  const UPRIGHT = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0))
  const split = new THREE.Vector3()
  const splitRest = leftCord.rest[0]
  const foot = new THREE.Vector3()
  const PLUG = 0.36 // the share of the time spent plugging in
  const PIN_WAY = new THREE.Vector3(1, 0, 0)
  const TURN_IN = new THREE.Quaternion()
  const NO_TURN = new THREE.Quaternion()
  const outside = new THREE.Vector3()
  const slack = new THREE.Vector3()
  const cordAt = lead.rest.map((point) => point.clone())
  const loose = lead.rest.length - 5 // from here on the cord is drawn up to the ears
  const plugIn = (t) => {
    const { port, out, under } = g.userData.openable
    const across = smooth(t / 0.78) // over to just outside the port
    const push = smooth((t - 0.8) / 0.2) // and in
    outside.copy(port).addScaledVector(out, 0.44 + 0.7 * (1 - push))
    jack.position.lerpVectors(jackRest, outside, across)
    jack.position.y += under ? 0 : Math.sin(Math.PI * across) * 0.9
    TURN_IN.setFromUnitVectors(PIN_WAY, slack.copy(out).negate())
    jack.quaternion.slerpQuaternions(NO_TURN, TURN_IN, across)
    // the cord goes with it, lying in an easy wave between the laptop and where the buds are
    lead.rest.forEach((point, i) => {
      if (i >= loose) return
      const along = i / loose
      slack.lerpVectors(jack.position, lead.rest[loose], along)
      slack.z += Math.sin(along * Math.PI * 2) * 0.45
      // held up from the plug on, so it passes in front of whatever lies between, such as the notebook
      if (under) slack.y = 0.04
      else slack.y = jack.position.y + ((i === 1 ? 0.95 : 0.65) - jack.position.y) * Math.min(1, along * 6) * across
      cordAt[i].lerpVectors(point, slack, across)
    })
    cordAt[0].copy(jack.position)
  }
  const putIn = (whole) => {
    plugIn(Math.min(1, whole / PLUG))
    const t = Math.max(0, (whole - PLUG) / (1 - PLUG))
    const { eye, ears, route, settled } = g.userData.openable
    const settle = smooth(settled)
    const float = smooth(t / 0.38)
    const rise = Math.max(0, (t - 0.3) / 0.7) ** 2.2
    // where the two cords meet follows on behind
    split.set(
      THREE.MathUtils.lerp(splitRest.x, eye.x, float),
      splitRest.y + float * 0.25 + rise * (eye.y * 0.6),
      THREE.MathUtils.lerp(splitRest.z, eye.z + 0.9, float)
    )
    const { rest, curve, draw } = lead
    rest.forEach((point, i) => {
      const along = Math.max(0, (i - loose) / (rest.length - 1 - loose))
      foot.lerpVectors(rest[loose], split, along ** 1.4)
      if (i > loose) curve.points[i].lerpVectors(point, foot, float)
      else curve.points[i].copy(cordAt[i])
      if (i && settle) curve.points[i].lerp(route[i], settle)
    })
    if (settle) split.copy(curve.points[rest.length - 1])
    draw()
    buds.forEach(({ b, from, lying, side, cord: { curve: own, draw: redraw } }) => {
      b.position.set(
        THREE.MathUtils.lerp(from.x, eye.x + side * (0.75 + (EAR - 0.75) * rise), float),
        from.y + float * 0.8 + rise * (eye.y + 0.6),
        THREE.MathUtils.lerp(from.z, eye.z, float)
      )
      if (settle) b.position.lerp(foot.set(ears.x + side * EAR, ears.y + 1, ears.z), settle)
      b.quaternion.slerpQuaternions(lying, UPRIGHT, float * 0.35 + 0.65 * smooth((t - 0.3) / 0.4))
      b.updateMatrix()
      const [start, middle, end] = own.points
      start.copy(split)
      end.set(0, 0.04, 0).applyMatrix4(b.matrix)
      const own1 = (side < 0 ? leftCord : rightCord).rest[1]
      foot.lerpVectors(start, end, 0.45)
      foot.x += side * 0.12
      foot.z += 0.35
      middle.lerpVectors(own1, foot, float)
      redraw()
    })
    placeRemote()
  }

  const bounds = new THREE.Box3().setFromObject(g)
  const middle = bounds.getCenter(new THREE.Vector3())
  const size = bounds.getSize(new THREE.Vector3())
  g.userData.openable = {
    lift: 0,
    duration: 5000,
    wearable: true, // once in, they stay in until the music is put away
    plugsInto: 'laptop',
    // from here: the camera, the laptop's socket and the way out of it, and what to keep in view, all
    // measured as they're picked up, as things may have been moved
    eye: new THREE.Vector3(0, 9, 0),
    port: new THREE.Vector3(-3, 0.1, 0),
    out: new THREE.Vector3(1, 0, 0),
    view: null,
    // while they're worn and the whole bag is in view: the way the cord lies, from the laptop out to the
    // visitor, where the visitor's ears are, and how far it has settled into that, 0 to 1
    route: lead.rest.map((point) => point.clone()),
    ears: new THREE.Vector3(0, 20, 0),
    settled: 0,
    under: false, // coming off, the cord slides back along the lining, behind what's lying there
    set: putIn,
    face: (narrow) => {
      const { view } = g.userData.openable
      return {
        object: view ? level : g,
        centre: view ? view.centre : [middle.x, 0, middle.z],
        right: [1, 0, 0],
        up: [0, 0, -1],
        width: view ? view.width : size.x,
        height: view ? view.height : size.z,
        margin: narrow ? [0.3, 0.6, 0.3, 1.6] : [0.8, 0.5, 0.8, 0.8]
      }
    }
  }
  g.scale.setScalar(1.25)
  return tagged(g, 'music', [0, 0.1, 0])
}

// SCENE

export function createFloorScene(container, { onSelect, onMove, onFace, labels }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.domElement.className = 'bag-floor__canvas'
  renderer.domElement.style.touchAction = 'none' // nothing scrolls here, and things are dragged
  container.prepend(renderer.domElement)

  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#140d0a')
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.32

  const camera = new THREE.PerspectiveCamera(26, 1, 0.5, 200)

  // The lining: twill fabric, lit by the light coming in through the open zip.
  const floorGeometry = new THREE.PlaneGeometry(60, 60)
  floorGeometry.rotateX(-Math.PI / 2)
  const twill = twillTexture()
  const floor = new THREE.Mesh(floorGeometry, new THREE.MeshStandardMaterial({
    color: LINING, map: twill, bumpMap: twill, bumpScale: 1.4, roughness: 0.95
  }))
  floor.receiveShadow = true
  scene.add(floor)

  const sun = new THREE.SpotLight('#ffe7d1', 1200, 60, 0.62, 0.9, 2)
  sun.position.set(-1.5, 16, -3.5)
  sun.target.position.set(0, 0, 0.4)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.02
  sun.shadow.radius = 5
  scene.add(sun, sun.target)
  scene.add(new THREE.HemisphereLight('#ffe9dc', '#2a1a12', 0.35))

  // THINGS
  const things = {
    notebook: notebook(),
    wallet: wallet(),
    perfume: perfume(),
    laptop: laptop(),
    pens: pens(),
    cards: studentCards(),
    lipstick: lipstick(),
    cap: cap(),
    earbuds: earbuds(),
  }
  // glass and gold need brighter reflections than the rest of the bag
  things.perfume.userData.shiny.forEach((material) => { material.envMap = scene.environment })
  const items = Object.entries(things).map(([name, object], index) => {
    object.userData.thing = name
    const root = new THREE.Group()
    root.add(object)
    root.userData.root = true
    scene.add(root)
    return { name, root, index, lift: 0, liftTarget: 0, drop: 1, openable: object.userData.openable, open: 0, openTarget: 0 }
  })

  // Anchors for the handwritten notes: every tagged object.
  const anchors = []
  scene.traverse((object) => {
    const detail = object.userData.detail ?? object.userData.note
    if (detail) anchors.push({ object, detail, point: new THREE.Vector3(...object.userData.anchor) })
  })

  const home = { position: new THREE.Vector3(), quaternion: new THREE.Quaternion() }
  let focus = null
  let flight = null

  let layoutName = ''
  function applyLayout(name) {
    if (name === layoutName) return
    layoutName = name
    layOut()
  }
  // everything where it belongs
  function layOut() {
    const layout = LAYOUTS[layoutName]
    items.forEach((item) => {
      const [x, z, turn] = layout[item.name]
      item.root.position.set(x, 0, z)
      item.root.rotation.y = turn
    })
  }

  let width = 1
  let height = 1
  function resize() {
    width = Math.max(1, container.clientWidth)
    height = Math.max(1, container.clientHeight)
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    const layout = width / height < 0.9 ? 'tall' : 'wide'
    applyLayout(layout)
    const [w, d] = LAYOUTS[layout].bounds
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    const distance = Math.max(d / 2 / t, w / 2 / (t * camera.aspect))
    // straight down, tipped a touch so the things have some depth
    camera.position.set(0, distance * 0.985, distance * 0.17)
    camera.lookAt(0, 0, 0.1)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    home.position.copy(camera.position)
    home.quaternion.copy(camera.quaternion)
    flight = null
    if (focus) {
      const goal = closeUp(focus)
      camera.position.copy(goal.position)
      camera.quaternion.copy(goal.quaternion)
    }
  }

  // LOOKING CLOSER: the thing opens where it lies, and the camera comes down until it faces the
  // written-on surface square, so the words laid over it line up with the page or the screen.

  const narrow = () => width < 700

  function faceCorners(item) {
    const { object, centre, right, up, width: w, height: h } = item.openable.face(narrow())
    object.updateWorldMatrix(true, false)
    const at = (r, u) => new THREE.Vector3(...centre)
      .addScaledVector(new THREE.Vector3(...right), r * w / 2)
      .addScaledVector(new THREE.Vector3(...up), u * h / 2)
      .applyMatrix4(object.matrixWorld)
    return { topLeft: at(-1, 1), topRight: at(1, 1), bottomLeft: at(-1, -1), centre: at(0, 0) }
  }

  function closeUp(item) {
    // measured with the thing fully open, then put back as it was
    const { y } = item.root.position
    item.openable.narrow = narrow()
    item.root.position.y = item.openable.lift
    item.openable.set(1)
    const { topLeft, topRight, bottomLeft, centre } = faceCorners(item)
    item.root.position.y = y
    item.openable.set(item.open)
    const right = topRight.clone().sub(topLeft)
    const up = topLeft.clone().sub(bottomLeft)
    const w = right.length()
    const h = up.length()
    right.normalize()
    up.normalize()
    const normal = right.clone().cross(up)
    // the part of the canvas that's on screen, in case the page is scrolled
    const rect = renderer.domElement.getBoundingClientRect()
    const from = Math.max(0, -rect.top)
    const to = Math.min(rect.height, window.innerHeight - rect.top)
    const [ml, mt, mr, mb] = item.openable.face(narrow()).margin
    const scale = Math.min(width / (w + ml + mr), (to - from) / (h + mt + mb)) // pixels per unit
    const distance = height / (2 * scale * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)))
    const shiftX = (mr - ml) / 2
    const shiftY = (mt - mb) / 2 + ((from + to) / 2 - height / 2) / scale
    return {
      position: centre.addScaledVector(right, shiftX).addScaledVector(up, shiftY).addScaledVector(normal, distance),
      quaternion: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, normal))
    }
  }

  const socketOf = (item) => {
    const laptop = items.find((one) => one.name === item.openable.plugsInto).root.children[0]
    laptop.updateWorldMatrix(true, false)
    // a point so far out of the socket, up from it, and along the laptop's side
    return (out, up = 0, along = 0) => {
      const [x, y, z] = laptop.userData.port
      return laptop.localToWorld(new THREE.Vector3(x + out, y + up, z + along))
    }
  }

  function measurePort(item) {
    const { port, out } = item.openable
    const object = item.root.children[0]
    const at = socketOf(item)
    object.updateWorldMatrix(true, false)
    port.copy(object.worldToLocal(at(0)))
    out.copy(object.worldToLocal(at(1))).sub(port).normalize()
  }

  let lay = '' // what the cord was last laid out for
  function measureCord(item) {
    // as they lie in the bag, whatever they're in the middle of
    item.openable.settled = 0
    item.openable.under = false
    item.openable.set(0)
    lay = '' // it'll need laying out afresh, even if nothing has moved since last time
    // with both lying flat: either may be lifted a little under the pointer
    const roots = [item, items.find((one) => one.name === item.openable.plugsInto)].map((one) => one.root)
    const lifted = roots.map((root) => root.position.y)
    roots.forEach((root) => { root.position.y = 0 })
    measurePort(item)
    const socket = socketOf(item)(0)
    const view = new THREE.Box3().setFromObject(item.root.children[0]).expandByPoint(socket.clone().addScalar(-1.3)).expandByPoint(socket.clone().addScalar(1.3))
    const centre = view.getCenter(new THREE.Vector3())
    const extent = view.getSize(new THREE.Vector3())
    roots.forEach((root, n) => { root.position.y = lifted[n] })
    item.openable.view = { centre: [centre.x, 0, centre.z], width: extent.x, height: extent.z }
    item.openable.set(item.open)
  }

  // THE CORD WHILE THEY'RE WORN: out of the laptop, over the lining and off the near edge of the
  // picture, then up to the visitor. It follows the laptop if that's moved.
  const homeView = new THREE.PerspectiveCamera()
  function measureRoute(item) {
    const { route, ears } = item.openable
    const object = item.root.children[0]
    measurePort(item)
    const at = socketOf(item)
    homeView.copy(camera, false)
    homeView.position.copy(home.position)
    homeView.quaternion.copy(home.quaternion)
    homeView.updateMatrixWorld()
    const near = new THREE.Vector3(0, -1.12, 0.5).unproject(homeView).sub(home.position)
    const edge = home.position.z - near.z * home.position.y / near.y
    const FLAT = 0.05
    const points = [at(0.55), at(0.85, 0, 0.04), at(1.12, 0, 0.42), at(1.1, 0, 1.05)]
    points.slice(1).forEach((point) => { point.y = FLAT })
    const last = points[3]
    const goal = new THREE.Vector3(last.x - 0.5, FLAT, Math.max(edge, last.z + 1))
    goal.lerpVectors(last, goal, 4 / 3) // the last stretch is out of sight
    for (let i = 1; i <= 4; i++) {
      const along = i / 4
      const point = last.clone().lerp(goal, along)
      point.x += Math.sin(along * Math.PI * 2) * -0.22
      points.push(point)
    }
    points.push(new THREE.Vector3(goal.x, home.position.y * 0.5, goal.z + 1.5))
    points.push(new THREE.Vector3(home.position.x, home.position.y, goal.z + 1.5))
    points.unshift(at(0.44))
    points.forEach((point, i) => route[i].copy(object.worldToLocal(point)))
    ears.copy(object.worldToLocal(home.position.clone()))
  }

  function followLaptop(item, dt) {
    const { openable } = item
    if (item.worn) openable.settled = Math.min(1, openable.settled + dt)
    else openable.settled = Math.min(openable.settled, Math.max(0, (item.open - 0.45) / 0.55))
    if (!openable.settled) return
    const other = items.find((one) => one.name === openable.plugsInto)
    const now = [other.root.position, item.root.position, home.position].flatMap((at) => at.toArray()).concat(openable.settled, item.open, camera.aspect).map((n) => n.toFixed(4)).join()
    if (now === lay) return
    lay = now
    measureRoute(item)
    openable.set(item.open)
  }

  function leaveFocus({ settle = true } = {}) {
    if (!focus) return
    if (focus.openable.wearable) {
      // the earbuds stay in, and the cord stays plugged in
      focus.worn = true
      focus.openable.settled = settle ? 1 : 0
    } else focus.openTarget = 0
    focus = null
  }

  function flyTo(goal, duration) {
    if (!duration) {
      flight = null
      camera.position.copy(goal.position)
      camera.quaternion.copy(goal.quaternion)
      return
    }
    flight = { from: { position: camera.position.clone(), quaternion: camera.quaternion.clone() }, goal, duration, elapsed: 0 }
  }
  new ResizeObserver(resize).observe(container)
  resize()

  // PICKING AND DRAGGING

  const raycaster = new THREE.Raycaster()
  const pointer = new THREE.Vector2()
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
  const hit = new THREE.Vector3()
  let hovered = null
  let drag = null

  function pick(event) {
    const rect = renderer.domElement.getBoundingClientRect()
    pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1)
    raycaster.setFromCamera(pointer, camera)
    const hits = raycaster.intersectObjects(items.filter((item) => !item.worn).map((item) => item.root), true)
    if (!hits.length) return null
    let object = hits[0].object
    let detail = null
    while (object && !object.userData.root) {
      if (!detail && object.userData.detail) detail = object.userData.detail
      object = object.parent
    }
    return { item: items.find((item) => item.root === object), detail }
  }

  function floorPoint(event) {
    const rect = renderer.domElement.getBoundingClientRect()
    pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1)
    raycaster.setFromCamera(pointer, camera)
    return raycaster.ray.intersectPlane(plane, hit) ? hit.clone() : null
  }

  const canvas = renderer.domElement
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return
    const picked = pick(event)
    if (!picked) return
    const start = floorPoint(event)
    drag = {
      ...picked,
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      offset: start ? picked.item.root.position.clone().sub(start) : new THREE.Vector3(),
      moved: false
    }
  })

  window.addEventListener('pointermove', (event) => {
    if (drag && event.pointerId === drag.pointerId) {
      if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < (event.pointerType === 'touch' ? 9 : 5)) return
      if (!drag.moved) {
        drag.moved = true
        canvas.setPointerCapture?.(event.pointerId)
        drag.item.liftTarget = 0.55
        canvas.style.cursor = 'grabbing'
      }
      const point = floorPoint(event)
      if (point) {
        const [w, d] = LAYOUTS[layoutName].bounds
        const next = point.add(drag.offset)
        drag.item.root.position.x = THREE.MathUtils.clamp(next.x, -w / 2, w / 2)
        drag.item.root.position.z = THREE.MathUtils.clamp(next.z, -d / 2, d / 2)
      }
      return
    }
    if (event.target !== canvas || event.pointerType === 'touch') return
    const picked = pick(event)
    const item = picked?.item ?? null
    if (hovered && hovered !== item) hovered.liftTarget = 0
    hovered = item
    if (hovered) hovered.liftTarget = 0.12
    canvas.style.cursor = picked ? (picked.detail ? 'pointer' : 'grab') : ''
    labels.highlight(picked?.detail ?? null)
  })

  function endDrag(event) {
    if (!drag || event.pointerId !== drag.pointerId) return
    const { item, detail, moved } = drag
    drag = null
    item.liftTarget = hovered === item ? 0.12 : 0
    canvas.style.cursor = ''
    if (!moved && detail && event.type === 'pointerup') onSelect(detail)
    if (moved) onMove?.(item)
  }
  window.addEventListener('pointerup', endDrag)
  window.addEventListener('pointercancel', endDrag)
  canvas.addEventListener('pointerleave', () => {
    if (hovered && !drag) hovered.liftTarget = 0
    hovered = null
    labels.highlight(null)
  })

  // DROP IN, RENDER

  // THE DARK: while a thing is open the rest of the bag sinks into shadow. The scene is drawn as
  // usual, a dark sheet goes over it, and the open thing is drawn again on top, still lit.
  const DARK = 0.94
  const sheet = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.MeshBasicMaterial({ color: '#0d0806', transparent: true, depthTest: false, depthWrite: false, toneMapped: false })
  )
  sheet.frustumCulled = false
  const sheetScene = new THREE.Scene()
  sheetScene.add(sheet)
  const sheetCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  let dark = 0
  let lit = null
  let dimmed = false // everything dark, with nothing picked out

  function draw(dt) {
    // what's plugged in to the open thing, or what it plugs in to, stays lit with it
    if (focus) lit = items.filter((item) => item === focus || item.name === focus.openable.plugsInto || (item.worn && item.openable.plugsInto === focus.name))
    else if (dimmed) lit = []
    dark = THREE.MathUtils.clamp(dark + (focus || dimmed ? dt / 0.9 : -dt / 0.6), 0, 1)
    renderer.render(scene, camera)
    if (!dark || !lit) return
    sheet.material.opacity = smooth(dark) * (lit.length ? DARK : 1)
    const { background } = scene
    const others = [floor, ...items.filter((item) => !lit.includes(item)).map((item) => item.root)]
    renderer.autoClear = false
    renderer.shadowMap.autoUpdate = false
    renderer.render(sheetScene, sheetCamera)
    renderer.clearDepth()
    scene.background = null
    others.forEach((object) => { object.visible = false })
    renderer.render(scene, camera)
    others.forEach((object) => { object.visible = true })
    scene.background = background
    renderer.shadowMap.autoUpdate = true
    renderer.autoClear = true
  }

  let active = false
  let dropStart = -1
  let frame = 0
  let lastTime = 0
  const world = new THREE.Vector3()

  function tick(time) {
    frame = active ? requestAnimationFrame(tick) : 0
    const dt = Math.min(0.1, (time - lastTime) / 1000 || 0)
    lastTime = time
    items.forEach((item) => {
      if (dropStart >= 0) {
        const t = THREE.MathUtils.clamp((time - dropStart - item.index * 70) / 650, 0, 1)
        // falls, then settles with a small bounce
        const fall = 1 - t * t
        const bounce = t > 0.72 ? Math.sin(((t - 0.72) / 0.28) * Math.PI) * 0.06 : 0
        item.drop = Math.max(fall, bounce)
      }
      item.lift += (item.liftTarget - item.lift) * Math.min(1, dt * 14)
      if (item.openable && item.open !== item.openTarget) {
        const step = (dt * 1000) / item.openable.duration * (item.openTarget ? 1 : 1.7)
        item.open = THREE.MathUtils.clamp(item.open + (item.openTarget ? step : -step), 0, 1)
        item.openable.set(item.open)
      }
      const opened = item.openable ? smooth(item.open / 0.5) * item.openable.lift : 0
      item.root.position.y = Math.max(item.lift, opened) + item.drop * 6
    })
    items.forEach((item) => { if (item.openable?.wearable) followLaptop(item, dt) })
    if (flight) {
      flight.elapsed += dt * 1000
      const t = smooth(flight.elapsed / flight.duration)
      camera.position.lerpVectors(flight.from.position, flight.goal.position, t)
      camera.quaternion.slerpQuaternions(flight.from.quaternion, flight.goal.quaternion, t)
      if (flight.elapsed >= flight.duration) flight = null
    }
    if (focus) {
      camera.updateMatrixWorld()
      const rect = renderer.domElement.getBoundingClientRect()
      const screenPoint = (point) => {
        point.project(camera)
        return [rect.left + (point.x * 0.5 + 0.5) * rect.width, rect.top + (-point.y * 0.5 + 0.5) * rect.height]
      }
      const corners = faceCorners(focus)
      const [x, y] = screenPoint(corners.topLeft)
      const [x2] = screenPoint(corners.topRight)
      const [, y2] = screenPoint(corners.bottomLeft)
      const { size } = focus.openable.face(narrow())
      onFace?.({ x, y, width: x2 - x, height: y2 - y, size, narrow: narrow(), ready: !flight && focus.open === 1 })
    }
    draw(dt)

    // Hand the notes their screen positions.
    const positions = anchors.map(({ object, detail, point }) => {
      world.copy(point)
      object.localToWorld(world)
      world.project(camera)
      return { detail, x: (world.x * 0.5 + 0.5) * width, y: (-world.y * 0.5 + 0.5) * height }
    })
    labels.place(positions, { width, height, settled: dropStart >= 0 && time - dropStart > 1100 })
  }

  return {
    // Run the render loop only while the About page is showing.
    setActive(next) {
      if (next === active) return
      active = next
      if (!active) {
        // left the bag: everything shuts and goes back to its place, and the camera is where it started
        drag = null
        layOut()
        focus = null
        dimmed = false
        dark = 0
        flyTo(home, 0)
        items.forEach((item) => {
          if (!item.openable || item.worn) return // the music plays on, so the earbuds stay in
          item.open = item.openTarget = 0
          item.openable.set(0)
        })
      }
      if (active && !frame) {
        lastTime = performance.now()
        frame = requestAnimationFrame(tick)
      }
    },
    // Line the floor with the bag's own leather, taken from the model's Leather material.
    setLeather(source) {
      const material = floor.material
      const use = (texture, colorSpace) => {
        if (!texture) return null
        const copy = texture.clone()
        copy.wrapS = copy.wrapT = THREE.RepeatWrapping
        copy.repeat.set(2.2, 2.2)
        copy.offset.set(0, 0)
        copy.rotation = 0
        copy.colorSpace = colorSpace
        copy.anisotropy = 8
        copy.needsUpdate = true
        return copy
      }
      material.map = use(source.map, THREE.SRGBColorSpace)
      material.normalMap = use(source.normalMap, THREE.NoColorSpace)
      // a calm, matte lining: soft grain, no glitter where the creases catch the light
      material.normalScale.set(0.3, 0.3)
      material.roughnessMap = null
      material.roughness = 0.78
      material.bumpMap = null
      material.color.set('#ffffff')
      material.needsUpdate = true
    },
    // Open a thing and come in close. With calm, the camera cuts instead of flying.
    open(name, { calm = false } = {}) {
      const item = items.find((one) => one.name === name)
      if (!item?.openable) return false
      if (focus !== item) leaveFocus()
      dimmed = false
      item.openTarget = 1
      item.liftTarget = 0
      focus = item
      if (item.openable.plugsInto) measureCord(item)
      const goal = closeUp(item)
      if (item.openable.eye) {
        const object = item.root.children[0]
        object.updateWorldMatrix(true, false)
        item.openable.eye.copy(object.worldToLocal(goal.position.clone()))
      }
      flyTo(goal, calm ? 0 : Math.min(1600, item.openable.duration * 0.85))
      return true
    },
    close({ calm = false } = {}) {
      if (!focus && !dimmed) return
      dimmed = false
      leaveFocus({ settle: calm })
      flyTo(home, calm ? 0 : 1000)
    },
    // The whole bag goes dark, behind something that isn't in it: the business card.
    dim() {
      leaveFocus()
      dimmed = true
      flyTo(home, 0)
    },
    // a thing's edges on the screen
    edges(name) {
      const item = items.find((one) => one.name === name)
      if (!item) return null
      const box = new THREE.Box3().setFromObject(item.root)
      const rect = renderer.domElement.getBoundingClientRect()
      const xs = []
      const ys = []
      for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
        world.set(x, y, z).project(camera)
        xs.push(rect.left + (world.x * 0.5 + 0.5) * rect.width)
        ys.push(rect.top + (-world.y * 0.5 + 0.5) * rect.height)
      }
      return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) }
    },
    // lifts a thing a little and sets it down again, to point it out
    nudge(name) {
      const item = items.find((one) => one.name === name)
      if (!item || drag) return
      item.liftTarget = 0.35
      setTimeout(() => {
        if (drag?.item !== item) item.liftTarget = hovered === item ? 0.12 : 0
      }, 800)
    },
    // how far a thing has got with opening, 0 to 1
    progress: (name) => items.find((one) => one.name === name)?.open ?? 1,
    // The music's been put away: they come out of the ears, unplug, and go back where they were.
    // With atOnce they're simply back.
    putBack(name, { atOnce = false } = {}) {
      const item = items.find((one) => one.name === name)
      if (!item?.worn) return
      if (atOnce) {
        item.worn = false
        item.open = item.openTarget = item.openable.settled = 0
        item.openable.set(0)
        return
      }
      measureRoute(item)
      item.openable.eye.copy(item.openable.ears)
      item.openable.under = true
      item.worn = false
      item.openTarget = 0
    },
    dropIn() {
      dropStart = performance.now()
    },
    notes: NOTES
  }
}
