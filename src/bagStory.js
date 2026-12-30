import * as THREE from 'three'
import { rigModelZipper } from './bagZipper.js'
import { rigLeather } from './bagLeather.js'
import { createAbout } from './bagAbout.js'

// The way into the About page, played when "About me" is clicked (or /about is opened):
//   1. the camera swings over the bag to a top view while the handles shrink away
//   2. the bag's own zipper opens and a hole appears between the parted teeth
//   3. the camera dives through the opening into the lined bag, and the About page is inside.
//
// Positions are in world space and assume the bag sits at (0, -2.6, 0) at
// scale 4.5, as set in main.js. The top seam runs along x at z = 0.

// The opening runs along the top, from just after the zipper comes over the left end (where
// the top flattens out; on the curve itself the teeth bunch up) to where the slider stops
// (rest-space x).
const LENS_FROM_X = -0.7
const LENS_TO_X = 0.62
const OPENING_HALF_WIDTH = 0.06
const ZIP_CENTER = new THREE.Vector3(0, -1.738, 0)

// Phases, as fractions of the whole animation.
const ROTATE = [0, 0.3]
const HANDLES_AWAY = [0.04, 0.26]
const UNZIP = [0.32, 0.58]
// The dive starts as the zipper finishes, and the About page fades in as the camera
// reaches the lining, so the stages run into each other.
const DIVE = [0.54, 0.8]
const VEIL = [0.72, 0.84]
const ABOUT = [0.76, 0.9]

const START_TARGET = new THREE.Vector3(0, -1.5, 0)
const START_OFFSET = new THREE.Vector3(0, -0.8, 4).sub(ZIP_CENTER)
const START_RADIUS = START_OFFSET.length()
const START_POLAR = Math.acos(START_OFFSET.y / START_RADIUS)
const TOP_POLAR = 0.02
// How far below the seam the camera ends up: inside the bag, looking at the lining floor.
const DIVE_DEPTH = 0.22

const phase = (p, [from, to]) => THREE.MathUtils.clamp((p - from) / (to - from), 0, 1)
const ease = (t) => t * t * (3 - 2 * t)

// How long the way in and the way back out take, in milliseconds.
// With animations turned off in the system settings, a short version still shows the unzip.
const OPEN_TIME = 4200
const CLOSE_TIME = 2600
const SHORT_OPEN_TIME = 1500
const SHORT_CLOSE_TIME = 900
const ABOUT_PATH = '/about'
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

export function createBagStory({ camera, renderer, onOpenStart }) {

  // The handles are clipped down to their attachment tabs on the way over, so they don't
  // hide the zipper in the top view.
  renderer.localClippingEnabled = true
  const handleClip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 10)

  // MODEL RIGS: set up in attachModel once the bag has loaded.

  let zipper = null
  let leather = null
  let sliderEnd = 0
  let appliedState = ''

  function layoutBag(unzip) {
    const state = unzip.toFixed(5)
    if (state === appliedState || !zipper) return
    appliedState = state
    leather?.setOpen(unzip > 0)
    const slider = THREE.MathUtils.lerp(zipper.sliderStart, sliderEnd, unzip)
    zipper.setState({
      slider,
      lensStart: LENS_FROM_X,
      lensMax: LENS_TO_X,
      lensFull: 0.3,
      halfWidth: OPENING_HALF_WIDTH
    })
  }

  // PAGE: the landing page doesn't scroll; About is its own page, at /about, inside the bag.

  document.body.classList.add('bag-scroll')

  const veil = document.createElement('div')
  veil.className = 'bag-lining-veil'
  veil.setAttribute('aria-hidden', 'true')

  const aboutPage = createAbout({ onBack: () => close() })
  const about = aboutPage.element

  document.body.append(veil, about)

  const landingTitle = document.title
  let progress = 0
  let target = 0
  let animation = null
  let modelReady = false
  let pendingOpen = false
  let lastOpener = null

  const shorten = (duration) => {
    if (!reducedMotion.matches) return duration
    return duration === OPEN_TIME ? SHORT_OPEN_TIME : SHORT_CLOSE_TIME
  }

  function animateTo(to, duration) {
    target = to
    animation = {
      from: progress,
      to,
      started: performance.now(),
      duration: shorten(duration) * Math.abs(to - progress)
    }
  }

  function open({ fromHistory = false, opener = null } = {}) {
    if (!fromHistory && location.pathname !== ABOUT_PATH) history.pushState({ about: true }, '', ABOUT_PATH)
    document.title = 'About me · Sadhbh Nealon'
    if (target === 1) return
    lastOpener = opener
    onOpenStart?.()
    // the bag has to be there to unzip it; play it once it has loaded
    if (!modelReady) {
      pendingOpen = true
      return
    }
    animateTo(1, OPEN_TIME)
  }

  function close({ fromHistory = false } = {}) {
    pendingOpen = false
    if (!fromHistory && location.pathname === ABOUT_PATH) history.pushState({}, '', '/')
    document.title = landingTitle
    if (target === 0 && !animation) return
    aboutPage.closeDetail()
    animateTo(0, CLOSE_TIME)
    lastOpener?.focus({ preventScroll: true })
  }

  window.addEventListener('popstate', () => {
    if (location.pathname === ABOUT_PATH) open({ fromHistory: true })
    else close({ fromHistory: true })
  })
  if (location.pathname === ABOUT_PATH) open({ fromHistory: true })

  function attachModel(bagModel) {
    // The zipper rig splits the zipper out of the Sewing mesh, so it must run before the
    // leather rig patches what is left of that mesh.
    zipper = rigModelZipper(bagModel)
    leather = rigLeather(bagModel, zipper?.lensUniforms ?? {
      zipLensStart: { value: 0 },
      zipLensEnd: { value: 0 },
      zipLensFull: { value: 1 },
      zipHalfWidth: { value: 0 }
    })
    if (zipper) sliderEnd = zipper.sAtTopX(LENS_TO_X)
    // Only the leather and its stitching: the zipper, slider and lining have their own materials.
    const leatherMesh = bagModel.getObjectByName('Bag')?.children.find((child) => child.material?.name === 'Leather')
    if (leatherMesh) aboutPage.setFloorLeather(leatherMesh.material)
    ;[leatherMesh, bagModel.getObjectByName('Sewing')].forEach((mesh) => {
      if (mesh) mesh.material.clippingPlanes = [handleClip]
    })
    appliedState = ''
    modelReady = true
    if (pendingOpen) {
      pendingOpen = false
      animateTo(1, OPEN_TIME)
    }
  }

  // Call each frame after main.js has set the idle pose; overrides the camera once opened.
  function update(bagModel) {
    let arrived = false
    if (animation) {
      const t = animation.duration > 0 ? Math.min(1, (performance.now() - animation.started) / animation.duration) : 1
      progress = THREE.MathUtils.lerp(animation.from, animation.to, t)
      if (t >= 1) {
        animation = null
        arrived = progress === 1
      }
    }
    const p = progress

    const rotate = ease(phase(p, ROTATE))
    const unzip = ease(phase(p, UNZIP))
    const dive = ease(phase(p, DIVE))
    const veilAmount = ease(phase(p, VEIL))

    document.body.classList.toggle('bag-story-active', p > 0.02)
    document.body.classList.toggle('bag-story-inside', p > ABOUT[0])
    veil.style.opacity = String(veilAmount)
    const aboutIn = ease(phase(p, ABOUT))
    about.style.setProperty('--about-in', String(aboutIn))
    about.classList.toggle('is-open', aboutIn > 0.5)
    about.inert = aboutIn < 0.5
    // arriving inside: the page takes focus, so keyboard and screen readers follow
    if (arrived) about.querySelector('#bag-about-title')?.focus({ preventScroll: true })
    aboutPage.setVisibility(aboutIn)

    if (bagModel) {
      // Ease the idle sway out so the seam lines up square under the camera.
      bagModel.rotation.y *= 1 - rotate
    }
    layoutBag(unzip)
    handleClip.constant = THREE.MathUtils.lerp(0.4, -1.7, ease(phase(p, HANDLES_AWAY)))

    if (p <= 0.0005) {
      camera.up.set(0, 1, 0)
      if (camera.near !== 0.1) {
        camera.near = 0.1
        camera.updateProjectionMatrix()
      }
      return
    }

    // Orbit from the front view to straight above the seam, hold there with the whole top in
    // view while the zipper opens, then go through the opening.
    const aspect = window.innerWidth / window.innerHeight
    const topRadius = Math.max(1.6, 1.55 / (0.828 * aspect))
    let radius = THREE.MathUtils.lerp(START_RADIUS, topRadius, rotate)
    radius = THREE.MathUtils.lerp(radius, -DIVE_DEPTH, dive)
    const polar = THREE.MathUtils.lerp(START_POLAR, TOP_POLAR, rotate)

    camera.position.set(
      0,
      ZIP_CENTER.y + radius * Math.cos(polar),
      radius * Math.sin(polar)
    )
    const target = START_TARGET.clone().lerp(ZIP_CENTER, rotate)
    target.y -= dive
    // Tip the camera's up from +y to -z on the way over, so the overhead view has a stable
    // orientation (front of the bag at the bottom of the screen) all the way down.
    camera.up.set(0, 1 - rotate, -rotate).normalize()
    camera.lookAt(target)

    const near = Math.min(0.1, Math.max(0.002, Math.abs(radius) * 0.4))
    if (Math.abs(camera.near - near) > 0.0005) {
      camera.near = near
      camera.updateProjectionMatrix()
    }
  }

  // Where the bag's opening is on the screen and how wide it is, for the card to come out of;
  // nothing if the bag isn't there to be seen.
  function mouthOnScreen() {
    if (!modelReady || progress > 0.02) return null
    const { left, top, width, height } = renderer.domElement.getBoundingClientRect()
    const at = (x) => {
      const point = new THREE.Vector3(x, ZIP_CENTER.y, ZIP_CENTER.z).project(camera)
      return { x: left + (point.x + 1) / 2 * width, y: top + (1 - point.y) / 2 * height }
    }
    const middle = at(0)
    if (middle.x < 0 || middle.x > innerWidth || middle.y < 0 || middle.y > innerHeight) return null
    return { ...middle, width: at(1).x - at(-1).x }
  }

  return {
    attachModel,
    update,
    get progress() {
      return progress
    },
    get active() {
      return Math.max(progress, target) > 0.02
    },
    open,
    close,
    // One of the About page's notes (e.g. the business card) over whatever is showing,
    // without going into the bag.
    showDetail(key, opener) {
      aboutPage.openDetail(key, opener, mouthOnScreen())
    },
    // Straight back to the outside of the bag, with no animation.
    resetToTop() {
      if (location.pathname === ABOUT_PATH) history.replaceState({}, '', '/')
      document.title = landingTitle
      pendingOpen = false
      animation = null
      target = 0
      progress = 0
    }
  }
}
