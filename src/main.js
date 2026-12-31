import './style.css'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { createBagStory } from './bagStory.js'
import { createBagSketch } from './bagSketch.js'
import { createProjectPanel, projectFromHref, PROJECTS } from './projectPanel.js'
import { createTour } from './tour.js'
import { createIntro } from './intro.js'


// SCENE

const scene = new THREE.Scene()
scene.background = new THREE.Color(0xf3f0ea)



// CAMERA

const camera = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
)

camera.position.set(
  0,
  -0.8,
  4
)

// RENDERER

const renderer = new THREE.WebGLRenderer({
  antialias: true
})

// a phone's screen is small but very sharp, and at one dot per css pixel the bag looks soft on it
if (Math.min(window.innerWidth, window.innerHeight) < 600) {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
}

renderer.setSize(
  window.innerWidth,
  window.innerHeight
)

renderer.outputColorSpace =
  THREE.SRGBColorSpace

document.body.appendChild(
  renderer.domElement
)



// NAME TAG

const nameTag = document.createElement('div')

nameTag.className = 'name-tag'

nameTag.innerHTML = `
  <div class="name-title">Sadhbh Nealon</div>
  <div class="name-role">Creative Technologist</div>

  <nav class="name-subtitle name-links" aria-label="Main">
    <button class="name-link name-about" type="button">About</button>
    <span class="name-links__dot" aria-hidden="true">·</span>
    <button class="name-link name-contact" type="button">Contact</button>
    <button class="name-link name-tour tour-button" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg><span></span></button>
  </nav>
`

document.body.appendChild(nameTag)

const charmPrompt = document.createElement('div')

charmPrompt.innerHTML = `
  <div class="prompt-line1">
    <span class="prompt-word">Charmed?</span>
    <svg class="prompt-sparkle" viewBox="-3 -3 54 62" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="prompt-chrome" cx="48%" cy="37%" r="67%">
          <stop offset="0" stop-color="#ffffff"/>
          <stop offset=".32" stop-color="#f9fbfb"/>
          <stop offset=".5" stop-color="#dfe5e5"/>
          <stop offset=".63" stop-color="#899698"/>
          <stop offset=".72" stop-color="#f8faf9"/>
          <stop offset=".83" stop-color="#a8b2b2"/>
          <stop offset=".94" stop-color="#566365"/>
          <stop offset="1" stop-color="#e4e9e9"/>
        </radialGradient>
        <linearGradient id="prompt-chrome-loop" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#ffffff"/>
          <stop offset=".35" stop-color="#899597"/>
          <stop offset=".55" stop-color="#ffffff"/>
          <stop offset=".8" stop-color="#667375"/>
          <stop offset="1" stop-color="#e6ebeb"/>
        </linearGradient>
      </defs>
      <g transform="rotate(-23 24 28)">
      <circle cx="32.5" cy="7" r="4.5" fill="none" stroke="#586365" stroke-width="3"/>
      <circle cx="32.5" cy="7" r="4.5" fill="none" stroke="url(#prompt-chrome-loop)" stroke-width="1.8"/>
      <path d="M29 12 C27 20 24 22 17 20 L7 17 C4 16 3 19 6 21
        C13 26 15 29 13 35 L9 47 C8 51 10 52 13 49 L22 38
        C26 34 31 34 39 36 C42 37 43 34 40 32 C32 26 29 21 29 12 Z"
        fill="url(#prompt-chrome)" stroke="#667275" stroke-width="1" stroke-linejoin="round"/>
      <path d="M7 18 C16 22 22 25 27 16 M10 47 C15 37 19 32 17 28"
        fill="none" stroke="#fff" stroke-width="1.2" stroke-linecap="round" opacity=".9"/>
      <path d="M13 46 C20 36 25 31 37 34"
        fill="none" stroke="#657274" stroke-width=".8" stroke-linecap="round" opacity=".65"/>
      </g>
    </svg>
  </div>
  <div class="prompt-line2">
    ${window.matchMedia('(hover: none)').matches ? 'Tap' : 'Click'} a bagcharm
  </div>
`

charmPrompt.className = 'charm-prompt'

document.body.appendChild(charmPrompt)
const arHud = document.createElement('div')

arHud.className = 'ar-hud'

arHud.innerHTML = `

<div class="compass">
  N 024°
</div>

<div class="route-line"></div>

<div class="route-node node1">
  <span class="route-label"><span>Base Station</span><small>2.1 km</small></span>
</div>
<div class="route-node node2">
  <span class="route-label"><span>Lift Access</span><small>320 m</small></span>
</div>
<div class="route-node node3">
  <span class="route-label"><span>Summit Route</span><small>1.4 km</small></span>
</div>

`

document.body.appendChild(arHud)
arHud.style.opacity = '0'

const promptStyle = document.createElement('style')

promptStyle.innerHTML = `
.ar-hud{

  position:fixed;
  inset:0;

  opacity:0;

  pointer-events:none;

  z-index:3000;

  background:
    rgba(0,0,0,.98);

  transition:
    opacity .5s ease;

}

.nav-ring{

  position:absolute;

  width:320px;
  height:320px;

  border:2px solid
  rgba(137,231,255,.18);

  border-radius:50%;

  left:50%;
  top:50%;

  transform:
    translate(-50%,-50%);

}

.nav-arrow{

  position:absolute;

  left:50%;
  top:50%;

  transform:
    translate(-50%,-50%);

  color:#89e7ff;

  font-size:5rem;

  text-shadow:
    0 0 20px #89e7ff,
    0 0 40px #89e7ff;

}
.elevation{

  position:absolute;

  right:60px;
  top:50%;

  width:4px;
  height:180px;

  background:
  linear-gradient(
    to top,
    transparent,
    white
  );

}
.route-line{

  position:absolute;

  left:53%;
  top:34%;

  width:10px;
  height:53%;

  transform:
    rotate(11deg);

  background:
    repeating-linear-gradient(
      to bottom,
      #8fe9ff 0 14px,
      transparent 14px 34px
    );

  filter:
    drop-shadow(
      0 0 12px #8fe9ff
    );

}
    .route-node{

  position:absolute;

  width:14px;
  height:14px;

  border-radius:50%;

  background:#a8efff;

  box-shadow:
    0 0 18px #a8efff;

}

.route-node::after{

  content:"";

  position:absolute;

  left:3px;
  top:12px;

  border-left:4px solid transparent;
  border-right:4px solid transparent;
  border-top:7px solid #a8efff;

}

.route-label{

  position:absolute;

  top:11px;
  left:16px;

  display:flex;
  flex-direction:column;
  gap:3px;

  color:#b9f4ff;
  font-size:1rem;
  font-weight:600;
  line-height:1.25;
  white-space:nowrap;
  z-index:2;

}

.node1 .route-label,
.node2 .route-label{
  left:auto;
  right:20px;
  text-align:right;
}

.node3 .route-label{
  left:20px;
}

.route-label small{

  color:#8fe9ff;
  font-size:.85rem;
  font-weight:400;

}

.node1{
  left:46%;
  top:78%;
}

.node2{
  left:52%;
  top:62%;
}

.node3{
  left:58%;
  top:43%;
}
.compass{

  position:absolute;

  top:55px;
  left:50%;

  transform:
    translateX(-50%);

  color:#8fe9ff;

  letter-spacing:.25em;

  font-size:1rem;

  text-shadow:
    0 0 12px #8fe9ff;

}
.name-tag{
  position:fixed;
  top:40px;
  left:40px;
  z-index:1000;
  pointer-events:none;
}

/* the name block's type lives in style.css */

.charm-prompt{
  position:fixed;
  right:40px;
  bottom:40px;
  text-align:right;
  z-index:1000;
  pointer-events:none;
  transition:opacity .4s ease;
}

/* Work has already taken them to the charms, so the invitation steps aside */
.charm-prompt.is-away{
  opacity:0;
}

.prompt-line1{
  position:relative;
  display:inline-block;
  font-family:'Instrument Serif', Georgia, serif;
  /* a little above the "How I built this" pill, well below the name */
  font-size:clamp(1.2rem, 1.45vw, 1.4rem);
  font-style:italic;
  font-weight:400;
  letter-spacing:0;
  color:#1a1a1a;
  opacity:1;
}

.prompt-line1.show{
  opacity:1;
  transition:none;
}

.prompt-word{
  display:inline-block;
  padding:0 .08em;
  white-space:nowrap;
  opacity:1;
  clip-path:inset(0 100% 0 0);
}

.prompt-sparkle{
  position:absolute;
  top:50%;
  left:0;
  width:40px;
  height:46px;
  opacity:0;
  transform:translate(-50%,-50%) scale(.4);
  filter:drop-shadow(0 1px 2px rgba(0,0,0,.25));
  pointer-events:none;
}

.prompt-line1.show .prompt-word{
  animation:charm-reveal 1.8s linear both;
}

.prompt-line1.show .prompt-sparkle{
  animation:charm-swipe 1.8s linear both;
}

@keyframes charm-reveal{
  from{clip-path:inset(0 100% 0 0);}
  to{clip-path:inset(0 0 0 0);}
}

@keyframes charm-swipe{
  0%{left:0; opacity:0; transform:translate(-50%,-50%) scale(.4);}
  10%{opacity:1; transform:translate(-50%,-50%) scale(1);}
  90%{opacity:1; transform:translate(-50%,-50%) scale(1);}
  100%{left:100%; opacity:0; transform:translate(-50%,-50%) scale(.4);}
}

.prompt-line2{
  margin-top:5px;
  font-family:'DM Sans', system-ui, sans-serif;
  font-size:0.64rem;
  font-weight:500;
  line-height:1.2;
  min-height:1.2em;
  letter-spacing:0.16em;
  text-transform:uppercase;
  color:#6b6760;
  opacity:0;
}

.show{
  opacity:0.7;
  transition:opacity 1.5s ease;
}

.charm-prompt .show{
  opacity:1;
}

.prompt-line2.is-hovering{
  opacity:1;
  transition:opacity .15s ease;
}

.hide{
  opacity:0;
  transition:opacity 2s ease;
}
`
document.head.appendChild(promptStyle)
const promptLine1 =
  charmPrompt.querySelector('.prompt-line1')

const promptLine2 =
  charmPrompt.querySelector('.prompt-line2')
const defaultPromptText = promptLine2.textContent.trim()

let promptStarted = window.location.pathname !== '/' &&
  window.location.pathname !== '/index.html'
let charmLabelReady = false

function showCharmPrompt() {
  promptStarted = true
  promptLine1.classList.add('show')
  setTimeout(() => {
    promptLine2.classList.add('show')
    setTimeout(() => {
      charmLabelReady = true
    }, 4500)
  }, 2000)
}






// LIGHTS

const ambient =
  new THREE.AmbientLight(
    0xffffff,
    2
  )

scene.add(ambient)

const keyLight =
  new THREE.DirectionalLight(
    0xffffff,
    4
  )

keyLight.position.set(
  5,
  5,
  5
)

scene.add(keyLight)

// CONTROLS

const controls =
  new OrbitControls(
    camera,
    renderer.domElement
  )

controls.enableDamping = true
controls.autoRotate = true
controls.autoRotateSpeed = 0.55

const bagStory = createBagStory({ camera, renderer })


// RAYCASTER

const raycaster =
  new THREE.Raycaster()

const mouse =
  new THREE.Vector2()

const isKeychainMesh = (name) =>
  name === 'Mesh_1_1' ||
  name === 'Mesh_1001' ||
  name === 'Torus009' ||
  name === 'Plastic001' ||
  name === 'Plastic.001' ||
  name.startsWith('Mesh005')

// MODEL VARIABLES

let bagModel = null

let leisureClicked = false
let leisureClickedAt = 0
let archiveClicked = false
let archiveClickedAt = 0
let archiveNavigationScheduled = false
let archiveLoop = null
// THE LOCK: it springs open when Archive is picked, and stays open for as long as Archive does. In Work
// it also opens while its tag or charm is hovered. The hoop pops up out of the body, then swings
// round on its long leg, clear of the strap.
let workLockTarget = 0
let lockOpen = 0 // seconds into the move, 0 shut
const LOCK_TIME = 0.75
const LOCK_REST = new THREE.Vector3(0.105, 0.171, 0.056)
const LOCK_LEG = new THREE.Vector3(0.0901, 0.16761, 0.04442) // the foot of the long leg
const LOCK_UP = new THREE.Vector3(0.6148, 0.6707, -0.415).normalize() // the way the legs point
const LOCK_LIFT = 0.0042
const LOCK_SWING = THREE.MathUtils.degToRad(-22)
function updateLock(seconds) {
  if (!archiveLoop) return
  const open = archiveClicked || workLockTarget > 0 || projectPanel.current === 'archive'
  const next = THREE.MathUtils.clamp(lockOpen + (open ? seconds : -seconds), 0, LOCK_TIME)
  if (next === lockOpen) return
  lockOpen = next
  const t = lockOpen / LOCK_TIME
  // up quickly, only just clear of the body, then settling
  const pop = Math.min(t / 0.5, 1)
  const lift = LOCK_LIFT * (1 + (pop - 1) ** 3)
  archiveLoop.quaternion.setFromAxisAngle(LOCK_UP, LOCK_SWING * THREE.MathUtils.smootherstep(t, 0.3, 1))
  archiveLoop.position.copy(LOCK_REST).sub(LOCK_LEG).applyQuaternion(archiveLoop.quaternion)
    .add(LOCK_LEG).addScaledVector(LOCK_UP, lift)
}
// THE TRISKELE: a third of a turn on its own centre whenever Trivet is picked, so it lands looking as it began
const TRISKELE_TIME = 1.8
let triskeleTurn = TRISKELE_TIME // seconds into the turn
let triskeleRest = null
let triskeleShown = null // the project last seen open, so autoplay turns it too
function spinTriskele() {
  if (triskeleTurn >= TRISKELE_TIME) triskeleTurn = 0
}
function updateTriskele(seconds) {
  if (!triskeleCharm) return
  if (triskeleShown !== projectPanel.current) {
    triskeleShown = projectPanel.current
    if (triskeleShown === 'trivet') spinTriskele()
  }
  if (triskeleTurn >= TRISKELE_TIME) return
  triskeleRest = triskeleTurn === 0 ? triskeleCharm.rotation.z : triskeleRest
  triskeleTurn = Math.min(triskeleTurn + seconds, TRISKELE_TIME)
  // an unhurried turn: easing in, then slowing to a stop
  triskeleCharm.rotation.z = triskeleRest -
    Math.PI * 2 / 3 * THREE.MathUtils.smoothstep(triskeleTurn / TRISKELE_TIME, 0, 1)
}
let emrldClicked = false
let comhClicked = false
let comhClickedAt = 0
// the charm zoom: the bag settles face-on while the camera moves in, towards the Comh keychain
// when it was clicked, or towards all the charms together when Work was
const COMH_ZOOM_TIME = 1700
const comhZoom = { bagFrom: 0, bagTo: 0, charmLocal: new THREE.Vector3(), distance: 2 }
const comhRestPosition = new THREE.Vector3(0, -0.8, 4)
const comhRestLook = new THREE.Vector3(0, -1.5, 0)
const comhCharm = new THREE.Vector3()
const comhCamera = new THREE.Vector3()
const comhLook = new THREE.Vector3()

function startComhZoom({ allCharms = false } = {}) {
  comhClicked = true
  comhClickedAt = performance.now()
  controls.autoRotate = false
  if (!bagModel) return
  bagModel.updateMatrixWorld(true)
  const box = new THREE.Box3()
  const targets = allCharms
    ? [...charmPivots.values(), leisureCharm, ...carabinerParts]
    : [charmPivots.get('keychain')]
  targets.forEach((object) => { if (object) box.expandByObject(object) })
  if (box.isEmpty()) return
  const centre = box.getCenter(new THREE.Vector3())
  const size = box.getSize(new THREE.Vector3())
  // a gentle push in, about halfway, keeping the whole group in view
  comhZoom.distance = Math.max(comhRestPosition.distanceTo(centre) * 0.55, size.length() * (allCharms ? 1.1 : 3))
  if (allCharms) {
    // Work labels every charm, so the charms keep to the middle of the screen with room for the
    // labels either side: on a narrow phone that can mean staying back rather than moving in
    const halfWide = Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * camera.aspect)
    const share = camera.aspect < 0.8 ? 0.4 : 0.5
    const fit = (Math.max(size.x, size.z) / 2) / (share * Math.tan(halfWide))
    comhZoom.distance = Math.min(Math.max(comhZoom.distance, fit), comhRestPosition.distanceTo(centre))
  }
  // the bag settles face-on, where the keychain hangs at the front
  comhZoom.bagFrom = bagModel.rotation.y
  comhZoom.bagTo = 0
  comhZoom.charmLocal.copy(bagModel.worldToLocal(centre.clone()))
}
let subzeroClicked = false

let archiveTimer = 0

let leisureCharm = null
let horseCharm = null
let lockShackle = null
let zipper = null
let emrldRope = null
let carabinerParts = []


const leisureSway = { value: 0 }
const subzeroSway = { value: 0 }
const tagRotation = { value: 0 }
const sunglassesRotation = { value: 0 }
const tagPivot = { value: new THREE.Vector3() }
const sunglassesPivot = { value: new THREE.Vector3() }
const rotateCharmShader = `
  vec3 rotateCharm(vec3 position, vec3 pivot, float angle) {
    vec2 offset = position.xy - pivot.xy;
    float c = cos(angle);
    float s = sin(angle);
    position.xy = pivot.xy + vec2(c * offset.x - s * offset.y, s * offset.x + c * offset.y);
    return position;
  }
`
let sunglassesLens = null
let sunglassesClicked = false
let sunglassesClickedAt = 0

let trivetClicked = false
let triskeleCharm = null

let lensPulse = 0
let idleTime = 0
let lastIdleUpdate = performance.now()

const charmSways = new Map()
const charmPivots = new Map()
const charmNames = ['leisure', 'keychain', 'subzero', 'archive', 'sunglasses', 'trivet', 'horse']
const charmSwayDuration = 3
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

function swayCharm(name, duration = charmSwayDuration) {
  charmSways.set(name, { started: performance.now(), duration })
}

// A hanging charm is a pendulum: it swings because the bag moved, the first swing carries on the
// way the bag was turning, each swing is a little smaller than the last, and a shorter charm swings
// faster than a longer one. Calmer than true physics (a few centimetres would swing about twice a
// second), so it reads as gentle rather than jittery.
// swings a second, by how long each charm hangs (the model's pivots only cover part of some charms,
// so these are set by eye): the long keychain slowest, the small ring charm fastest
const CHARM_SWING_HZ = { keychain: 1.0, sunglasses: 1.1, horse: 1.3, subzero: 1.25, trivet: 1.35, leisure: 1.45 }
const CHARM_SWING_DAMPING = 0.8 // about a sixth of the first swing is left after 2.4 seconds
const charmSwingHz = (name) => CHARM_SWING_HZ[name] ?? 1.25

function swingCharm(name, delay, duration, direction, strength) {
  charmSways.set(name, {
    started: performance.now() + delay, duration, gentle: true,
    hz: charmSwingHz(name), direction, strength
  })
}

function addCharmPivot(name, object) {
  const parent = object.parent
  const bounds = new THREE.Box3().setFromObject(object)
  const pivotPoint = new THREE.Vector3(
    (bounds.min.x + bounds.max.x) / 2,
    bounds.max.y,
    (bounds.min.z + bounds.max.z) / 2
  )
  parent.worldToLocal(pivotPoint)
  const pivot = new THREE.Group()
  pivot.position.copy(pivotPoint)
  parent.add(pivot)
  pivot.attach(object)
  charmPivots.set(name, pivot)
}

function separateArchiveLoop(mesh) {
  const geometry = mesh.geometry
  const positions = geometry.attributes.position
  const index = geometry.index
  if (!index) {
    console.error('Cannot separate the archive loop: model geometry is not indexed')
    return
  }

  // The optimized model merges the shackle with other parts and splits vertices at seams.
  const parents = Int32Array.from({ length: positions.count }, (_, i) => i)
  const vertices = new Map()
  function find(i) {
    while (parents[i] !== i) {
      parents[i] = parents[parents[i]]
      i = parents[i]
    }
    return i
  }
  function join(a, b) {
    parents[find(b)] = find(a)
  }

  for (let i = 0; i < positions.count; i++) {
    const key = [positions.getX(i), positions.getY(i), positions.getZ(i)]
      .map(value => value.toFixed(5)).join(',')
    if (vertices.has(key)) join(i, vertices.get(key))
    else vertices.set(key, i)
  }
  for (let i = 0; i < index.count; i += 3) {
    join(index.getX(i), index.getX(i + 1))
    join(index.getX(i), index.getX(i + 2))
  }

  const candidates = new Set()
  const point = new THREE.Vector3()
  for (let i = 0; i < positions.count; i++) {
    point.fromBufferAttribute(positions, i).applyMatrix4(mesh.matrix)
    if (point.x > 0.09 && point.x < 0.115 &&
        point.y > 0.179 && point.y < 0.187 &&
        point.z > 0.034 && point.z < 0.06) {
      candidates.add(find(i))
    }
  }
  if (candidates.size !== 1) {
    console.error('Cannot identify the archive loop in the model')
    return
  }

  const loopRoot = candidates.values().next().value
  const loopIndices = []
  const remainingIndices = []
  for (let i = 0; i < index.count; i += 3) {
    const target = find(index.getX(i)) === loopRoot ? loopIndices : remainingIndices
    target.push(index.getX(i), index.getX(i + 1), index.getX(i + 2))
  }

  const loopGeometry = geometry.clone()
  loopGeometry.setIndex(loopIndices)
  mesh.geometry = geometry.clone()
  mesh.geometry.setIndex(remainingIndices)
  const loop = new THREE.Mesh(loopGeometry, mesh.material)
  loop.name = mesh.name
  loop.position.copy(mesh.position)
  loop.quaternion.copy(mesh.quaternion)
  loop.scale.copy(mesh.scale)
  mesh.parent.add(loop)

  archiveLoop = new THREE.Group()
  archiveLoop.position.copy(LOCK_REST)
  mesh.parent.add(archiveLoop)
  archiveLoop.attach(loop)
}

const designAnchors = {
  leisure: null,
  ar: null,
  archive: null
}

const designWireMaterial = new THREE.MeshBasicMaterial({
  color: 0x7ce0ff,
  wireframe: true,
  transparent: true,
  opacity: 0,
  depthTest: false,
  depthWrite: false,
  toneMapped: false
})

const designMeshRecords = []
const galleryBackground = new THREE.Color(0xf3f0ea)
const blueprintBackground = new THREE.Color(0x061b35)
const designTransitionDuration = 2800
let designMode = false
let designProgress = 0
let designTransitionFrom = 0
let designTransitionTo = 0
let designTransitionStarted = performance.now()
let appliedDesignProgress = 0
let previousAutoRotate = controls.autoRotate
let blueprintMeshesPrepared = false

const designToggle = document.createElement('button')
designToggle.type = 'button'
designToggle.className = 'design-toggle'
designToggle.setAttribute('aria-controls', 'design-panel')
designToggle.setAttribute('aria-expanded', 'false')
designToggle.innerHTML = `
  <span class="design-toggle__icon" aria-hidden="true">◎</span>
  <span>How I built this</span>
`
document.body.appendChild(designToggle)

// ABOUT ME: unzips the bag and goes inside, to the About page (/about).
// the About link under the name is the way in
const aboutToggle = nameTag.querySelector('.name-about')
// focus only comes back to the button for keyboard users (a mouse click has detail > 0)
// from the Work view the camera first pulls back out to the whole bag, then About begins
aboutToggle.addEventListener('click', (event) => {
  projectPanel.close()
  const opener = event.detail === 0 ? aboutToggle : null
  if (workView) {
    if (workView.phase === 'leaving') return
    afterWorkExit = () => bagStory.open({ opener })
    leaveWorkView()
    return
  }
  bagStory.open({ opener })
})

// CONTACT: the business card straight away, over the bag, with no trip inside
const contactToggle = nameTag.querySelector('.name-contact')
contactToggle.addEventListener('click', (event) => {
  projectPanel.close()
  bagStory.showDetail('contact', event.detail === 0 ? contactToggle : null)
})

// WORK: (nothing opens this view at present: its link was taken off the page; enterWorkView() does)
// the charms are the menu. Work moves in on them, they swing as the bag settles, then each
// one is labelled with its project and the view waits for the visitor to pick one (a charm or its
// label) or step back out (Back, Escape, Work again, or a click away from the charms).
const WORK_CHARMS = [
  { id: 'keychain', title: 'Comh', kind: 'Exhibition', href: '/Comh.html' },
  { id: 'horse', title: 'Artwork', kind: 'Paintings &amp; sculpture', href: '/Art.html' },
  { id: 'sunglasses', title: 'USK', kind: 'AR glasses', href: '/ARGlasses.html' },
  { id: 'subzero', title: 'SubZero', kind: 'Engineering', href: '/SubZero.html' },
  { id: 'leisure', title: 'Choice Stores', kind: 'Retail branding', href: '/Commercial.html' },
  { id: 'cord', title: 'EMRLD', kind: 'Product', href: '/EMRLD.html' },
  { id: 'trivet', title: 'Trivet', kind: 'Product', href: '/Trivet.html' },
  { id: 'archive', title: 'Archive', kind: 'Experiments', href: '/Archive.html' },
]
// which way each desktop tag sits from its charm (screen x, y; y down), chosen so neighbours don't
// collide: the clip and keychain up and apart, the sunglasses out across the bag, and so on
const WORK_CALLOUT_DIRECTION = {
  subzero: [-1, -0.3],
  keychain: [0.6, -1],
  sunglasses: [1, 0.15],
  horse: [-1, 0.35],
  archive: [-0.45, -1],
  leisure: [-1, 0.1],
  trivet: [1, 0.25],
  cord: [1, -0.35],
}
const WORK_CALLOUT_GAP = 30
// the bigger charms need their tag set further out, clear of the charm itself
// Archive's tag sits higher, leaving room for its description to slot in under it, above the lock
const WORK_CALLOUT_CLEAR = { trivet: 0.07, sunglasses: 0.02, horse: 0.01, leisure: 0.09, subzero: 0.04, archive: 0.03 }
const WORK_LABELS_AFTER = COMH_ZOOM_TIME + 250
const WORK_OUT_TIME = 1100
let workView = null // { phase: 'in' | 'open' | 'leaving' | 'out', at }
let afterWorkExit = null // what to do once the camera is back out, e.g. go on to About
let workTimers = []

const workLayer = document.createElement('div')
workLayer.className = 'work-labels'
workLayer.innerHTML = `
  <svg class="work-labels__lines" aria-hidden="true"></svg>
  <nav class="work-labels__list" aria-label="Projects">
    ${WORK_CHARMS.map(({ id, title, kind, href }) => `
      <a class="work-label" data-charm="${id}" href="${href}">
        <span class="work-label__title">${title}</span>
        <span class="work-label__kind">${kind}</span>
      </a>`).join('')}
  </nav>
  <button class="work-labels__back" type="button" aria-label="Close and go back to the bag"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
`
workLayer.hidden = true
document.body.append(workLayer)
const workLines = workLayer.querySelector('.work-labels__lines')
WORK_CHARMS.forEach((charm) => {
  charm.label = workLayer.querySelector(`[data-charm="${charm.id}"]`)
  charm.line = document.createElementNS('http://www.w3.org/2000/svg', 'line')
  charm.halo = document.createElementNS('http://www.w3.org/2000/svg', 'line')
  charm.halo.classList.add('is-halo')
  charm.dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle')
  charm.dot.setAttribute('r', '3')
  workLines.append(charm.halo, charm.line, charm.dot)
  charm.label.addEventListener('click', (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    chooseWorkCharm(charm.id)
  })
  charm.label.addEventListener('pointerenter', () => {
    highlightWorkCharm(charm.id)
    if (charmPivots.has(charm.id) && charm.id !== 'archive') swayCharm(charm.id)
  })
  charm.label.addEventListener('pointerleave', () => highlightWorkCharm(null))
})
workLayer.querySelector('.work-labels__back').addEventListener('click', () => leaveWorkView())

// where each label points, in the bag's own coordinates (some charms share a mesh with the bag, so
// those use the same regions the click test uses)
function workAnchors() {
  const centre = (object) => {
    if (!object) return null
    const box = new THREE.Box3().setFromObject(object)
    return box.isEmpty() ? null : bagModel.worldToLocal(box.getCenter(new THREE.Vector3()))
  }
  const leisure = centre(leisureCharm)
  return {
    keychain: centre(charmPivots.get('keychain')),
    horse: centre(horseCharm),
    sunglasses: new THREE.Vector3(-0.08, 0.096, 0.058),
    subzero: new THREE.Vector3(-0.102, 0.169, 0.051),
    leisure: leisure && new THREE.Vector3(0.11, 0.141, leisure.z),
    trivet: centre(charmPivots.get('trivet')),
    cord: new THREE.Vector3(0.122, 0.18, 0.052),
    cordEnd: new THREE.Vector3(0.143, 0.133, 0.056), // clear of the padlock and the sun, for the introduction
    archive: centre(charmPivots.get('archive')),
  }
}

const workBagCorners = []
function measureWorkBag() {
  const box = new THREE.Box3().setFromObject(bagModel)
  workBagCorners.length = 0
  for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
    workBagCorners.push(bagModel.worldToLocal(new THREE.Vector3(x, y, z)))
  }
}

function enterWorkView() {
  clearCharmHover()
  charmPrompt.classList.add('is-away')
  designToggle.hidden = true
  bagModel.updateMatrixWorld(true)
  const anchors = workAnchors()
  WORK_CHARMS.forEach((charm) => { charm.local = anchors[charm.id] })
  measureWorkBag()
  startComhZoom({ allCharms: true })
  workView = { phase: 'in', at: performance.now() }
  // the charms swing as the bag slows to a stop, harder the further it turned, then settle
  const turned = comhZoom.bagTo - comhZoom.bagFrom
  const swingFrom = COMH_ZOOM_TIME * 0.42
  const strength = 0.6 + 0.4 * Math.min(1, Math.abs(turned) / 0.6)
  charmNames.forEach((name) => {
    if (name !== 'archive') swingCharm(name, swingFrom, 6, Math.sign(turned) || 1, strength)
  })
  workLayer.hidden = false
  workTimers = [
    setTimeout(() => {
      if (workView?.phase !== 'in') return
      workView.phase = 'open'
      workLayer.classList.add('is-on')
    }, WORK_LABELS_AFTER)
  ]
}

function leaveWorkView() {
  if (!workView || workView.phase === 'out' || workView.phase === 'leaving') return
  workTimers.forEach(clearTimeout)
  workView = { phase: 'out', at: performance.now() }
  workLayer.classList.remove('is-on')
  highlightWorkCharm(null)
}

function finishWorkExit() {
  workView = null
  comhClicked = false
  workLayer.hidden = true
  if (!projectPanel.isOpen) {
    charmPrompt.classList.remove('is-away')
    designToggle.hidden = false
  }
  const next = afterWorkExit
  afterWorkExit = null
  next?.()
}

function chooseWorkCharm(id) {
  const charm = WORK_CHARMS.find((c) => c.id === id)
  if (!charm || workView?.phase !== 'open') return
  if (charmPivots.has(id) && id !== 'archive') swayCharm(id)
  leaveWorkView()
  goToProject(charm.href, 0)
}

function highlightWorkCharm(id) {
  workLockTarget = id === 'archive' ? 1 : 0
  WORK_CHARMS.forEach((charm) => {
    const on = charm.id === id
    charm.label.classList.toggle('is-active', on)
    charm.line.classList.toggle('is-active', on)
    charm.dot.classList.toggle('is-active', on)
  })
}

function workCharmFromHit(hit) {
  return hit && getCharmDestination(hit) ? getCharmName(hit) : null
}

// labels sit in a column either side of the charms, each with a fine line back to its charm
const workPoint = new THREE.Vector3()
function placeWorkLabels() {
  if (!workView || workLayer.hidden) return
  const width = window.innerWidth
  const height = window.innerHeight
  workLines.setAttribute('viewBox', `0 0 ${width} ${height}`)
  camera.updateMatrixWorld()
  const toScreen = (local) => {
    workPoint.copy(local)
    bagModel.localToWorld(workPoint)
    workPoint.project(camera)
    return [(workPoint.x + 1) / 2 * width, (1 - workPoint.y) / 2 * height]
  }
  const points = WORK_CHARMS.filter((charm) => charm.local).map((charm) => {
    const [x, y] = toScreen(charm.local)
    return { charm, x, y }
  })
  if (!points.length) return
  const bagScreen = workBagCorners.map((corner) => toScreen(corner))
  const bagLeft = Math.min(...bagScreen.map(([x]) => x))
  const bagRight = Math.max(...bagScreen.map(([x]) => x))
  const bagBottom = Math.max(...bagScreen.map(([, y]) => y))
  const middle = (bagLeft + bagRight) / 2
  const sides = [points.filter((p) => p.x < middle), points.filter((p) => p.x >= middle)]

  // a phone has no room beside the bag, so the tags gather in rows under it, the left charms' on
  // the left and the right charms' on the right. Each tag sits just inside its own line, the
  // innermost charm's on the top row, so every line passes beside the tags above it, never through
  if (width < 600) {
    const rowGap = 40
    const rows = Math.max(...sides.map((side) => side.length))
    const firstRow = Math.min(bagBottom + 34, height - 110 - rowGap * (rows - 1))
    sides.forEach((side, index) => {
      const left = index === 0
      side.sort((a, b) => (left ? b.x - a.x : a.x - b.x))
      side.forEach(({ charm, x, y }, row) => {
        const rowY = firstRow + row * rowGap
        const endX = left ? x + 10 : x - 10
        charm.label.classList.remove('is-callout', 'is-up')
        charm.label.classList.add('is-below')
        charm.label.classList.toggle('is-left', !left)
        charm.label.style.left = `${endX}px`
        charm.label.style.top = `${rowY}px`
        for (const line of [charm.halo, charm.line]) {
          line.setAttribute('x1', x)
          line.setAttribute('y1', y)
          line.setAttribute('x2', endX)
          line.setAttribute('y2', rowY)
        }
        charm.dot.setAttribute('cx', x)
        charm.dot.setAttribute('cy', y)
      })
    })
    return
  }

  // Desktop: each label is a small tag right beside its own charm, on a short line, set off in
  // the direction that keeps it clear of the charms around it.
  const placed = []
  points.forEach(({ charm, x, y }) => {
    const [dx, dy] = WORK_CALLOUT_DIRECTION[charm.id] ?? [x < middle ? -1 : 1, 0]
    const length = Math.hypot(dx, dy)
    const ux = dx / length
    const uy = dy / length
    charm.size ??= [charm.label.offsetWidth, charm.label.offsetHeight]
    const [labelWidth, labelHeight] = charm.size
    // from the charm to the edge of its tag, then on to the tag's middle
    const extent = Math.min(
      ux ? labelWidth / 2 / Math.abs(ux) : Infinity,
      uy ? labelHeight / 2 / Math.abs(uy) : Infinity
    )
    let reach = WORK_CALLOUT_GAP + (WORK_CALLOUT_CLEAR[charm.id] ?? 0) * Math.min(width, height * 1.6)
    let box
    for (let tries = 0; tries < 12; tries++) {
      const cx = THREE.MathUtils.clamp(x + ux * (reach + extent), labelWidth / 2 + 12, width - labelWidth / 2 - 12)
      const cy = THREE.MathUtils.clamp(y + uy * (reach + extent), labelHeight / 2 + 12, height - labelHeight / 2 - 12)
      box = { cx, cy, w: labelWidth, h: labelHeight }
      const clash = placed.some((other) =>
        Math.abs(other.cx - cx) < (other.w + labelWidth) / 2 + 6 && Math.abs(other.cy - cy) < (other.h + labelHeight) / 2 + 6)
      if (!clash) break
      reach += 14
    }
    placed.push(box)
    charm.label.classList.remove('is-below', 'is-left')
    charm.label.classList.add('is-callout')
    // a tag sitting above its charm shows its description above too, so it never covers the charm
    charm.label.classList.toggle('is-up', uy < -0.6 && charm.id !== 'archive')
    charm.label.style.left = `${box.cx}px`
    charm.label.style.top = `${box.cy}px`
    // the line stops where it meets the tag
    const endX = box.cx - ux * extent
    const endY = box.cy - uy * extent
    for (const line of [charm.halo, charm.line]) {
      line.setAttribute('x1', x)
      line.setAttribute('y1', y)
      line.setAttribute('x2', endX)
      line.setAttribute('y2', endY)
    }
    charm.dot.setAttribute('cx', x)
    charm.dot.setAttribute('cy', y)
  })
}

window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && workView?.phase === 'open') leaveWorkView()
})

// A project picked inside the bag opens once the camera is back outside it.
window.addEventListener('bagfolio:project', ({ detail: href }) => {
  const id = new URL(href, window.location.origin).searchParams.get('project')
  if (!PROJECTS[id]) return
  const wait = window.setInterval(() => {
    if (document.body.classList.contains('bag-story-active')) return
    window.clearInterval(wait)
    projectPanel.open(id)
  }, 60)
})

// PROJECTS open over the bag (see projectPanel.js). Comh is a walk-through of its own, so its panel
// is a doorway: Enter exhibition fills the same window with the walk-through.
let tour = null
const projectPanel = createProjectPanel({
  onPick: () => tour?.stop(),
  onTouch: () => tour?.pause(),
  onOpen: () => {
    document.body.classList.add('project-open')
    designToggle.hidden = true
    charmPrompt.classList.add('is-away')
  },
  onClose: () => {
    document.body.classList.remove('project-open')
    tour?.stop()
    if (workView) return
    designToggle.hidden = false
    charmPrompt.classList.remove('is-away')
  },
})

// THE END OF AUTOPLAY: with the window closed, "How I built this" opens and its notes drift down to the
// end, then its three cards are turned over one at a time to show their pictures, each turning back for the next. It closes, the bag is back, and the business card comes up. Any click, key or scroll from the visitor
// stops it where it is and leaves them in charge.
// in ms; cardUp is how long the business card stays up
const ENDING = { cardUp: 6500, open: 700, read: 3600, drift: 5200, turn: 2100, rest: 2300, card: 2000 }
let endingTimers = []
let endingRaf = 0
const ENDING_STOPS = ['pointerdown', 'keydown', 'wheel', 'touchstart']
function cancelEnding() {
  endingTimers.forEach(clearTimeout)
  endingTimers = []
  cancelAnimationFrame(endingRaf)
  ENDING_STOPS.forEach((type) => window.removeEventListener(type, cancelEnding, true))
}
function driftNotes() {
  const started = performance.now()
  const step = (now) => {
    const t = THREE.MathUtils.clamp((now - started) / ENDING.drift, 0, 1)
    designPanel.scrollTop = (designPanel.scrollHeight - designPanel.clientHeight) * t * t * (3 - 2 * t)
    if (t < 1) endingRaf = requestAnimationFrame(step)
  }
  endingRaf = requestAnimationFrame(step)
}
// The card is up long enough to read, then turns away and leaves the bag. It waits while the pointer is
// moving over it, and stays for good once the visitor clicks, types or scrolls.
function leaveCardUp() {
  const note = document.querySelector('.bag-note')
  let timer = 0
  const wait = () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      stay()
      bagStory.hideDetail()
    }, ENDING.cardUp)
  }
  const stay = () => {
    clearTimeout(timer)
    note.removeEventListener('pointermove', wait)
    ENDING_STOPS.forEach((type) => window.removeEventListener(type, stay, true))
  }
  wait()
  note.addEventListener('pointermove', wait)
  ENDING_STOPS.forEach((type) => window.addEventListener(type, stay, { capture: true, passive: true }))
}
function playEnding() {
  cancelEnding()
  let at = 0
  const then = (wait, go) => endingTimers.push(setTimeout(go, at += wait))
  then(ENDING.open, () => {
    designPanel.scrollTop = 0
    setDesignMode(true)
  })
  then(ENDING.read, driftNotes)
  // on a screen tall enough to show all the notes there is no scroll to wait for
  const scrolls = designPanel.scrollHeight - designPanel.clientHeight > 8
  designAnnotationRecords.forEach((record, i) => {
    then(i ? ENDING.turn : scrolls ? ENDING.drift + 500 : 800, () => designAnnotationRecords.forEach((other) => setCharmCardFlipped(other, other === record)))
  })
  then(ENDING.rest, () => setDesignMode(false))
  // the bag fades back in, stands on its own for a moment, then the card comes up
  const showCard = () => {
    if (document.body.classList.contains('design-mode')) {
      endingTimers.push(setTimeout(showCard, 50))
      return
    }
    endingTimers.push(setTimeout(() => {
      cancelEnding()
      bagStory.showDetail('contact', null)
      leaveCardUp()
    }, ENDING.card))
  }
  then(100, showCard)
  ENDING_STOPS.forEach((type) => window.addEventListener(type, cancelEnding, { capture: true, passive: true }))
}

// AUTOPLAY (see tour.js), from the name's links
tour = createTour({
  finish: playEnding,
  panel: projectPanel,
  buttons: [nameTag.querySelector('.name-tour')],
  begin: (go) => {
    if (designMode || designProgress > 0.001 || bagStory.active || workView?.phase === 'leaving') return
    if (!workView) return go()
    // from Work the camera pulls back out first
    if (workView.phase !== 'out') {
      afterWorkExit = go
      leaveWorkView()
    }
  },
})

// THE FIRST VISIT (see intro.js), for someone who has come in by the front door
const introPoint = new THREE.Vector3()
let introAnchors = null
const intro = promptStarted || projectPanel.isOpen ? null : createIntro({
  prompt: charmPrompt,
  tourButton: nameTag.querySelector('.name-tour'),
  startTour: () => nameTag.querySelector('.name-tour').click(),
  openProject: (id) => projectPanel.open(id),
  sway: (charm) => swayCharm(charm),
  atRest: () => bagModel && promptStarted && !projectPanel.isOpen && panelShift === 0 && !designMode && designProgress <= 0.001 &&
    !bagStory.active && !workView && tour.state === 'off' && !endingTimers.length && document.querySelector('.bag-note-layer')?.hidden !== false &&
    !(leisureClicked || archiveClicked || emrldClicked || comhClicked || subzeroClicked || sunglassesClicked || trivetClicked),
  // where a charm is on the screen, as the bag turns
  pointOf: (charm) => {
    introAnchors ??= workAnchors()
    if (!introAnchors[charm]) return null
    bagModel.updateMatrixWorld(true)
    camera.updateMatrixWorld()
    bagModel.localToWorld(introPoint.copy(introAnchors[charm])).project(camera)
    return { x: (introPoint.x + 1) / 2 * window.innerWidth, y: (1 - introPoint.y) / 2 * window.innerHeight }
  },
})

// each charm plays its own little move first, then its project opens; once the panel is up the
// charms are a menu beside it, so a second charm swaps the project at once
const PROJECT_OPEN_DELAY = 700
function goToProject(href, delay = PROJECT_OPEN_DELAY) {
  const id = projectFromHref(href)
  if (!id) {
    window.location.href = href
    return
  }
  const go = () => {
    resetCharmClicks()
    projectPanel.open(id)
  }
  if (projectPanel.isOpen || reducedMotion.matches || delay === 0) go()
  else setTimeout(go, Math.min(delay, PROJECT_OPEN_DELAY))
}

// back to the bag at rest, ready for the next charm
function resetCharmClicks() {
  leisureClicked = false
  emrldClicked = false
  subzeroClicked = false
  sunglassesClicked = false
  trivetClicked = false
  archiveClicked = false
  archiveNavigationScheduled = false
  arHud.style.opacity = '0'
  carabinerParts.forEach((part) => {
    if (part.material) part.material.emissiveIntensity = 0
  })
}

// THE BAG AS MENU: while a project is open the bag settles face-on beside it (or, on a phone held
// upright, in the strip above it) so every charm stays in reach
const stackedPanel = window.matchMedia('(max-width: 899px) and (orientation: portrait)')
let panelShift = 0
// and it turns into a pencil drawing, so the project is the only thing in colour
const bagSketch = createBagSketch({ renderer, scene, camera, paper: galleryBackground })
if (projectPanel.isOpen) bagSketch.finish()
function updatePanelShift() {
  const target = projectPanel.isOpen ? 1 : 0
  panelShift += (target - panelShift) * (reducedMotion.matches ? 1 : 0.09)
  if (Math.abs(target - panelShift) < 0.001) panelShift = target
  const width = window.innerWidth
  const height = window.innerHeight
  if (panelShift > 0) {
    const across = stackedPanel.matches ? 0 : Math.min(780, width * 0.58) / 2
    // the body of the bag, where the charms hang, rises to the middle of the strip
    const up = stackedPanel.matches ? height * 0.53 : 0
    camera.setViewOffset(width, height, across * panelShift, up * panelShift, width, height)
  } else if (camera.view?.enabled) {
    camera.clearViewOffset()
  }
}

// THE THREAD: a fine line runs from the open project's charm to the edge of its window, the same line
// that ties each charm to its label in Work. It follows the bag as it turns, and glides across to the
// next charm when another project is picked.
const charmThread = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
charmThread.setAttribute('class', 'charm-thread')
charmThread.setAttribute('aria-hidden', 'true')
charmThread.innerHTML = '<path class="is-halo"></path><path></path><circle r="3"></circle><circle r="3"></circle>'
document.body.append(charmThread)
const [threadHalo, threadLine, threadStart, threadEnd] = charmThread.children
const threadAt = new THREE.Vector3()
const threadPoint = new THREE.Vector3()
let threadAnchors = null
let threadShown = false
function updateCharmThread() {
  const id = projectPanel.current
  const charm = id && Object.keys(CHARM_PROJECT).find((name) => CHARM_PROJECT[name] === id)
  if (!bagModel || !charm || panelShift < 0.6 || workView || bagStory.active) {
    if (threadShown) charmThread.classList.remove('is-on')
    threadShown = false
    return
  }
  threadAnchors ??= workAnchors()
  const local = threadAnchors[charm]
  if (!local) return
  if (!threadShown || reducedMotion.matches) threadAt.copy(local)
  else threadAt.lerp(local, 0.12)
  if (!threadShown) charmThread.classList.add('is-on')
  threadShown = true
  bagModel.updateMatrixWorld(true)
  camera.updateMatrixWorld()
  bagModel.localToWorld(threadPoint.copy(threadAt)).project(camera)
  const x = (threadPoint.x + 1) / 2 * window.innerWidth
  const y = (1 - threadPoint.y) / 2 * window.innerHeight
  const sheet = projectPanel.sheet.getBoundingClientRect()
  let endX = sheet.left
  // it hangs down past the bottom of the bag, clear of the other charms, then across to the window
  bagModel.localToWorld(threadPoint.set(threadAt.x, 0, threadAt.z)).project(camera)
  const under = (1 - threadPoint.y) / 2 * window.innerHeight + 70
  let endY = THREE.MathUtils.clamp(under - 20, sheet.top + 40, sheet.bottom - 40)
  if (stackedPanel.matches) {
    endX = THREE.MathUtils.clamp(x, sheet.left + 40, sheet.right - 40)
    endY = sheet.top - 4
  }
  const path = stackedPanel.matches
    ? `M${x} ${y}L${endX} ${endY}`
    : `M${x} ${y}C${x} ${under + 20} ${x + (endX - x) * 0.35} ${under + 30} ${endX} ${endY}`
  threadHalo.setAttribute('d', path)
  threadLine.setAttribute('d', path)
  threadStart.setAttribute('cx', x)
  threadStart.setAttribute('cy', y)
  threadEnd.setAttribute('cx', endX)
  threadEnd.setAttribute('cy', endY)
}

// a line under the bag names the charm being pointed at, and otherwise says what the charms do
const bagMenu = document.createElement('div')
bagMenu.className = 'bag-menu'
bagMenu.setAttribute('aria-hidden', 'true')
document.body.append(bagMenu)
const CHARM_PROJECT = {
  keychain: 'comh', sunglasses: 'usk', subzero: 'subzero', leisure: 'commercial', trivet: 'trivet', archive: 'archive',
  cord: 'emrld', horse: 'art',
}
function nameBagMenu(hit) {
  const id = hit ? CHARM_PROJECT[getCharmName(hit)] : null
  const text = id ? PROJECTS[id].title : ''
  if (bagMenu.textContent !== text) bagMenu.textContent = text
  bagMenu.classList.toggle('is-named', !!id)
}

window.addEventListener('pageshow', (event) => {
  if (!event.persisted) return
  designToggle.hidden = false
  // back from Comh: the bag was left mid-zoom and faded out, so start it afresh
  if (comhClicked) window.location.reload()
})

const designLayer = document.createElement('div')
designLayer.className = 'design-layer'
designLayer.innerHTML = `
  <svg class="design-connectors" aria-hidden="true">
    <line data-connector="leisure"></line>
    <line data-connector="ar"></line>
    <line data-connector="archive"></line>
    <circle data-node="leisure" r="3"></circle>
    <circle data-node="ar" r="3"></circle>
    <circle data-node="archive" r="3"></circle>
  </svg>
  <div class="design-phase" aria-live="polite">System reveal</div>
  <div class="design-annotation" data-anchor="leisure">
    <div class="design-annotation__inner">
      <div class="design-annotation__front">
    <div class="design-annotation__title">
      <span class="design-annotation__icon design-annotation__icon--leisure" aria-hidden="true"></span>
      <span>Leisure Charm</span>
    </div>
    <p class="design-annotation__subtitle">Choice Stores</p>
      </div>
      <div class="design-annotation__back" aria-hidden="true">
        <img class="design-annotation__image" src="/leisure-card-back.png" alt="Blender view of the Leisure charm on the bag">
      </div>
    </div>
    <button class="design-annotation__trigger" type="button" aria-label="Flip Leisure Charm card" aria-pressed="false" disabled></button>
  </div>
  <div class="design-annotation" data-anchor="ar">
    <div class="design-annotation__inner">
      <div class="design-annotation__front">
    <div class="design-annotation__title">
      <svg class="design-annotation__icon" viewBox="0 0 40 40" aria-hidden="true">
        <g transform="rotate(-12 20 20)" fill="currentColor">
          <path d="M15 2c-3.5.6-5.3 3.1-5.3 6.8 0 5 1.6 8.7 5.2 9.4 3.4.7 8.7-.1 10-2.5 1-2 .5-7.3-.9-10.1C22.5 2.9 18.5 1.4 15 2z"/>
          <path d="M15.1 21.8c-3.4.7-5 4.4-4.8 8.5.2 3.9 2.4 6.6 5.9 7.3 3.7.7 7.5-1 8.8-4.2 1.1-2.8 1-7.4-.3-9.4-1.4-2.2-6.3-2.9-9.6-2.2z"/>
          <path d="M21 16h3.5v8H21c.6-2.8.6-5.2 0-8zM15 3 10.2.3l-1 1.5L13 5zm5.2-.5L17.6 0h-2.4l3.2 3.7z"/>
        </g>
      </svg>
      <span>AR Glasses</span>
    </div>
    <p class="design-annotation__subtitle">USK</p>
      </div>
      <div class="design-annotation__back design-annotation__back--pair" aria-hidden="true">
        <img class="design-annotation__image" src="/ar-card-solidworks.png" alt="SolidWorks view of the AR glasses frame">
        <img class="design-annotation__image" src="/ar-card-blender.png" alt="Blender side view of the AR glasses">
      </div>
    </div>
    <button class="design-annotation__trigger" type="button" aria-label="Flip AR Glasses card" aria-pressed="false" disabled></button>
  </div>
  <div class="design-annotation" data-anchor="archive">
    <div class="design-annotation__inner">
      <div class="design-annotation__front">
    <div class="design-annotation__title">
      <svg class="design-annotation__icon" viewBox="0 0 40 40" aria-hidden="true">
        <g transform="rotate(-18 20 20)" fill="currentColor">
          <path d="M11 16V11a9 9 0 0 1 18 0v5h-3v-5a6 6 0 0 0-12 0v5z"/>
          <path d="M9 15h22v18H9z"/>
        </g>
      </svg>
      <span>Archive Lock</span>
    </div>
    <p class="design-annotation__subtitle">Experiments &amp; motion/graphics</p>
      </div>
      <div class="design-annotation__back" aria-hidden="true">
        <img class="design-annotation__image" src="/archive-card-back.png" alt="SolidWorks view of the Archive lock">
      </div>
    </div>
    <button class="design-annotation__trigger" type="button" aria-label="Flip Archive Lock card" aria-pressed="false" disabled></button>
  </div>
  <div class="design-system-map" aria-label="Portfolio interaction system">
    <div class="design-system-map__eyebrow">Interaction system</div>
    <div class="design-system-map__steps">
      <span class="design-system-map__step">User</span>
      <span class="design-system-map__arrow" aria-hidden="true">↓</span>
      <span class="design-system-map__step">Charm</span>
      <span class="design-system-map__arrow" aria-hidden="true">↓</span>
      <span class="design-system-map__step">Selection</span>
      <span class="design-system-map__arrow" aria-hidden="true">↓</span>
      <span class="design-system-map__step">Journey</span>
      <span class="design-system-map__arrow" aria-hidden="true">↓</span>
      <span class="design-system-map__step">Project</span>
    </div>
  </div>
  <aside class="design-panel" id="design-panel" aria-labelledby="design-panel-title" aria-hidden="true" inert>
    <div class="design-panel__eyebrow">Portfolio · interaction system</div>
    <h1 id="design-panel-title">How I built this</h1>
    <p class="design-panel__question">Can a portfolio be explored rather than browsed?</p>
    <p class="design-panel__intro">Traditional portfolios separate work into disciplines.<br>Bagfolio uses a collectable object as an alternative information architecture.</p>
    <section class="design-panel__section">
      <h2>Design principles</h2>
      <ol class="design-panel__decisions">
        <li><strong>Curiosity-led.</strong> Projects are charms; the bag invites you to explore rather than scroll a list.</li>
        <li><strong>Surprise &amp; delight.</strong> Every charm has its own micro-interaction, like the AR sunglasses' ski map. About me unzips the bag to reveal things I really carry: rearrange them however you like, and click one for its story, like the cap that holds all the hats I've worn.</li>
        <li><strong>Accessible navigation.</strong> Work zooms in on the charms and labels each one as a real link, so projects can be scanned at a glance or viewed in depth.</li>
      </ol>
    </section>
    <section class="design-panel__section">
      <h2>Technical stack</h2>
      <dl class="design-panel__stack">
        <div><dt>SolidWorks</dt><dd>Object Design</dd></div>
        <div><dt>Blender</dt><dd>Asset Pipeline</dd></div>
        <div><dt>GLTF</dt><dd>Web Delivery</dd></div>
        <div><dt>Three.js</dt><dd>Interaction &amp; raycasting</dd></div>
      </dl>
    </section>
  </aside>
`
document.body.appendChild(designLayer)

const designPanel = designLayer.querySelector('.design-panel')
const designPhaseLabel = designLayer.querySelector('.design-phase')

const designAnnotationRecords = Array.from(
  designLayer.querySelectorAll('.design-annotation')
).map((card) => ({
  card,
  trigger: card.querySelector('.design-annotation__trigger'),
  front: card.querySelector('.design-annotation__front'),
  back: card.querySelector('.design-annotation__back'),
  line: designLayer.querySelector(`[data-connector="${card.dataset.anchor}"]`),
  node: designLayer.querySelector(`[data-node="${card.dataset.anchor}"]`),
  offsetX: card.dataset.anchor === 'ar' ? 100 : -250,
  offsetY: card.dataset.anchor === 'archive' ? 85 : -45
}))

designPanel.inert = true

function setCharmCardFlipped(record, flipped) {
  record.card.classList.toggle('is-flipped', flipped)
  record.trigger.setAttribute('aria-pressed', String(flipped))
  record.front.setAttribute('aria-hidden', String(flipped))
  record.back.setAttribute('aria-hidden', String(!flipped))
}

designAnnotationRecords.forEach((record) => {
  record.trigger.addEventListener('click', () => {
    setCharmCardFlipped(record, !record.card.classList.contains('is-flipped'))
  })
  record.card.addEventListener('pointerleave', (event) => {
    if (event.pointerType === 'mouse') setCharmCardFlipped(record, false)
  })
})

function setDesignMode(enabled) {
  if (enabled === designMode) return

  designMode = enabled
  designTransitionFrom = designProgress
  designTransitionTo = enabled ? 1 : 0
  designTransitionStarted = performance.now()

  designAnnotationRecords.forEach((record) => {
    record.trigger.disabled = !enabled
    if (!enabled) setCharmCardFlipped(record, false)
  })

  if (enabled) {
    bagStory.resetToTop()
    clearCharmHover()
    previousAutoRotate = controls.autoRotate
    controls.autoRotate = false
    designLayer.classList.add('is-active')
    document.body.classList.add('design-mode')
    designPanel.inert = false
    designPanel.setAttribute('aria-hidden', 'false')
    designToggle.setAttribute('aria-expanded', 'true')
    designToggle.innerHTML = `
      <span class="design-toggle__icon" aria-hidden="true">◎</span>
      <span>Close</span>
    `
  } else {
    controls.autoRotate = previousAutoRotate
    designLayer.classList.remove('is-active')
    designPanel.inert = true
    designPanel.setAttribute('aria-hidden', 'true')
    designToggle.setAttribute('aria-expanded', 'false')
    designToggle.innerHTML = `
      <span class="design-toggle__icon" aria-hidden="true">◎</span>
      <span>How I built this</span>
    `
  }
}

function prepareBlueprintMeshes() {
  if (!bagModel || blueprintMeshesPrepared) return

  const meshes = []
  bagModel.traverse((child) => {
    if (child.isMesh && child.material && !child.userData.skipBlueprint) meshes.push(child)
  })

  meshes.forEach((mesh) => {
    const sourceMaterials = Array.isArray(mesh.material)
      ? mesh.material
      : [mesh.material]
    const overlayMesh = mesh.clone(false)

    overlayMesh.name = `Blueprint ${mesh.name}`
    overlayMesh.material = designWireMaterial
    overlayMesh.renderOrder = 10
    overlayMesh.raycast = () => {}
    overlayMesh.userData.isBlueprintOverlay = true
    overlayMesh.visible = false
    mesh.parent.add(overlayMesh)

    designMeshRecords.push({
      mesh,
      overlayMesh,
      materials: sourceMaterials.map((material) => ({
        material,
        opacity: material.opacity,
        transparent: material.transparent,
        depthWrite: material.depthWrite
      }))
    })
  })

  blueprintMeshesPrepared = true
}

function updateDesignReveal(now) {
  if (
    !designMode &&
    designTransitionTo === 0 &&
    designProgress === 0 &&
    !document.body.classList.contains('design-mode')
  ) return

  const elapsed = Math.min(1, (now - designTransitionStarted) / designTransitionDuration)
  const eased = elapsed * elapsed * (3 - 2 * elapsed)
  designProgress = THREE.MathUtils.lerp(
    designTransitionFrom,
    designTransitionTo,
    eased
  )

  if (designProgress !== appliedDesignProgress) {
    scene.background.copy(galleryBackground).lerp(blueprintBackground, designProgress)
    ambient.intensity = THREE.MathUtils.lerp(2, 0.65, designProgress)
    keyLight.intensity = THREE.MathUtils.lerp(4, 0.8, designProgress)
    designWireMaterial.opacity = designProgress * 0.82
    designWireMaterial.visible = designProgress > 0.001

    designMeshRecords.forEach((record) => {
      record.overlayMesh.visible = designProgress > 0.001
      record.materials.forEach((state) => {
        const transparent = designProgress > 0.001 || state.transparent
        const depthWrite = designProgress > 0.001 ? false : state.depthWrite

        if (
          state.material.transparent !== transparent ||
          state.material.depthWrite !== depthWrite
        ) {
          state.material.transparent = transparent
          state.material.depthWrite = depthWrite
          state.material.needsUpdate = true
        }

        state.material.opacity = state.opacity * (1 - designProgress)
      })
    })
    appliedDesignProgress = designProgress
  }

  if (designMode) {
    const phase = designProgress < 0.34
      ? 'System reveal'
      : designProgress < 0.68
        ? 'Architecture overlay'
        : designProgress < 0.94
          ? 'System mapping'
          : 'Design notes'
    designPhaseLabel.textContent = phase
  }

  if (!designMode && designProgress <= 0.001 && elapsed >= 1) {
    designLayer.classList.remove('is-active')
    document.body.classList.remove('design-mode')
  }
}

function updateDesignAnnotations() {
  if (!bagModel || designProgress <= 0.001) return

  const width = window.innerWidth
  const height = window.innerHeight
  const compact = width <= 1150
  const point = new THREE.Vector3()

  designAnnotationRecords.forEach((record, index) => {
    const anchor = designAnchors[record.card.dataset.anchor] || bagModel
    anchor.getWorldPosition(point)
    point.project(camera)

    const visible =
      point.z > -1 &&
      point.z < 1 &&
      Math.abs(point.x) < 1.15 &&
      Math.abs(point.y) < 1.15

    record.card.style.visibility = visible ? 'visible' : 'hidden'
    if (!visible) {
      record.line.setAttribute('opacity', '0')
      record.node.setAttribute('opacity', '0')
      return
    }

    const anchorX = (point.x * 0.5 + 0.5) * width
    const anchorY = (-point.y * 0.5 + 0.5) * height
    const cardWidth = compact
      ? Math.min(230, (width - 32 - 12) / 3)
      : (record.card.offsetWidth || 230)
    if (compact) record.card.style.width = `${cardWidth}px`
    const cardHeight = record.card.offsetHeight || 120
    const cardX = compact
      ? 16 + index * (cardWidth + 6)
      : 16 + index * (cardWidth + 16)
    const maxY = compact
      ? Math.max(175, Math.min(height - cardHeight - 24, height * 0.42 - cardHeight))
      : Math.max(82, height - cardHeight - 230)
    const cardY = compact
      ? Math.max(145, Math.min(175, height * 0.22))
      : THREE.MathUtils.clamp(anchorY + record.offsetY, 82, maxY)
    const lineEndX = compact
      ? cardX + cardWidth / 2
      : cardX + cardWidth / 2
    const lineEndY = compact
      ? anchorY > cardY + cardHeight ? cardY + cardHeight : cardY
      : THREE.MathUtils.clamp(anchorY, cardY + 10, cardY + cardHeight - 10)

    record.card.style.left = `${cardX}px`
    record.card.style.top = `${cardY}px`
    record.line.setAttribute('x1', `${anchorX}`)
    record.line.setAttribute('y1', `${anchorY}`)
    record.line.setAttribute('x2', `${lineEndX}`)
    record.line.setAttribute('y2', `${lineEndY}`)
    record.line.setAttribute('opacity', `${designProgress}`)
    record.node.setAttribute('cx', `${anchorX}`)
    record.node.setAttribute('cy', `${anchorY}`)
    record.node.setAttribute('opacity', `${designProgress}`)
  })
}

designToggle.addEventListener('click', () => {
  setDesignMode(!designMode)
})

window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && designMode) setDesignMode(false)
})


// LOAD MODEL


const loader = new GLTFLoader()
loader.setMeshoptDecoder(MeshoptDecoder)

// THE HORSE: one of the grazing horses from the sculpture "Straight From The Horses Mouth", hung as a
// charm for the art projects. It has its own small file; if that fails the bag just goes without it.
const horseReady = loader.loadAsync('/horse-charm.glb')
  .then(({ scene: model }) => model.getObjectByProperty('isMesh', true))
  .catch((error) => { console.warn('Horse charm not loaded', error); return null })

const HORSE_TOP = new THREE.Vector3(-0.1066, 0.1645, 0.0457) // the middle of the carabiner's wire, on its outer side
const HORSE_WIRE = new THREE.Vector3(0, -0.8, 0.6) // the way that wire runs there: down and towards you
const HORSE_BACK = new THREE.Vector3(-0.0049, -0.0155, 0.0103) // from there to the horse's back, clear of the leather
const HORSE_SIZE = 0.017 // nose to tail, in the bag's own units
function hangHorse(horse) {
  // pale, like the sculpture, so it stands out against the dark leather
  const ivory = new THREE.MeshStandardMaterial({ color: 0xe6dac4, roughness: 0.42, metalness: 0 })
  const steel = new THREE.MeshStandardMaterial({ color: 0xb9bbbd, roughness: 0.3, metalness: 0.9 })
  const group = new THREE.Group()
  group.name = 'Horse_group'
  group.position.copy(HORSE_TOP)
  const add = (geometry, material, name) => {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.name = name
    group.add(mesh)
    return mesh
  }
  // a ring round the carabiner's wire, hanging out to the side, then a short chain down to the horse's back
  const RING = 0.0043
  const hang = new THREE.Vector3(-0.75, -0.6, 0.3).normalize()
  const facing = HORSE_WIRE.clone().addScaledVector(hang, -HORSE_WIRE.dot(hang)).normalize()
  const ring = add(new THREE.TorusGeometry(RING, 0.0005, 10, 36), steel, 'Horse_ring')
  ring.position.copy(hang).multiplyScalar(0.0014)
  ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), facing)
  const LINKS = 4
  const chainTop = hang.clone().multiplyScalar(0.0014 + RING)
  const chain = HORSE_BACK.clone().sub(chainTop)
  const along = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), chain.clone().normalize())
  const turn = new THREE.Quaternion()
  for (let i = 0; i < LINKS; i++) {
    const link = add(new THREE.TorusGeometry(0.0017, 0.00042, 8, 20), steel, 'Horse_link')
    link.scale.y = 1.35
    link.position.copy(chainTop).addScaledVector(chain, (i + 0.5) / LINKS)
    turn.setFromAxisAngle(new THREE.Vector3(0, 1, 0), i % 2 ? 0.2 : Math.PI / 2)
    link.quaternion.copy(along).multiply(turn)
  }
  horseCharm = add(horse.geometry, ivory, 'Horse_charm')
  horseCharm.scale.setScalar(HORSE_SIZE)
  // the back, midway along, is .344 of its length above its middle
  horseCharm.position.copy(HORSE_BACK).add(new THREE.Vector3(-0.16 * HORSE_SIZE, -0.344 * HORSE_SIZE, 0))
  horseCharm.rotation.y = -0.18
  bagModel.add(group)
}


loader.load(

  '/bag.glb',

  async (gltf) => {

    const horse = await horseReady

    bagModel = gltf.scene

    bagModel.scale.set(
      4.5,
      4.5,
      4.5
    )

    bagModel.position.set(
  0,
  -2.6,
  0
)

    bagModel.traverse(
  (child) => {

    console.log(
      'OBJECT:',
      child.name
    )
    if (
  child.name === 'Zipper'
) {

  zipper = child

}

    if (
      child.name === 'Mesh_0005_1' ||
      child.name.includes('Sunglasses') && (child.name.includes('Lens') || child.isMesh)
    ) {

      if (!sunglassesLens || child.name.includes('Lens')) {
        sunglassesLens = child

        console.log(
          'LENS FOUND:',
          child.name,
          child.material
        )

        if (sunglassesLens.material) {
          sunglassesLens.material.transparent = true
        }
      }

    }

    if (child.name === 'Torus009' && child.isMesh) {
      leisureCharm = child
      designAnchors.leisure = child
      child.material = child.material.clone()
      child.material.onBeforeCompile = (shader) => {
        shader.uniforms.leisureSway = leisureSway
        shader.uniforms.leisureTransform = { value: child.matrix.clone() }
        shader.uniforms.leisureTransformInverse = { value: child.matrix.clone().invert() }
        shader.uniforms.tagRotation = tagRotation
        shader.uniforms.tagPivot = tagPivot
        // The Leisure logo and colored tags share a mesh with other bag details.
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', `#include <common>
            uniform float leisureSway;
            uniform mat4 leisureTransform;
            uniform mat4 leisureTransformInverse;
            uniform float tagRotation;
            uniform vec3 tagPivot;
            ${rotateCharmShader}`)
          .replace('#include <begin_vertex>', `#include <begin_vertex>
            vec3 leisurePosition = (leisureTransform * vec4(transformed, 1.0)).xyz;
            if (leisurePosition.x > 0.085 && leisurePosition.x < 0.135 &&
                leisurePosition.y > 0.12 && leisurePosition.y < 0.162) {
              transformed.x += leisureSway;
            } else if (leisurePosition.x > -0.085 && leisurePosition.x < -0.056 &&
                       leisurePosition.y > 0.143 && leisurePosition.y < 0.170 &&
                       leisurePosition.z > 0.041 && leisurePosition.z < 0.056) {
              transformed = (leisureTransformInverse * vec4(
                rotateCharm(leisurePosition, tagPivot, tagRotation), 1.0)).xyz;
            }`)
      }
    }

    if (
  child.name === 'Тело1-1'
) {
  lockShackle = child
  designAnchors.archive = child
  child.material = child.material.clone()
  child.material.onBeforeCompile = (shader) => {
    shader.uniforms.subzeroSway = subzeroSway
    shader.uniforms.charmTransform = { value: child.matrix.clone() }
    shader.uniforms.charmTransformInverse = { value: child.matrix.clone().invert() }
    shader.uniforms.sunglassesRotation = sunglassesRotation
    shader.uniforms.sunglassesPivot = sunglassesPivot
    // The carabiner and sunglasses frame share this mesh with other bag details.
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        uniform float subzeroSway;
        uniform mat4 charmTransform;
        uniform mat4 charmTransformInverse;
        uniform float sunglassesRotation;
        uniform vec3 sunglassesPivot;
        ${rotateCharmShader}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 charmPosition = (charmTransform * vec4(transformed, 1.0)).xyz;
        if (charmPosition.x > -0.1122 && charmPosition.x < -0.0763 &&
            charmPosition.y > 0.1372 && charmPosition.y < 0.1801 &&
            charmPosition.z > 0.0353 && charmPosition.z < 0.0659) {
          transformed.x += subzeroSway * clamp((0.1801 - charmPosition.y) / 0.04, 0.0, 1.0);
        } else if (charmPosition.x > -0.1055 && charmPosition.x < -0.055 &&
                   charmPosition.y > 0.032 && charmPosition.y < 0.161 &&
                   charmPosition.z > 0.04 && charmPosition.z < 0.076) {
          transformed = (charmTransformInverse * vec4(
            rotateCharm(charmPosition, sunglassesPivot, sunglassesRotation), 1.0)).xyz;
        }`)
  }
  separateArchiveLoop(child)
}
    if (child.name === 'Lock_Body' && !designAnchors.archive) {
      designAnchors.archive = child
    }
    if (
      child.name === 'Torus009' ||
      child.name === 'BézierCurve004'
    ) {

      emrldRope = child

    }

    if (
      child.name.includes('Carabiner') ||
      child.name.includes('Latch')
    ) {

      carabinerParts.push(child)

    }

    if (
      child.name === 'Triskele_2'
    ) {

      triskeleCharm = child

    }

  }
)

    const wordmark = bagModel.getObjectByName('Wordmark_Sadhbh')
    if (wordmark) {
      wordmark.removeFromParent()
    } else {
      console.warn('Bag wordmark not found in model')
    }

    scene.add(
      bagModel
    )

    if (horse) hangHorse(horse)
    bagModel.updateMatrixWorld(true)
    ;[
      ['keychain', 'Plastic001'],
      ['archive', 'Lock_Body'],
      ['sunglasses', 'Sunglasses_leg-1001'],
      ['trivet', 'Triskele_2'],
      ['horse', 'Horse_group']
    ].forEach(([name, objectName]) => {
      const object = bagModel.getObjectByName(objectName)
      if (object) addCharmPivot(name, object)
    })
    if (charmPivots.has('keychain')) tagPivot.value.copy(charmPivots.get('keychain').position)
    if (charmPivots.has('sunglasses')) sunglassesPivot.value.copy(charmPivots.get('sunglasses').position)
    if (!designAnchors.leisure) designAnchors.leisure = bagModel
    if (!designAnchors.ar) designAnchors.ar = sunglassesLens || bagModel
    if (!designAnchors.archive) designAnchors.archive = lockShackle || bagModel
    bagModel.traverse((child) => {
      if (child.isMesh && isCharmMesh(child.name)) bagSketch.addCharm(child)
    })
    bagStory.attachModel(bagModel)
    prepareBlueprintMeshes()

  },

  undefined,

  (error) => {

    console.error(
      'GLB ERROR:',
      error
    )

  }

)
// the meshes the charms are made of, which the drawing keeps in colour
function isCharmMesh(name) {
  return name.startsWith('Horse_') || isKeychainMesh(name) || /^(Sunglasses|Lock_Body|Triskele_2|Torus009|BézierCurve004|Тело[13]-1)/.test(name) ||
    name.includes('Carabiner') || name.includes('Latch')
}

// HOVER

function isLeisureHit(hit) {
  if (!bagModel || hit.object !== leisureCharm) return false
  const position = bagModel.worldToLocal(hit.point.clone())
  return position.x > 0.085 && position.x < 0.126 &&
    position.y > 0.12 && position.y < 0.162
}

// The green cord shares a mesh with the Leisure sun and the keychain's ring: the ring is on the
// bag's other side, so what's left on this side is the cord.
function isCordHit(hit) {
  if (!bagModel || hit.object.name !== 'Torus009' || isLeisureHit(hit)) return false
  return bagModel.worldToLocal(hit.point.clone()).x > 0.08
}

function isSubzeroHit(hit) {
  const name = hit.object.name
  if (name.includes('Carabiner') || name.includes('Latch')) return true
  if (!bagModel || name !== 'Тело1-1') return false
  // The optimised model combines the carabiner and lock into one mesh.
  const position = bagModel.worldToLocal(hit.point.clone())
  return position.x > -0.1122 && position.x < -0.0763 &&
    position.y > 0.1372 && position.y < 0.1801 &&
    position.z > 0.0353 && position.z < 0.0659
}

function isSunglassesHit(hit) {
  if (hit.object.name.startsWith('Sunglasses')) return true
  if (!bagModel || hit.object.name !== 'Тело1-1' || isSubzeroHit(hit)) return false
  const position = bagModel.worldToLocal(hit.point.clone())
  return position.x > -0.1055 && position.x < -0.055 &&
    position.y > 0.032 && position.y < 0.161 &&
    position.z > 0.04 && position.z < 0.076
}

function getCharmDestination(hit) {
  if (isLeisureHit(hit)) return 'Commercial'
  const name = hit.object.name
  if (name.startsWith('Horse_')) return 'Artwork'
  if (isCordHit(hit)) return 'Product'
  if (isKeychainMesh(name)) return 'Experiences'
  if (isSubzeroHit(hit)) return 'Commercial'
  if (isSunglassesHit(hit)) return 'Product'
  if (name === 'Lock_Body' || name === 'Тело1-1') return 'Archive'
  if (name === 'Triskele_2' || name === 'Тело3-1') return 'Product'
  return null
}

function getCharmName(hit) {
  if (isLeisureHit(hit)) return 'leisure'
  const name = hit.object.name
  if (name.startsWith('Horse_')) return 'horse'
  if (isCordHit(hit)) return 'cord'
  if (isKeychainMesh(name)) return 'keychain'
  if (isSubzeroHit(hit)) return 'subzero'
  if (isSunglassesHit(hit)) return 'sunglasses'
  if (name === 'Lock_Body' || name === 'Тело1-1') return 'archive'
  if (name === 'Triskele_2' || name === 'Тело3-1') return 'trivet'
  return null
}

let hoverPointer = null
let lastHoverCheck = 0
let hoveredCharm = null
let promptResetTimer = null

function resetCharmPrompt() {
  if (promptResetTimer !== null || !promptLine2.classList.contains('is-hovering')) return
  promptResetTimer = window.setTimeout(() => {
    promptLine2.textContent = ''
    promptLine2.classList.remove('is-hovering')
    promptResetTimer = window.setTimeout(() => {
      promptLine2.textContent = defaultPromptText
      promptResetTimer = null
    }, 3000)
  }, 500)
}

function clearCharmHover() {
  hoverPointer = null
  hoveredCharm = null
  nameBagMenu(null)
  resetCharmPrompt()
  renderer.domElement.style.cursor = 'default'
}

function updateCharmHover() {
  if (!hoverPointer || designMode || designProgress > 0.001 || bagStory.active ||
      leisureClicked || archiveClicked || emrldClicked || (comhClicked && workView?.phase !== 'open') ||
      subzeroClicked || sunglassesClicked || trivetClicked) {
    clearCharmHover()
    return
  }
  mouse.set(
    hoverPointer.x / window.innerWidth * 2 - 1,
    -hoverPointer.y / window.innerHeight * 2 + 1
  )
  raycaster.setFromCamera(mouse, camera)
  const hit = raycaster.intersectObjects(scene.children, true)[0]
  const destination = hit ? getCharmDestination(hit) : null
  nameBagMenu(destination ? hit : null)
  renderer.domElement.style.cursor = destination === 'Archive'
    ? 'url("/key-cursor.svg") 26 26, pointer'
    : destination ? 'pointer' : 'default'
  if (!destination) {
    hoveredCharm = null
    if (workView) highlightWorkCharm(null)
    resetCharmPrompt()
    return
  }

  const charm = getCharmName(hit)
  if (workView) highlightWorkCharm(workCharmFromHit(hit))
  if (charm !== hoveredCharm) {
    hoveredCharm = charm
    if (charm && charm !== 'archive') {
      swayCharm(charm)
    }
  }

  if (!charmLabelReady) return

  if (promptResetTimer !== null) {
    window.clearTimeout(promptResetTimer)
    promptResetTimer = null
  }
  promptLine2.textContent = destination
  promptLine2.classList.add('is-hovering')
}

window.addEventListener('pointermove', (event) => {
  if (event.pointerType === 'touch' || event.target !== renderer.domElement) {
    clearCharmHover()
    return
  }
  hoverPointer = { x: event.clientX, y: event.clientY }
  updateCharmHover()
  lastHoverCheck = performance.now()
})

renderer.domElement.addEventListener('pointerleave', clearCharmHover)
window.addEventListener('blur', clearCharmHover)

// CLICK

window.addEventListener(
  'click',
  (event) => {

    if (designMode || designProgress > 0.001 || archiveClicked || bagStory.active) return
    if (event.target !== renderer.domElement) return

    mouse.x =
      (event.clientX /
        window.innerWidth) *
      2 -
      1

    mouse.y =
      -(event.clientY /
        window.innerHeight) *
      2 +
      1

    raycaster.setFromCamera(
      mouse,
      camera
    )

    let intersects =
      raycaster.intersectObjects(
        scene.children,
        true
      )

    // the charms are small beside an open project, and under a thumb, so a near miss still counts
    const thumb = event.pointerType === 'touch'
    if ((projectPanel.isOpen || thumb) && !(intersects[0] && getCharmDestination(intersects[0]))) {
      search: for (const reach of thumb ? [7, 14, 21] : [7, 14]) {
        for (let turn = 0; turn < 8; turn++) {
          const angle = turn * Math.PI / 4
          raycaster.setFromCamera(new THREE.Vector2(
            mouse.x + Math.cos(angle) * reach * 2 / window.innerWidth,
            mouse.y + Math.sin(angle) * reach * 2 / window.innerHeight
          ), camera)
          const near = raycaster.intersectObjects(scene.children, true)
          if (near[0] && getCharmDestination(near[0])) {
            intersects = near
            break search
          }
        }
      }
    }

    if (workView) {
      if (workView.phase !== 'open') return
      const charm = workCharmFromHit(intersects[0])
      if (charm) chooseWorkCharm(charm)
      else leaveWorkView()
      return
    }

    if (
      intersects.length > 0
    ) {

      const object =
        intersects[0].object

      console.log(
        'CLICKED:',
        object.name
      )

      if (leisureClicked) return

      if (getCharmDestination(intersects[0])) {
        clearCharmHover()
        window.clearTimeout(promptResetTimer)
        promptResetTimer = null
        promptLine2.textContent = ''
        promptLine2.classList.remove('is-hovering')
      }
      if (isLeisureHit(intersects[0])) {
        leisureClicked = true
        leisureClickedAt = performance.now()
        controls.autoRotate = false

        goToProject('/Commercial.html', 1600)

        return
      }

      // EMRLD: the green cord
      if (isCordHit(intersects[0])) {
        emrldClicked = true
        controls.autoRotate = false
        goToProject('/EMRLD.html')
        return
      }

      // ART: the horse
      if (object.name.startsWith('Horse_')) {
        swayCharm('horse')
        goToProject('/Art.html')
        return
      }

      if (isKeychainMesh(object.name)) {
        swayCharm('keychain')
        goToProject('/Comh.html', 0)
        return
      }

      // SUBZERO
      if (isSubzeroHit(intersects[0])) {
        subzeroClicked = true
        controls.autoRotate = false

        goToProject('/SubZero.html', 1800)

        return
      }

      // ARCHIVE

      if (
  object.name === 'Lock_Body' ||
  object.name === 'Тело1-1' && !isSunglassesHit(intersects[0])
) {

        console.log('ARCHIVE CLICKED')
        archiveClicked = true
        archiveClickedAt = performance.now()
        controls.autoRotate = false

        return
      }

      // COMH

      if (
        object.name.startsWith('Mesh005')
      ) {

        swayCharm('keychain')
        goToProject('/Comh.html', 0)

        return
      }

      // SUNGLASSES

      if (archiveClicked) return

      if (
  isSunglassesHit(intersects[0])
) {

  console.log('SUNGLASSES/ARGlasses CLICKED')

  sunglassesClicked = true
  sunglassesClickedAt = performance.now()
  designToggle.hidden = true

  controls.autoRotate = false

  arHud.style.opacity = '1'

  goToProject('/ARGlasses.html', 2500)

  return
}
// TRIVET - REMOVED DUPLICATE

      if (
        object.name === 'Triskele_2' ||
        object.name === 'Тело3-1'
      ) {

        trivetClicked = true
        spinTriskele()

        controls.autoRotate = false

        // long enough to see it turn, with or without reduced motion
        if (projectPanel.isOpen) goToProject('/Trivet.html', 0)
        else setTimeout(() => goToProject('/Trivet.html', 0), 900)

        return
      }


    }
  }
)

// ANIMATE

let walkingFrame = 0
function animate() {

  requestAnimationFrame(
    animate
  )

  // while the exhibition is running in its window the bag is drawn less often, leaving it the power
  if (projectPanel.isWalking && (walkingFrame = (walkingFrame + 1) % 4)) return

  const swayNow = performance.now()
  const idleElapsed = Math.min((swayNow - lastIdleUpdate) / 1000, 0.05)
  lastIdleUpdate = swayNow
  charmNames.forEach((name) => {
    const animation = charmSways.get(name)
    const elapsed = animation === undefined ? Infinity : (swayNow - animation.started) / 1000
    const sway = !designMode && designProgress <= 0.001 && animation && elapsed >= 0 && elapsed < animation.duration
      ? animation.gentle
        ? animation.direction * animation.strength * Math.exp(-elapsed * CHARM_SWING_DAMPING) *
          Math.sin(elapsed * Math.PI * 2 * animation.hz)
        : Math.sin(elapsed * 8) * Math.exp(-elapsed * 1.3)
      : 0
    // a charm on a ring also turns a little as it swings, slightly out of step
    const twist = sway && animation.gentle
      ? animation.strength * 0.35 * Math.exp(-elapsed * CHARM_SWING_DAMPING) *
        Math.sin(elapsed * Math.PI * 2 * animation.hz * 0.83 + 0.6)
      : 0
    const pivot = charmPivots.get(name)
    const reach = name === 'keychain' ? 0.08 : name === 'sunglasses' ? 0.06 : 0.035
    const angle = sway * reach
    if (pivot) {
      pivot.rotation.z = angle
      pivot.rotation.x = twist * reach
    }
    if (name === 'keychain') tagRotation.value = angle
    if (name === 'sunglasses') sunglassesRotation.value = angle
    if (name === 'leisure' && !leisureClicked) leisureSway.value = sway * 0.012
    if (name === 'subzero') subzeroSway.value = sway * 0.012
  })
  controls.update()
controls.enabled = false

if (bagModel && (!promptStarted || hoveredCharm !== 'archive') && !archiveClicked &&
    (promptStarted || !designMode && designProgress <= 0.001)) {
  idleTime += idleElapsed * 0.18
  if (!promptStarted && idleTime >= Math.PI / 4) {
    showCharmPrompt()
  }
}

if (bagModel && designProgress <= 0.001 && !comhClicked) {
  bagModel.rotation.y =
    Math.sin(idleTime) *
    (Math.PI * 0.25) *
    (1 - 0.85 * panelShift)
}

if (bagModel) {

  camera.position.set(
    0,
    -0.8,
    4
  )

  camera.lookAt(
    0,
    -1.5,
    0
  )

}

// SCROLL STORY: top view, unzip, dive inside to the About page
if (designProgress <= 0.001) bagStory.update(bagModel)



  // LEISURE

  if (
    leisureClicked
  ) {

    camera.position.z -=
      0.006

    camera.position.x +=
      0.0005

    if (leisureCharm) {
      const elapsed = (performance.now() - leisureClickedAt) / 1000
      leisureSway.value = Math.sin(elapsed * 10) * Math.exp(-elapsed * 1.5) * 0.01
    }
  }

  // EMRLD

  if (
    emrldClicked
  ) {

    camera.position.z -=
      0.005

    camera.position.x +=
      0.0005

  }

  // ARCHIVE

  updateLock(idleElapsed)
  updateTriskele(idleElapsed)

  if (
    archiveClicked
  ) {
    // the lock springs open first, then the project
    const elapsed = (performance.now() - archiveClickedAt) / 1000
    if (!archiveNavigationScheduled && (projectPanel.isOpen || elapsed >= LOCK_TIME)) {
      archiveNavigationScheduled = true
      goToProject('/Archive.html', 0)
    }

    camera.position.z -=
      0.005

    camera.position.x +=
      0.0005
  }

  // COMH: settle the bag face-on and move in towards the keychain
  if (comhClicked && bagModel) {
    const now = performance.now()
    const t = Math.min(1, (now - comhClickedAt) / COMH_ZOOM_TIME)
    const turn = THREE.MathUtils.smootherstep(t, 0, 0.55)
    let fly = THREE.MathUtils.smootherstep(t, 0.1, 1)
    let bagTurn = THREE.MathUtils.lerp(comhZoom.bagFrom, comhZoom.bagTo, turn)
    let workExited = false
    if (workView?.phase === 'out') {
      // back out to the resting view, the bag easing back into its idle turn
      const u = Math.min(1, (now - workView.at) / WORK_OUT_TIME)
      const back = THREE.MathUtils.smootherstep(u, 0, 1)
      fly *= 1 - back
      bagTurn = THREE.MathUtils.lerp(bagTurn, Math.sin(idleTime) * Math.PI * 0.25, back)
      workExited = u >= 1
    }
    bagModel.rotation.y = bagTurn
    bagModel.updateMatrixWorld(true)
    comhCharm.copy(comhZoom.charmLocal)
    bagModel.localToWorld(comhCharm)
    comhCamera.copy(comhRestPosition).sub(comhCharm).normalize().multiplyScalar(comhZoom.distance).add(comhCharm)
    camera.position.lerpVectors(comhRestPosition, comhCamera, fly)
    comhLook.lerpVectors(comhRestLook, comhCharm, fly)
    camera.lookAt(comhLook)
    if (workExited) finishWorkExit()
    else placeWorkLabels()
  }

  // SUBZERO
  if (subzeroClicked) {

    camera.position.z -= 0.003

    carabinerParts.forEach(part => {

      if (part.material) {

        part.material.emissive =
          new THREE.Color(0xffffff)

        part.material.emissiveIntensity =
          Math.sin(
            performance.now() * 0.005
          ) * 0.3 + 0.3

      }

    })

  }

  // SUNGLASSES
  if (sunglassesClicked) {

  camera.position.z -= 0.012

  camera.position.y -= 0.001

 }

  // TRIVET
  if (trivetClicked && triskeleCharm) {

    camera.position.z -= 0.002

  }

  updateDesignReveal(performance.now())
  updatePanelShift()
  bagSketch.update(projectPanel.isOpen)
  // the drawing sits further back than the bag did; on a phone the charms need more of their size
  // held upright, a phone is narrower than the bag: it steps back until its sides are on the screen.
  // Going in through the zip has its own framing (bagStory.js).
  const narrowZoom = THREE.MathUtils.lerp(Math.min(camera.aspect < 0.7 ? 0.84 : 1, camera.aspect * 1.8), 1, Math.min(1, bagStory.progress * 4))
  const sketchZoom = narrowZoom * (1 - (stackedPanel.matches ? 0 : 0.25) * bagSketch.amount)
  if (camera.zoom !== sketchZoom) {
    camera.zoom = sketchZoom
    camera.updateProjectionMatrix()
  }

  if (bagModel && designProgress > 0.001) {
    camera.position.set(
      0,
      -0.8 + 0.52 * designProgress,
      4 + 0.12 * designProgress
    )
    camera.lookAt(
      0,
      -1.5 + 0.34 * designProgress,
      0
    )
  }

  updateDesignAnnotations()
  updateCharmThread()
  intro?.tick(performance.now())

  const beside = window.innerWidth - Math.min(780, window.innerWidth * 0.58) + 10
  bagSketch.render(bagModel, stackedPanel.matches
    ? { y: window.innerHeight * 0.6, width: window.innerWidth, height: window.innerHeight * 0.4 }
    : { y: 0, width: beside, height: window.innerHeight })

  const now = performance.now()
  if (hoverPointer && now - lastHoverCheck >= 150) {
    updateCharmHover()
    lastHoverCheck = now
  }

}

animate()

// RESIZE
window.addEventListener(
  'resize',
  () => {
    camera.aspect =
      window.innerWidth /
      window.innerHeight

    camera.updateProjectionMatrix()

    renderer.setSize(
      window.innerWidth,
      window.innerHeight
    )
  }
)

