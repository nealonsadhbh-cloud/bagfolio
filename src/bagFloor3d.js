import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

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
    perfume: [0.55, 2.5, 0.45],
    pens: [-2.2, 3.6, -0.08],
    cards: [7.5, 3.2, 0.16],
    lipstick: [1.4, 4.3, 1.15],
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
    lipstick: [0.4, 9.3, 1.1],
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
  skills: 'what I bring',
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

  // boards and spine; the boards overhang the pages a little, like a real hardback
  g.add(mesh(box(W, 0.06, D, 0.012, 2), plainCloth, 0, 0.03, 0))
  const pagesMap = canvasTexture(512, 64, (ctx, w, h) => {
    ctx.fillStyle = '#efe6cf'
    ctx.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 2) {
      ctx.fillStyle = `rgba(120,100,70,${0.05 + Math.random() * 0.08})`
      ctx.fillRect(0, y, w, 1)
    }
  })
  g.add(mesh(box(W - 0.16, 0.3, D - 0.14, 0.01, 1), new THREE.MeshStandardMaterial({ map: pagesMap, roughness: 0.95 }), 0.04, 0.21, 0))
  const cover = mesh(box(W, 0.06, D, 0.012, 2), [plainCloth, plainCloth, top, plainCloth, plainCloth, plainCloth], 0, 0.39, 0)
  g.add(cover)
  g.add(mesh(box(0.14, 0.42, D, 0.06, 4), plainCloth, -W / 2 + 0.05, 0.21, 0))

  // the paper band round the middle
  const bandZ = 0.75
  const bandDepth = 1.35
  g.add(mesh(box(W + 0.04, 0.44, bandDepth, 0.012, 2), paper('#f3ecdc'), 0, 0.21, bandZ))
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
  const bandTop = decal(W + 0.03, bandDepth - 0.02, bandPrint, 0.432, { roughness: 0.8 })
  bandTop.position.z = bandZ
  g.add(bandTop)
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
    const left = 110
    ctx.fillStyle = '#fdfdfb'
    ctx.fillRect(0, 0, w, h)
    ctx.textBaseline = 'alphabetic'
    ctx.textAlign = 'start'
    ctx.fillStyle = '#1b1b1b'
    ctx.font = '400 104px "Instrument Serif", Georgia, serif'
    ctx.fillText('Sadhbh Nealon', left, 190)
    ctx.fillStyle = '#6b6b6b'
    ctx.font = '500 30px "DM Sans", sans-serif'
    ctx.letterSpacing = '5px'
    ctx.fillText('CREATIVE TECHNOLOGIST', left, 250)
    ctx.letterSpacing = '0px'
    ctx.font = '400 32px "DM Sans", sans-serif'
    ctx.fillText('Ireland · Open to relocation', left, 302)
    const rows = [
      ['EMAIL', 'nealon.sadhbh@gmail.com'],
      ['LINKEDIN', 'linkedin.com/in/sadhbh-nealon'],
      ['CV', 'Download PDF ↓'],
    ]
    rows.forEach(([label, value], i) => {
      const y = 500 + i * 68
      ctx.fillStyle = '#6b6b6b'
      ctx.font = '600 24px "DM Sans", sans-serif'
      ctx.letterSpacing = '5px'
      ctx.fillText(label, left, y)
      ctx.letterSpacing = '0px'
      ctx.fillStyle = '#1b1b1b'
      ctx.font = '400 36px "DM Sans", sans-serif'
      ctx.fillText(value, left + 230, y)
    })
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

function cap() {
  const wrap = new THREE.Group()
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
    model.position.y -= bounds.min.y
    wrap.add(model)
  })
  return tagged(wrap, 'experience', [0, 1.4, 0])
}

// A tall, heavy-based glass perfume bottle lying on its side, neck towards -z: blush scent,
// a slim gold ring and a black pebble cap, with the lettering printed straight on the glass.
function perfume() {
  const g = new THREE.Group()
  const W = 1.24
  const H = 0.56
  const D = 1.86

  // clear glass, faintly green at the edges, mostly reflections: the leather shows through
  const glass = new THREE.MeshPhysicalMaterial({
    color: '#eef6f0',
    roughness: 0.03,
    transparent: true,
    opacity: 0.1,
    depthWrite: false,
    specularIntensity: 1,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    envMapIntensity: 1.2
  })
  // the scent: a warm peach champagne
  const juice = new THREE.MeshPhysicalMaterial({
    color: '#f6d2b0',
    roughness: 0.06,
    transparent: true,
    opacity: 0.88,
    emissive: new THREE.Color('#d9965e'),
    emissiveIntensity: 0.32,
    clearcoat: 0.6,
    envMapIntensity: 1.4
  })
  const gold = metal('#d9b878', 0.16)

  // the floor under it: a soft shadow, warmed pink in the middle by light through the scent
  const glow = canvasTexture(256, 360, (ctx, w, h) => {
    ctx.filter = 'blur(18px)'
    ctx.fillStyle = 'rgba(0,0,0,.4)'
    ctx.fillRect(w * 0.2, h * 0.14, w * 0.62, h * 0.74)
    ctx.filter = 'blur(22px)'
    ctx.fillStyle = 'rgba(255,190,130,.45)'
    ctx.fillRect(w * 0.3, h * 0.3, w * 0.42, h * 0.4)
  })
  const floorGlow = decal(2.2, 3.1, null, 0.004, {
    material: new THREE.MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false })
  })
  floorGlow.position.set(0.12, 0.004, 0.12)
  g.add(floorGlow)

  // the glass, with thick walls and a heavy clear base (the +z end)
  const bottle = mesh(box(W, H, D, 0.1, 5), glass, 0, H / 2, 0)
  bottle.castShadow = false
  bottle.renderOrder = 2
  g.add(bottle)
  const base = 0.3
  const wall = 0.11
  const liquid = mesh(box(W - wall * 2, H - 0.2, D - base - wall, 0.16, 5), juice, 0, H / 2, (wall - base) / 2)
  liquid.castShadow = false
  g.add(liquid)
  // a thin gold plate under the base, as on the bottle it's modelled on
  g.add(mesh(box(W + 0.02, H + 0.02, 0.03, 0.01, 2), gold, 0, H / 2, D / 2 + 0.015))

  // sharp highlights where the light catches the glass edges
  const shine = canvasTexture(256, 32, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, 0)
    grad.addColorStop(0, 'rgba(255,255,255,0)')
    grad.addColorStop(0.25, 'rgba(255,255,255,.85)')
    grad.addColorStop(0.8, 'rgba(255,255,255,.6)')
    grad.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, h * 0.3, w, h * 0.4)
  })
  const shineMaterial = new THREE.MeshBasicMaterial({ map: shine, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  const streakLong = decal(D - 0.3, 0.05, null, H + 0.004, { material: shineMaterial })
  streakLong.geometry.rotateY(Math.PI / 2)
  streakLong.position.set(-W / 2 + 0.07, H + 0.004, 0)
  g.add(streakLong)
  const streakBase = decal(W - 0.3, 0.05, null, H + 0.004, { material: shineMaterial })
  streakBase.position.set(0.05, H + 0.004, D / 2 - base / 2)
  g.add(streakBase)

  // the neck: a short glass stem and a slim gold ring
  const neck = new THREE.CylinderGeometry(0.15, 0.17, 0.12, 32)
  neck.rotateX(Math.PI / 2)
  g.add(mesh(neck, glass, 0, H / 2, -D / 2 - 0.05))
  const ring = new THREE.CylinderGeometry(0.2, 0.2, 0.06, 48)
  ring.rotateX(Math.PI / 2)
  g.add(mesh(ring, gold, 0, H / 2, -D / 2 - 0.12))

  // the cap: a black lacquer pebble, a little off-centre and tilted
  const pebble = new THREE.SphereGeometry(1, 64, 40)
  pebble.scale(0.4, 0.29, 0.46)
  const capMaterial = new THREE.MeshPhysicalMaterial({ color: '#0d0a09', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03 })
  const cap = mesh(pebble, capMaterial, 0.04, H / 2 + 0.02, -D / 2 - 0.5)
  cap.rotation.y = 0.22
  g.add(cap)

  // lettering printed on the glass: Sì, and my name along the base
  const print = canvasTexture(512, 768, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(30,22,18,.92)'
    ctx.textAlign = 'center'
    ctx.font = '400 120px Georgia, "Times New Roman", serif'
    ctx.fillText('Sì', w / 2, h * 0.47)
    ctx.font = '400 30px Georgia, "Times New Roman", serif'
    ctx.letterSpacing = '6px'
    ctx.fillText('SADHBH NEALON', w / 2 + 3, h * 0.83)
  })
  const printMaterial = new THREE.MeshBasicMaterial({ map: print, transparent: true, depthWrite: false })
  const printed = decal(W - 0.12, D - 0.06, null, H + 0.003, { material: printMaterial })
  g.add(printed)

  return tagged(g, 'skills', [0, H, 0])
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
  ['js', -1.95, 0.45, 0.72, 0.12],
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
      case 'js':
        square('#f7df1e', '#111', 'JS', 18)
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

function laptop() {
  const g = new THREE.Group()
  const aluminium = new THREE.MeshStandardMaterial({ color: '#b9bcc0', metalness: 0.85, roughness: 0.38 })
  g.add(mesh(box(5.6, 0.13, 3.9, 0.12, 4), aluminium, 0, 0.065, 0))
  g.add(mesh(box(5.56, 0.02, 3.86, 0.008, 1), new THREE.MeshStandardMaterial({ color: '#2a2b2e', roughness: 0.6 }), 0, 0.14, 0.01))
  g.add(mesh(box(5.6, 0.11, 3.9, 0.1, 4), aluminium, 0, 0.205, 0))
  // the hinge along the back
  const hinge = new THREE.CylinderGeometry(0.07, 0.07, 4.4, 24)
  hinge.rotateZ(Math.PI / 2)
  g.add(mesh(hinge, new THREE.MeshStandardMaterial({ color: '#4a4c50', metalness: 0.7, roughness: 0.4 }), 0, 0.14, -1.92))
  STICKERS.forEach(([kind, x, z, size, turn], i) => {
    const material = new THREE.MeshStandardMaterial({
      map: sticker(kind), transparent: true, alphaTest: 0.5, roughness: 0.42,
      polygonOffset: true, polygonOffsetFactor: -1 - i, polygonOffsetUnits: -1 - i
    })
    const plane = decal(size, size, null, 0.262 + i * 0.0006, { material })
    plane.position.x = x
    plane.position.z = z
    plane.rotation.y = turn
    g.add(plane)
  })
  // a 13" laptop is about 30 × 21 cm (the student cards, 8.6 cm wide, set the scale)
  g.scale.set(1.15, 1, 1.15)
  return tagged(g, 'tools', [0.6, 0.27, 1.85])
}

function studentCards() {
  const g = new THREE.Group()
  const cards = [
    ['maynooth', 'Maynooth University', 'BSc Product Design, Marketing & Innovation', '2017 – 2021', '#3f5f7f', 0.2, 0.18, 0.18],
    ['ddi', 'Dublin Design Institute', 'QQI Graphic Design', '2022 – 2023', '#8a4a5c', -0.05, 0.05, -0.02],
    ['ncad', 'NCAD', 'CEAD Drawing & Visual Investigation', '2024 – 2025', '#2f6a55', -0.2, -0.14, -0.16]
  ]
  cards.forEach(([detail, school, course, years, colour, x, z, turn], i) => {
    const card = new THREE.Group()
    card.add(mesh(box(1.9, 0.016, 1.2, 0.006, 1), paper('#f6f3ee'), 0, 0.008, 0))
    const print = canvasTexture(640, 404, (ctx, w, h) => {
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
      ctx.font = '500 23px "DM Sans", sans-serif'
      ctx.fillStyle = '#5a463b'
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
    g.add(tagged(card, detail, [0.4, 0.03, -0.3]))
  })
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

// Wired white earbuds, the cord lying in loose loops.
function earbuds() {
  const g = new THREE.Group()
  const white = gloss('#f6f5f2', 0.3)
  const cord = (points) => {
    const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0.04, z)), false, 'catmullrom', 0.5)
    const tube = mesh(new THREE.TubeGeometry(curve, 220, 0.034, 8, false), white)
    g.add(tube)
    return curve
  }
  cord([[1.35, 1.0], [0.95, 1.18], [0.25, 0.92], [-0.5, 1.12], [-1.1, 0.62], [-0.92, -0.08], [-0.22, -0.3], [0.48, 0.08], [0.6, 0.66], [0.12, 0.5], [-0.3, -0.6]])
  const left = [[-0.3, -0.6], [-0.66, -0.88], [-0.86, -1.3]]
  const right = [[-0.3, -0.6], [0.08, -0.92], [0.5, -1.12]]
  cord(left)
  const rightCurve = cord(right)

  // the volume remote, on the right-hand cord
  const remote = mesh(box(0.15, 0.1, 0.5, 0.05), white)
  const at = rightCurve.getPoint(0.42)
  const along = rightCurve.getTangent(0.42)
  remote.position.set(at.x, 0.06, at.z)
  remote.rotation.y = Math.atan2(along.x, along.z)
  g.add(remote)

  // the jack
  const plug = new THREE.CylinderGeometry(0.075, 0.07, 0.42, 20)
  plug.rotateZ(Math.PI / 2)
  g.add(mesh(plug, white, 1.56, 0.075, 0.98))
  const pin = new THREE.CylinderGeometry(0.03, 0.03, 0.26, 16)
  pin.rotateZ(Math.PI / 2)
  g.add(mesh(pin, metal('#c9c6c2', 0.2), 1.88, 0.075, 0.98))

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
  }
  bud(left)
  bud(right)
  g.scale.setScalar(1.25)
  return tagged(g, 'music', [0, 0.1, 0])
}

// SCENE

export function createFloorScene(container, { onSelect, onMove, labels }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.domElement.className = 'bag-floor__canvas'
  renderer.domElement.style.touchAction = 'pan-y'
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
  const items = Object.entries(things).map(([name, object], index) => {
    object.userData.thing = name
    const root = new THREE.Group()
    root.add(object)
    root.userData.root = true
    scene.add(root)
    return { name, root, index, lift: 0, liftTarget: 0, drop: 1 }
  })

  // Anchors for the handwritten notes: every tagged object.
  const anchors = []
  scene.traverse((object) => {
    const detail = object.userData.detail ?? object.userData.note
    if (detail) anchors.push({ object, detail, point: new THREE.Vector3(...object.userData.anchor) })
  })

  let layoutName = ''
  function applyLayout(name) {
    if (name === layoutName) return
    layoutName = name
    const layout = LAYOUTS[name]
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
    const hits = raycaster.intersectObjects(items.map((item) => item.root), true)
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
      touch: event.pointerType === 'touch',
      x: event.clientX,
      y: event.clientY,
      offset: start ? picked.item.root.position.clone().sub(start) : new THREE.Vector3(),
      moved: false
    }
  })

  window.addEventListener('pointermove', (event) => {
    if (drag && event.pointerId === drag.pointerId) {
      if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 5) return
      // Touch keeps scrolling the page; things are only tapped there.
      if (drag.touch) {
        drag = null
        return
      }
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

  let active = false
  let dropStart = -1
  let frame = 0
  let lastTime = 0
  const world = new THREE.Vector3()

  function tick(time) {
    frame = active ? requestAnimationFrame(tick) : 0
    const dt = Math.min(0.05, (time - lastTime) / 1000 || 0)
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
      item.root.position.y = item.lift + item.drop * 6
    })
    renderer.render(scene, camera)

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
    dropIn() {
      dropStart = performance.now()
    },
    notes: NOTES
  }
}
