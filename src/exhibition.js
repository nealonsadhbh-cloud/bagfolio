import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'

const viewport = document.querySelector('#walkthrough-canvas')
const walkthrough = document.querySelector('.walkthrough')
const enterButton = document.querySelector('#walkthrough-enter')
const overlay = document.querySelector('#walkthrough-intro')
const status = document.querySelector('#walkthrough-status')
const artworkDialog = document.querySelector('#artwork-dialog')
const artworkDialogClose = document.querySelector('#artwork-dialog-close')
const artworkDialogImage = document.querySelector('#artwork-dialog-image')
const artworkDialogTitle = document.querySelector('#artwork-dialog-title')
const artworkDialogMeta = document.querySelector('#artwork-dialog-meta')
const artworkDialogDescription = document.querySelector('#artwork-dialog-description')
const artworkHint = document.querySelector('#walkthrough-artwork-hint')

if (artworkHint) artworkHint.hidden = true

if (viewport && walkthrough) {
  const scene = new THREE.Scene()
  const interiorBackground = new THREE.Color(0xe4e0d8)
  let exteriorSky = interiorBackground
  scene.background = interiorBackground

  const camera = new THREE.PerspectiveCamera(68, 1, 0.05, 1000)
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.15
  viewport.appendChild(renderer.domElement)

  scene.add(new THREE.HemisphereLight(0xffffff, 0x746d60, 2.2))
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.4)
  keyLight.position.set(-5, 12, 7)
  scene.add(keyLight)

  // THE GALLERY WINDOWS: clear glass, seen through from both sides. A faint cool tint, a soft sheen
  // across each pane, and the sky reflected in it, more so at a glance along the street.
  const windowGlass = new THREE.ShaderMaterial({
    name: 'Window glass',
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { sky: { value: null }, hasSky: { value: 0 } },
    vertexShader: `
      varying vec3 at;
      varying vec3 facing;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        at = world.xyz;
        facing = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      uniform sampler2D sky;
      uniform float hasSky;
      varying vec3 at;
      varying vec3 facing;
      void main() {
        vec3 look = normalize(at - cameraPosition);
        // the panes stand along the street; its side is +x
        vec3 n = vec3(sign(cameraPosition.x - at.x), 0.0, 0.0);
        float outside = step(0.0, cameraPosition.x - at.x);
        float glance = pow(1.0 - clamp(dot(-look, n), 0.0, 1.0), 3.0);
        vec3 r = reflect(look, n);
        vec2 uv = vec2(atan(r.z, r.x) * 0.15915494 + 0.5, asin(clamp(r.y, -1.0, 1.0)) * 0.31830989 + 0.5);
        vec3 reflected = mix(vec3(0.75, 0.82, 0.88), min(texture2D(sky, uv).rgb, vec3(1.6)), hasSky);
        // broad diagonal bands of light, the way a shop window shows it is there
        float d = at.y * 0.9 + at.z;
        float sheen = smoothstep(0.15, 0.5, sin(d * 3.1)) * 0.55 + smoothstep(0.75, 0.95, sin(d * 3.1 + 2.3)) * 0.45;
        float mirror = mix(0.05, 0.06, outside) + glance * mix(0.22, 0.20, outside) + sheen * mix(0.08, 0.13, outside);
        // from the street the room is dimmer than the day, so the glass has more body
        float tint = mix(0.06, 0.24, outside);
        vec3 body = mix(vec3(0.42, 0.56, 0.58), vec3(0.045, 0.075, 0.085), outside);
        float alpha = clamp(mirror + tint, 0.0, 0.7);
        gl_FragColor = vec4((reflected * mirror + body * tint) / (mirror + tint), alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })

  const pmremGenerator = new THREE.PMREMGenerator(renderer)
  pmremGenerator.compileEquirectangularShader()
  new HDRLoader().load(
    '/kloppenheim_06_puresky_1k.hdr',
    (hdrTexture) => {
      hdrTexture.mapping = THREE.EquirectangularReflectionMapping
      exteriorSky = hdrTexture
      scene.environment = pmremGenerator.fromEquirectangular(hdrTexture).texture
      scene.environmentIntensity = 0.28
      windowGlass.uniforms.sky.value = hdrTexture
      windowGlass.uniforms.hasSky.value = 1
      scene.background = exteriorSky // the gallery is walled in, so inside it only shows through the windows
      pmremGenerator.dispose()
      // the street pictures in the section strip were taken without the sky
      if (thumbnailsRendered) renderThumbnails()
    },
    undefined,
    (error) => console.error('Could not load the exterior sky HDRI:', error),
  )

  const modelRoot = new THREE.Group()
  scene.add(modelRoot)

  const raycaster = new THREE.Raycaster()
  const floorRaycaster = new THREE.Raycaster()
  const walkableMeshes = []
  const artworkMeshes = []
  const artworkNodeNames = new Set([
    'Plane002', 'Plane003', 'Plane004', 'Plane005', 'Plane006', 'Plane007',
    'Plane008', 'Plane009', 'Plane010',
    'Plane011', 'Plane013', 'Plane017', 'Plane018', 'Plane019', 'Plane021',
    'Plane020', 'Plane023', 'Plane024',
  ])
  const artworkDetails = {
    Plane002: { title: 'Shared Faces VI', artist: 'Robert Coan', year: '2026', medium: 'Giclée print (from gouache, projection, and photography)', dimensions: '29.7 × 42 cm', description: 'A portrait from the Shared Faces series.' },
    Plane003: { title: 'Shared Faces IV', artist: 'Robert Coan', year: '2026', medium: 'Giclée print (from gouache, projection, and photography)', dimensions: '29.7 × 42 cm', description: 'A portrait from the Shared Faces series.' },
    Plane004: { title: 'Shared Faces V', artist: 'Robert Coan', year: '2026', medium: 'Giclée print (from gouache, projection, and photography)', dimensions: '29.7 × 42 cm', description: 'A portrait from the Shared Faces series.' },
    Plane005: { title: 'Shared Faces III', artist: 'Robert Coan', year: '2026', medium: 'Giclée print (from gouache, projection, and photography)', dimensions: '29.7 × 42 cm', description: 'A portrait from the Shared Faces series.' },
    Plane006: { title: 'Shared Faces II', artist: 'Robert Coan', year: '2026', medium: 'Giclée print (from gouache, projection, and photography)', dimensions: '29.7 × 42 cm', description: 'A portrait from the Shared Faces series.' },
    Plane007: { title: 'Shared Faces I', artist: 'Robert Coan', year: '2026', medium: 'Giclée print (from gouache, projection, and photography)', dimensions: '29.7 × 42 cm', description: 'A portrait from the Shared Faces series.' },
    Plane008: { title: 'Tenther 2', artist: 'Sadhbh Nealon', medium: 'Oil and acrylic on wooden canvas', dimensions: '12 × 9 in', description: 'A painting from the Tenther series.' },
    Plane009: { title: 'Tenther 3', artist: 'Sadhbh Nealon', medium: 'Oil and acrylic on wooden canvas', dimensions: '12 × 9 in', description: 'A painting from the Tenther series.' },
    Plane010: { title: 'Tenther 1', artist: 'Sadhbh Nealon', medium: 'Oil and acrylic on wooden canvas', dimensions: '9 × 9 in', description: 'A painting from the Tenther series.' },
    Plane011: { title: 'Resurface 2', artist: 'Orla Lynch', year: '2026', medium: 'Acrylic and paper on canvas', dimensions: '70 × 100 cm', description: 'One of two paintings in the Resurface series.' },
    Plane013: { title: 'Resurface 1', artist: 'Orla Lynch', year: '2026', medium: 'Acrylic and paper on canvas', dimensions: '70 × 100 cm', description: 'One of two paintings in the Resurface series.' },
    Plane017: { title: 'Untitled Diptych I', artist: 'Treasa Brownlee', year: '2026', medium: 'Pen, ink, and collage on paper', dimensions: '30 × 30 cm each; 60 × 30 cm overall', description: 'The first panel of an untitled diptych.' },
    Plane018: { title: 'Untitled Diptych II', artist: 'Treasa Brownlee', year: '2026', medium: 'Pen, ink, and collage on paper', dimensions: '30 × 30 cm each; 60 × 30 cm overall', description: 'The second panel of an untitled diptych.' },
    Plane019: { title: 'Untitled', artist: 'Treasa Brownlee', year: '2026', medium: 'Pen and acrylic on paper', dimensions: '24 × 30 cm', description: 'An untitled work on paper.' },
    Plane021: { title: 'Untitled', artist: 'Treasa Brownlee', year: '2026', medium: 'Pen and acrylic on paper', dimensions: '24 × 30 cm', description: 'An untitled work on paper.' },
    Plane020: { title: 'Stones 1', year: '2026', medium: 'Print on Fabriano paper', dimensions: '32 × 25.5 cm', description: 'A print from the Stones series.' },
    Plane023: { title: 'Stones 2', year: '2026', medium: 'Print on Fabriano paper', dimensions: '29 × 23 cm', description: 'A print from the Stones series.' },
    Plane024: { title: 'Stones 3', year: '2026', medium: 'Print on Fabriano paper', dimensions: '35.5 × 24 cm', description: 'A print from the Stones series.' },
  }
  const backWallArtworkNodeNames = new Set(['Plane011', 'Plane013', 'Plane017', 'Plane018', 'Plane019', 'Plane021'])
  const portraitPlaneNames = new Set([
    'Plane002', 'Plane003', 'Plane004', 'Plane005', 'Plane006', 'Plane007',
    'Plane008', 'Plane009', 'Plane010',
  ])
  const walkwayMeshNames = new Set(['Plane031', 'Plane032'])

  const createAsphaltTexture = () => {
    const size = 256
    const gridSize = 16
    const pixels = new Uint8Array(size * size * 4)
    let seed = 84271
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0
      return seed / 0x100000000
    }
    const broadNoise = Array.from({ length: gridSize * gridSize }, random)
    const sampleBroadNoise = (x, y) => {
      const gridX = (x / size) * gridSize
      const gridY = (y / size) * gridSize
      const x0 = Math.floor(gridX)
      const y0 = Math.floor(gridY)
      const tx = gridX - x0
      const ty = gridY - y0
      const at = (sampleX, sampleY) => broadNoise[
        ((sampleY + gridSize) % gridSize) * gridSize + ((sampleX + gridSize) % gridSize)
      ]
      const top = THREE.MathUtils.lerp(at(x0, y0), at(x0 + 1, y0), tx)
      const bottom = THREE.MathUtils.lerp(at(x0, y0 + 1), at(x0 + 1, y0 + 1), tx)
      return THREE.MathUtils.lerp(top, bottom, ty)
    }

    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const index = (y * size + x) * 4
        const aggregate = random() < 0.004 ? (random() - 0.5) * 8 : 0
        const intensity = THREE.MathUtils.clamp(
          68 + (sampleBroadNoise(x, y) - 0.5) * 7 + (random() - 0.5) * 8 + aggregate,
          52,
          86,
        )
        pixels[index] = intensity
        pixels[index + 1] = intensity + 1
        pixels[index + 2] = intensity + 3
        pixels[index + 3] = 255
      }
    }

    const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.wrapS = THREE.RepeatWrapping
    texture.wrapT = THREE.RepeatWrapping
    texture.channel = 1
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy()
    texture.needsUpdate = true
    return texture
  }

  const asphaltTexture = createAsphaltTexture()

  const createPavementTexture = () => {
    const size = 256
    const pixels = new Uint8Array(size * size * 4)
    let seed = 193417
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0
      return seed / 0x100000000
    }

    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const index = (y * size + x) * 4
        const edge = x < 2 || y < 2 || x >= size - 2 || y >= size - 2
        const jointShadow = (x === 2 || y === 2 || x === size - 3 || y === size - 3) ? 5 : 0
        const noise = (random() - 0.5) * 12
        const value = edge
          ? 88 + random() * 6
          : THREE.MathUtils.clamp(118 + noise - jointShadow, 90, 144)
        pixels[index] = value
        pixels[index + 1] = value
        pixels[index + 2] = value
        pixels[index + 3] = 255
      }
    }

    const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.wrapS = THREE.RepeatWrapping
    texture.wrapT = THREE.RepeatWrapping
    texture.repeat.set(5, 15)
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy()
    texture.needsUpdate = true
    return texture
  }

  const pavementTexture = createPavementTexture()

  // TOUR CONTROLS: a play button for the guided tour, and a strip of the exhibition's sections
  // along the bottom, each with a picture rendered from its stop.
  const nav = document.createElement('div')
  // the strip starts folded away, so the exhibition has the screen; the toggle opens it
  nav.className = 'walkthrough-nav is-collapsed'
  nav.hidden = true
  nav.innerHTML = `
    <div class="walkthrough-controls">
      <button class="walkthrough-control walkthrough-play" type="button" aria-label="Play the guided tour" aria-pressed="false">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path class="icon-play" d="M8 5.5v13l10.5-6.5z"/><path class="icon-pause" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>
      </button>
      <button class="walkthrough-control walkthrough-strip-toggle" type="button" aria-label="Show the sections" aria-expanded="false">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.5l6 6 6-6"/></svg>
      </button>
    </div>
    <ol class="walkthrough-strip" aria-label="Exhibition sections"></ol>
    <div class="walkthrough-steps">
      <p class="walkthrough-tip">Drag to look around. Click a work to see it up close.</p>
      <div class="walkthrough-stepper" role="group" aria-label="Walk through the exhibition">
        <button type="button" data-by="-1" aria-label="Back a step">←</button>
        <span aria-live="polite"><b></b> <small></small></span>
        <button type="button" data-by="1" aria-label="On to the next step">→</button>
      </div>
    </div>`
  walkthrough.appendChild(nav)
  const playButton = nav.querySelector('.walkthrough-play')
  const stripToggle = nav.querySelector('.walkthrough-strip-toggle')
  const strip = nav.querySelector('.walkthrough-strip')
  const stepper = nav.querySelector('.walkthrough-stepper')
  const tip = nav.querySelector('.walkthrough-tip')

  const transitionCurtain = document.createElement('div')
  transitionCurtain.className = 'walkthrough-transition'
  transitionCurtain.setAttribute('aria-hidden', 'true')
  walkthrough.appendChild(transitionCurtain)

  let mixer = null
  let modelLoaded = false
  let isWalking = false
  let yaw = 0
  let pitch = 0
  let eyeHeight = 1.6
  let moveSpeed = 3.2
  let touchLookPointer = null
  let lookMoved = false
  let previousTouchX = 0
  let previousTouchY = 0
  // how fast the view is turning, in radians a second: it eases to rest after a drag
  let yawSpeed = 0
  let pitchSpeed = 0
  let lookedAt = 0
  let previousFrameTime = performance.now()
  let movementProgress = 1
  let movementDuration = 0.65
  let turnStartYaw = 0
  let turnDeltaYaw = 0
  let pitchStart = 0
  let pitchDelta = 0
  let galleryEntryYaw = -Math.PI / 2
  let galleryArtworkTarget = null
  let galleryRoute = null
  const movementStart = new THREE.Vector3()
  const movementEnd = new THREE.Vector3()
  const routeForward = new THREE.Vector3(0, 0, -1)
  const routeLeft = new THREE.Vector3(-1, 0, 0)
  let galleryEntryPosition = null
  // the gallery building's walls
  let galleryShellBounds = null
  let isTransitioning = false
  // 'street' outside the gallery, 'inside' in it
  let routeStage = 'street'
  let streetTurnDistance = 0

  // a wide view of the street; a calmer one in the gallery, where a wide lens would shrink the work
  const LENS = { street: 68, inside: 56 }
  const setLens = (zone) => {
    if (camera.fov === LENS[zone]) return
    camera.fov = LENS[zone]
    camera.updateProjectionMatrix()
  }

  const resize = () => {
    const { width, height } = viewport.getBoundingClientRect()
    if (!width || !height) return
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    renderer.setSize(width, height, false)
  }

  new ResizeObserver(resize).observe(viewport)
  resize()

  const setStatus = (message) => {
    if (status) status.textContent = message
  }

  const setWalking = (walking) => {
    isWalking = walking
    if (overlay) overlay.hidden = walking
    nav.hidden = !walking
    walkthrough.classList.toggle('is-walking', walking)
    if (artworkHint) artworkHint.hidden = !walking || routeStage !== 'inside'
  }

  let thumbnailsRendered = false
  const enterWalkthrough = () => {
    if (!modelLoaded) return
    if (!thumbnailsRendered) {
      renderThumbnails()
      thumbnailsRendered = true
    }
    if (!currentStop) setCurrentStop(sections[0] ?? null)
    setWalking(true)
  }

  enterButton?.addEventListener('click', enterWalkthrough)

  renderer.domElement.addEventListener('pointerdown', (event) => {
    if (!isWalking) return
    stopTour()
    touchLookPointer = event.pointerId
    previousTouchX = event.clientX
    previousTouchY = event.clientY
    lookMoved = false
    yawSpeed = pitchSpeed = 0
    lookedAt = performance.now()
    renderer.domElement.style.cursor = 'grabbing'
    renderer.domElement.setPointerCapture(event.pointerId)
  })

  renderer.domElement.addEventListener('pointermove', (event) => {
    if (event.pointerId === touchLookPointer) {
      const deltaX = event.clientX - previousTouchX
      const deltaY = event.clientY - previousTouchY
      if (Math.abs(deltaX) + Math.abs(deltaY) > 2) lookMoved = true
      // the picture follows the hand: one screen height dragged is one field of view turned
      const turn = THREE.MathUtils.degToRad(camera.fov) / Math.max(viewport.clientHeight, 1)
      const now = performance.now()
      const seconds = Math.max((now - lookedAt) / 1000, 0.008)
      lookedAt = now
      movementProgress = 1
      onArrive = null
      yaw += deltaX * turn
      pitch = THREE.MathUtils.clamp(pitch + deltaY * turn, -1.1, 1.1)
      yawSpeed = THREE.MathUtils.lerp(yawSpeed, (deltaX * turn) / seconds, 0.4)
      pitchSpeed = THREE.MathUtils.lerp(pitchSpeed, (deltaY * turn) / seconds, 0.4)
      if (lookMoved) tip.classList.add('is-gone')
      previousTouchX = event.clientX
      previousTouchY = event.clientY
      return
    }

    if (!isWalking || !modelLoaded) return
    const picked = pick(event)
    setHoveredHotspot(picked?.hotspot ?? null)
    const artwork = picked?.artwork ?? null
    hoveredArtwork = artwork
    renderer.domElement.style.cursor = picked?.hotspot ? 'pointer' : artwork ? 'zoom-in' : 'grab'

    // Highlight hovered artwork
    artworkMeshes.forEach((mesh) => {
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
      materials.forEach((material) => {
        if (artwork === mesh) {
          material.emissiveIntensity = 0.4
          material.emissive?.setHex(0xffffff)
        } else {
          material.emissiveIntensity = 0
        }
      })
    })
  })

  renderer.domElement.addEventListener('pointerleave', () => setHoveredHotspot(null))

  const endLook = (event) => {
    if (event.pointerId !== touchLookPointer) return
    touchLookPointer = null
    renderer.domElement.style.cursor = 'grab'
    // held still before letting go: it stays there
    if (performance.now() - lookedAt > 80) yawSpeed = pitchSpeed = 0
  }
  renderer.domElement.addEventListener('pointerup', endLook)
  renderer.domElement.addEventListener('pointercancel', endLook)
  renderer.domElement.addEventListener('lostpointercapture', endLook)

  artworkDialogClose?.addEventListener('click', () => artworkDialog?.close())

  const showArtworkDetails = (object) => {
    const nodeName = object.name.replace(/[^a-z0-9]/gi, '')
    const details = artworkDetails[nodeName]
    if (!details || !artworkDialog) return
    stopTour()

    const materials = Array.isArray(object.material) ? object.material : [object.material]
    const texture = materials.map((material) => material.map).find(Boolean)
    const source = texture?.image
    if (!source) return

    const width = source.naturalWidth || source.videoWidth || source.width
    const height = source.naturalHeight || source.videoHeight || source.height
    const imageCanvas = document.createElement('canvas')
    imageCanvas.width = width
    imageCanvas.height = height
    const context = imageCanvas.getContext('2d')
    if (!context) return
    context.drawImage(source, 0, 0, width, height)

    artworkDialogImage.src = imageCanvas.toDataURL('image/png')
    artworkDialogImage.alt = details.title
    artworkDialogTitle.textContent = details.title
    artworkDialogMeta.textContent = [details.artist, details.medium, details.dimensions, details.year]
      .filter(Boolean)
      .join('  ·  ')
    artworkDialogDescription.textContent = details.description
    artworkDialog.showModal()
    artworkDialogClose?.focus()
  }

  // NAVIGATION, after a museum's 3D tour: stops are places to stand; white circles on the floor
  // are stops you can click to glide to; the strip along the bottom jumps between sections;
  // the play button glides through the sections on its own; a marker beside each work opens
  // its details.
  const stops = []
  const sections = []
  const hotspots = []
  const hotspotTargets = []
  const artworkTags = []
  let hoveredArtwork = null
  let currentStop = null
  let hoveredHotspot = null
  let onArrive = null
  let touring = false
  let tourTimer = null
  const TOUR_HOLD = 3800

  const yawToward = (from, to) => Math.atan2(-(to.x - from.x), -(to.z - from.z))
  // the shorter way round from one yaw to another
  const angleBetweenYaws = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from))
  const pitchToward = (from, to) => THREE.MathUtils.clamp(
    Math.atan2(to.y - from.y, Math.hypot(to.x - from.x, to.z - from.z)),
    -0.35,
    0.35,
  )
  const shortestTurn = (from, to) => THREE.MathUtils.euclideanModulo(to - from + Math.PI, Math.PI * 2) - Math.PI

  // the floor under a point, looking down from eye height
  const floorAt = (x, z, eyeY) => {
    floorRaycaster.set(new THREE.Vector3(x, eyeY, z), new THREE.Vector3(0, -1, 0))
    floorRaycaster.far = eyeY + 10
    const hit = floorRaycaster.intersectObjects(walkableMeshes, false)[0]
    return hit ? hit.point.y : eyeY - eyeHeight
  }

  // FLOOR CIRCLES: a ring with a faint disc, and a larger invisible disc that takes the click.
  // Sized to the eye height there, so they read the same outside and in the gallery.
  const ringGeometry = new THREE.RingGeometry(0.19, 0.26, 48).rotateX(-Math.PI / 2)
  const shadowGeometry = new THREE.RingGeometry(0.26, 0.29, 48).rotateX(-Math.PI / 2)
  const discGeometry = new THREE.CircleGeometry(0.19, 48).rotateX(-Math.PI / 2)
  const hitGeometry = new THREE.CircleGeometry(0.36, 24).rotateX(-Math.PI / 2)
  const overlayMaterial = (color, opacity) => new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  })

  const addHotspot = (position, zone, target) => {
    const floorY = floorAt(position.x, position.z, position.y)
    const size = THREE.MathUtils.clamp((position.y - floorY) / 1.6, 0.25, 1.4)
    const group = new THREE.Group()
    const ring = new THREE.Mesh(ringGeometry, overlayMaterial(0xffffff, 0.8))
    const shadow = new THREE.Mesh(shadowGeometry, overlayMaterial(0x000000, 0.14))
    const disc = new THREE.Mesh(discGeometry, overlayMaterial(0xffffff, 0.16))
    const hit = new THREE.Mesh(hitGeometry, overlayMaterial(0xffffff, 0))
    ;[ring, shadow, disc].forEach((mesh) => { mesh.renderOrder = 10 })
    group.add(shadow, disc, ring, hit)
    group.position.set(position.x, floorY + 0.015 * size, position.z)
    group.scale.setScalar(size)
    group.visible = false
    group.userData = { zone, target, ring, disc, near: 0.55 * size, far: 18 * size }
    hit.userData.hotspot = group
    scene.add(group)
    hotspots.push(group)
    hotspotTargets.push(hit)
    return group
  }

  // STREET ARROW: one Street View chevron on the road, pointing to the next step along the street
  const streetPath = []
  const chevronShape = (grow = 0) => {
    const shape = new THREE.Shape()
    const g = grow
    shape.moveTo(-0.62 - g, -0.22 - g)
    shape.lineTo(0, 0.34 - g * 0.4)
    shape.lineTo(0.62 + g, -0.22 - g)
    shape.lineTo(0.62 + g, 0.06 + g)
    shape.lineTo(0, 0.62 + g)
    shape.lineTo(-0.62 - g, 0.06 + g)
    shape.closePath()
    return new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2)
  }
  const streetArrow = new THREE.Group()
  {
    // a ring on the ground with the chevron inside it
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.78, 0.9, 64).rotateX(-Math.PI / 2), overlayMaterial(0xffffff, 0.9))
    const ringShadow = new THREE.Mesh(new THREE.RingGeometry(0.9, 0.96, 64).rotateX(-Math.PI / 2), overlayMaterial(0x000000, 0.16))
    const fill = new THREE.Mesh(new THREE.CircleGeometry(0.78, 64).rotateX(-Math.PI / 2), overlayMaterial(0x000000, 0.16))
    const chevron = new THREE.Mesh(chevronShape(), overlayMaterial(0xffffff, 0.9))
    chevron.scale.setScalar(0.62)
    chevron.position.z = 0.12
    const hit = new THREE.Mesh(new THREE.CircleGeometry(1.05, 32).rotateX(-Math.PI / 2), overlayMaterial(0xffffff, 0))
    fill.renderOrder = 10
    ringShadow.renderOrder = 10
    ring.renderOrder = 11
    chevron.renderOrder = 11
    streetArrow.add(fill, ringShadow, ring, chevron, hit)
    streetArrow.visible = false
    streetArrow.userData = { zone: 'street', target: null, ring, disc: fill, chevron, isArrow: true }
    hit.userData.hotspot = streetArrow
    scene.add(streetArrow)
    hotspotTargets.push(hit)
  }
  const arrowDirection = new THREE.Vector3()
  const placeStreetArrow = (show) => {
    streetArrow.visible = false
    if (!show || routeStage !== 'street' || streetPath.length < 2) return
    // the step you're on: the nearest one along the street
    let index = 0
    streetPath.forEach((stop, i) => {
      if (stop.zone === 'street' && camera.position.distanceTo(stop.position) < camera.position.distanceTo(streetPath[index].position)) index = i
    })
    const next = streetPath[index + 1]
    if (!next) return
    // the last step goes in at the door
    const aim = next.zone === 'street' ? next.position : streetPath.doorStep ?? next.position
    arrowDirection.set(aim.x - camera.position.x, 0, aim.z - camera.position.z)
    if (arrowDirection.lengthSq() < 1e-6) return
    arrowDirection.normalize()
    const footY = floorAt(camera.position.x, camera.position.z, camera.position.y)
    const size = THREE.MathUtils.clamp((camera.position.y - footY) / 1.6, 0.25, 1.4)
    // along the street the arrow sits well ahead; at the gallery it stops at the door
    const reach = next.zone === 'street'
      ? 4.6 * size
      : Math.min(4.6 * size, Math.hypot(aim.x - camera.position.x, aim.z - camera.position.z))
    const x = camera.position.x + arrowDirection.x * reach
    const z = camera.position.z + arrowDirection.z * reach
    streetArrow.position.set(x, floorAt(x, z, camera.position.y) + 0.02 * size, z)
    streetArrow.rotation.y = Math.atan2(-arrowDirection.x, -arrowDirection.z)
    streetArrow.scale.setScalar(size * 0.7)
    streetArrow.userData.target = next
    streetArrow.visible = true
  }

  const setHoveredHotspot = (spot) => {
    if (spot === hoveredHotspot) return
    if (hoveredHotspot) {
      hoveredHotspot.userData.ring.material.opacity = hoveredHotspot.userData.isArrow ? 0.9 : 0.8
      hoveredHotspot.userData.disc.material.opacity = 0.16
    }
    hoveredHotspot = spot
    if (spot) {
      spot.userData.ring.material.opacity = 1
      spot.userData.disc.material.opacity = 0.42
    }
  }

  // what's under the pointer: a floor circle or an artwork, whichever is nearest and in view
  const pick = (event) => {
    const bounds = renderer.domElement.getBoundingClientRect()
    const pointer = new THREE.Vector2(
      ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
      -((event.clientY - bounds.top) / bounds.height) * 2 + 1,
    )
    raycaster.setFromCamera(pointer, camera)
    raycaster.far = Infinity
    const targets = hotspotTargets.filter((target) => target.parent.visible).concat(walkableMeshes)
    streetArrow.updateMatrixWorld()
    const hit = raycaster.intersectObjects(targets, false)[0]
    if (!hit) return null
    if (hit.object.userData.hotspot) return { hotspot: hit.object.userData.hotspot }
    if (routeStage === 'inside' && artworkMeshes.includes(hit.object)) return { artwork: hit.object }
    return null
  }

  renderer.domElement.addEventListener('click', (event) => {
    if (!isWalking || lookMoved || artworkDialog?.open) return
    const picked = pick(event)
    if (picked?.hotspot) goTo(picked.hotspot.userData.target)
    else if (picked?.artwork) showArtworkDetails(picked.artwork)
  })

  // GLIDING between stops; a stop in the other zone (street / gallery) fades through black
  const arrive = () => {
    const callback = onArrive
    onArrive = null
    callback?.()
  }

  // THE STEPPER: where you are, and a step back or on, in the order the exhibition is walked
  let lastSection = null
  const setStepper = () => {
    const n = sections.indexOf(lastSection)
    if (n < 0) return
    stepper.querySelector('b').textContent = lastSection.label
    stepper.querySelector('small').textContent = `${n + 1} / ${sections.length}`
    stepper.querySelector('[data-by="-1"]').disabled = n === 0
    stepper.querySelector('[data-by="1"]').disabled = n === sections.length - 1
  }
  const step = (by) => {
    const next = sections[sections.indexOf(lastSection) + by]
    if (!next) return
    tip.classList.add('is-gone')
    goTo(next)
  }
  stepper.addEventListener('click', (event) => {
    const button = event.target.closest('button')
    if (button) step(Number(button.dataset.by))
  })
  window.addEventListener('keydown', (event) => {
    if (!isWalking || artworkDialog?.open || event.altKey || event.ctrlKey || event.metaKey) return
    const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key]
    if (!by) return
    event.preventDefault()
    if (!event.repeat) step(by)
  })

  const setCurrentStop = (stop) => {
    currentStop = stop
    if (sections.includes(stop)) lastSection = stop
    setStepper()
    sections.forEach((section) => {
      const isCurrent = section === stop
      section.button.classList.toggle('is-current', isCurrent)
      if (isCurrent) {
        section.button.setAttribute('aria-current', 'true')
        const item = section.button.parentElement
        strip.scrollTo({ left: item.offsetLeft - (strip.clientWidth - item.offsetWidth) / 2, behavior: 'smooth' })
      } else {
        section.button.removeAttribute('aria-current')
      }
    })
  }

  const goTo = (stop, { fromTour = false } = {}) => {
    // a new stop mid-glide sets off from wherever the camera is
    if (!stop || isTransitioning) return
    if (!fromTour) stopTour()
    setHoveredHotspot(null)
    setCurrentStop(stop)
    const targetYaw = stop.yaw ?? yaw
    const targetPitch = stop.pitch ?? pitch

    if (stop.zone !== routeStage) {
      isTransitioning = true
      transitionCurtain.classList.add('is-active')
      window.setTimeout(() => {
        camera.position.copy(stop.position)
        yaw = targetYaw
        pitch = targetPitch
        routeStage = stop.zone
        transitionCurtain.classList.remove('is-active')
        window.setTimeout(() => {
          isTransitioning = false
          arrive()
        }, 360)
      }, 320)
      return
    }

    movementStart.copy(camera.position)
    movementEnd.copy(stop.position)
    const distance = movementStart.distanceTo(movementEnd)
    turnStartYaw = yaw
    turnDeltaYaw = shortestTurn(yaw, targetYaw)
    pitchStart = pitch
    pitchDelta = targetPitch - pitch
    yawSpeed = pitchSpeed = 0
    const scale = stop.zone === 'inside' && galleryEntryPosition ? Math.max(stop.position.y - floorAt(stop.position.x, stop.position.z, stop.position.y), 0.3) / 1.6 : 1
    // an easy walking pace, and never a faster turn than a head makes
    movementDuration = THREE.MathUtils.clamp(Math.max(distance / (2.4 * scale), Math.abs(turnDeltaYaw) / 1.15), 0.8, 3)
    if (distance < 0.001 && Math.abs(turnDeltaYaw) < 0.001 && Math.abs(pitchDelta) < 0.001) {
      arrive()
      return
    }
    movementProgress = 0
  }

  // GUIDED TOUR: each section in turn, holding on each before moving on
  const setTouring = (on) => {
    touring = on
    playButton.setAttribute('aria-pressed', String(on))
    playButton.setAttribute('aria-label', on ? 'Pause the guided tour' : 'Play the guided tour')
  }

  function stopTour() {
    if (!touring) return
    setTouring(false)
    window.clearTimeout(tourTimer)
    onArrive = null
  }

  const tourNext = () => {
    if (!touring) return
    const next = sections[sections.indexOf(currentStop) + 1]
    if (!next) {
      stopTour()
      return
    }
    onArrive = () => {
      tourTimer = window.setTimeout(tourNext, TOUR_HOLD)
    }
    goTo(next, { fromTour: true })
  }

  playButton.addEventListener('click', () => {
    if (touring) {
      stopTour()
      return
    }
    // from the last section (or somewhere between sections) the tour starts again
    if (sections.indexOf(currentStop) === sections.length - 1) currentStop = null
    setTouring(true)
    if (!currentStop) {
      onArrive = () => {
        tourTimer = window.setTimeout(tourNext, TOUR_HOLD)
      }
      goTo(sections[0], { fromTour: true })
    } else {
      tourNext()
    }
  })

  stripToggle.addEventListener('click', () => {
    const collapsed = nav.classList.toggle('is-collapsed')
    stripToggle.setAttribute('aria-expanded', String(!collapsed))
    stripToggle.setAttribute('aria-label', collapsed ? 'Show the sections' : 'Hide the sections')
  })

  // SECTION STRIP
  const addSection = (stop) => {
    sections.push(stop)
    const item = document.createElement('li')
    item.innerHTML = '<button class="walkthrough-section" type="button"><img alt=""><span></span></button>'
    const button = item.querySelector('button')
    button.querySelector('span').textContent = stop.label
    button.addEventListener('click', () => goTo(stop))
    strip.appendChild(item)
    stop.button = button
  }

  // a picture of each section, rendered from its stop
  const renderThumbnails = () => {
    const savedPosition = camera.position.clone()
    const savedBackground = scene.background
    hotspots.forEach((spot) => { spot.visible = false })
    renderer.setPixelRatio(1)
    renderer.setSize(320, 200, false)
    camera.aspect = 320 / 200
    camera.updateProjectionMatrix()
    sections.forEach((stop) => {
      setLens(stop.zone)
      camera.position.copy(stop.position)
      camera.rotation.set(stop.pitch ?? 0, stop.yaw ?? 0, 0)
      scene.background = exteriorSky
      renderer.render(scene, camera)
      stop.button.querySelector('img').src = renderer.domElement.toDataURL('image/jpeg', 0.78)
    })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    setLens(routeStage)
    camera.position.copy(savedPosition)
    camera.rotation.set(pitch, yaw, 0)
    scene.background = savedBackground
    resize()
  }

  // ARTWORK MARKERS: a small button beside each work that opens its details
  const addArtworkTag = (mesh, normal) => {
    const nodeName = mesh.name.replace(/[^a-z0-9]/gi, '')
    const details = artworkDetails[nodeName]
    const box = new THREE.Box3().setFromObject(mesh)
    const size = box.getSize(new THREE.Vector3())
    const center = box.getCenter(new THREE.Vector3())
    // the top right corner as seen from the room, a little off the wall
    const right = new THREE.Vector3(-normal.z, 0, normal.x)
    const halfWidth = Math.abs(right.x) * size.x * 0.5 + Math.abs(right.z) * size.z * 0.5
    const anchor = center.clone()
      .addScaledVector(right, halfWidth)
      .addScaledVector(normal, 0.04)
    anchor.y = box.max.y
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'walkthrough-tag'
    button.hidden = true
    button.setAttribute('aria-label', `About ${details.title}${details.artist ? `, ${details.artist}` : ''}`)
    button.innerHTML = '<span aria-hidden="true">i</span>'
    button.addEventListener('click', () => showArtworkDetails(mesh))
    walkthrough.appendChild(button)
    artworkTags.push({ mesh, anchor, button, center })
  }

  // One marker at a time, not one on every work: the work under the pointer, otherwise the one
  // you're looking straight at. Clicking any work opens its details too, so the marker is a hint.
  const tagRay = new THREE.Raycaster()
  const updateArtworkTags = () => {
    const show = isWalking && routeStage === 'inside' && movementProgress === 1 && !isTransitioning
    const bounds = viewport.getBoundingClientRect()
    let chosen = null
    let chosenScore = Infinity
    artworkTags.forEach((tag) => {
      tag.projected = null
      if (!show) return
      const { mesh, anchor } = tag
      const projected = anchor.clone().project(camera)
      if (!(projected.z > -1 && projected.z < 1 && Math.abs(projected.x) < 0.96 && Math.abs(projected.y) < 0.92)) return
      // hidden when a wall is in the way
      const toAnchor = anchor.clone().sub(camera.position)
      const distance = toAnchor.length()
      tagRay.set(camera.position, toAnchor.normalize())
      tagRay.far = distance - 0.05
      if (tagRay.intersectObjects(walkableMeshes, false).some((hit) => hit.object !== mesh)) return
      tag.projected = projected
      const centre = tag.center.clone().project(camera)
      const score = mesh === hoveredArtwork ? -1 : Math.hypot(centre.x, centre.y * 0.6)
      if (score < chosenScore && (score < 0.45 || mesh === hoveredArtwork)) {
        chosen = tag
        chosenScore = score
      }
    })
    artworkTags.forEach((tag) => {
      const visible = tag === chosen
      if (visible) {
        tag.button.style.left = `${(tag.projected.x * 0.5 + 0.5) * bounds.width}px`
        tag.button.style.top = `${(-tag.projected.y * 0.5 + 0.5) * bounds.height}px`
      }
      tag.button.hidden = !visible
    })
  }

  // STOPS, once the model is in: the street, the entrance, the gallery door, then each
  // artist's wall; floor circles at those and at points around the street and the room.
  const buildStops = () => {
    const addStop = (stop) => {
      stops.push(stop)
      return stop
    }

    // street
    const streetY = camera.position.y
    const start = camera.position.clone()
    const corner = start.clone().addScaledVector(routeForward, streetTurnDistance)
    // the gallery door, on the left of the street
    let doorStep = corner.clone().addScaledVector(routeLeft, moveSpeed * 0.65)
    if (galleryShellBounds) {
      const front = galleryShellBounds.max.x
      const middle = (galleryShellBounds.min.z + galleryShellBounds.max.z) / 2
      doorStep = new THREE.Vector3(front + 0.3, streetY, middle)
    }
    // Two steps straight down the street, the second stopping a few metres short of the door,
    // where the view turns a little towards the gallery: the arrow then sits ahead and to the left,
    // pointing at the door, and one more click goes in.
    const doorAhead = Math.max(doorStep.clone().sub(start).dot(routeForward) - 2.6, moveSpeed * 0.8)
    const street = addStop({ label: 'Street', zone: 'street', position: start, yaw: yawToward(start, corner), pitch: 0 })
    const halfway = start.clone().addScaledVector(routeForward, doorAhead / 2)
    halfway.y = streetY
    const entrance = start.clone().addScaledVector(routeForward, doorAhead)
    entrance.y = streetY
    const entranceStop = addStop({
      label: 'Entrance',
      zone: 'street',
      position: entrance,
      yaw: street.yaw + angleBetweenYaws(street.yaw, yawToward(entrance, doorStep)) * 0.6,
      pitch: -0.2,
    })
    addSection(street)
    addSection(entranceStop)
    streetPath.push(street)
    streetPath.push(addStop({ zone: 'street', position: halfway, yaw: street.yaw, pitch: 0 }))
    streetPath.push(entranceStop)

    if (!galleryRoute || !galleryEntryPosition) return

    // the gallery
    const { minX, maxX, minZ, maxZ } = galleryRoute
    const eyeY = galleryEntryPosition.y
    const roomCenter = new THREE.Vector3((minX + maxX) / 2, eyeY, (minZ + maxZ) / 2)
    // what stands and hangs in the room, by its names in the model
    const boxOf = (names) => {
      const box = new THREE.Box3()
      modelRoot.traverse((object) => {
        if (object.isMesh && names.includes(object.name.replace(/[^a-z0-9]/gi, ''))) box.expandByObject(object)
      })
      return box.isEmpty() ? null : box
    }
    const middleOf = (names) => boxOf(names)?.getCenter(new THREE.Vector3()) ?? null
    const moss = middleOf(['geometry0001'])
    const hanging = middleOf(['geometry0008', 'geometry0009', 'geometry0010', 'geometry0011', 'geometry0012', 'geometry0014'])

    // in from the street by the window, facing the hanging work with the room behind it
    const lookTarget = hanging ?? galleryArtworkTarget ?? roomCenter
    const entryPosition = galleryEntryPosition.clone()
    if (hanging && moss) entryPosition.set(moss.x - 0.02, eyeY, moss.z - 0.62)
    const entry = addStop({
      label: 'Gallery',
      zone: 'inside',
      position: entryPosition,
      yaw: yawToward(entryPosition, lookTarget),
      pitch: -0.06,
    })
    addSection(entry)
    // from the entrance the arrow points at the door and takes you inside
    streetPath.push(entry)
    streetPath.doorStep = doorStep

    // the way a work faces: across its thin side, towards the middle of the room
    const room = galleryShellBounds ?? new THREE.Box3(new THREE.Vector3(minX, 0, minZ), new THREE.Vector3(maxX, 0, maxZ))
    const roomMiddle = room.getCenter(new THREE.Vector3())
    const facing = (box) => {
      const size = box.getSize(new THREE.Vector3())
      const center = box.getCenter(new THREE.Vector3())
      return size.x < size.z
        ? new THREE.Vector3(Math.sign(roomMiddle.x - center.x) || 1, 0, 0)
        : new THREE.Vector3(0, 0, Math.sign(roomMiddle.z - center.z) || 1)
    }

    const groups = new Map()
    artworkMeshes.forEach((mesh) => {
      const details = artworkDetails[mesh.name.replace(/[^a-z0-9]/gi, '')]
      const key = details.artist || details.title.replace(/\s*\d+$/, '')
      if (!groups.has(key)) groups.set(key, { label: key, box: new THREE.Box3() })
      const box = new THREE.Box3().setFromObject(mesh)
      groups.get(key).box.union(box)
      addArtworkTag(mesh, facing(box))
    })

    // where you can stand: the room, kept back from its walls
    const inset = Math.min(room.max.x - room.min.x, room.max.z - room.min.z) * 0.1
    const standMinX = room.min.x + inset
    const standMaxX = room.max.x - inset
    const standMinZ = room.min.z + inset
    const standMaxZ = room.max.z - inset

    // near enough that a group of works fills about two thirds of the picture, and level with it
    const tall = Math.tan(THREE.MathUtils.degToRad(LENS.inside) / 2)
    const wide = tall * Math.max(camera.aspect, 0.6)
    const nearest = (eyeY - floorAt(entryPosition.x, entryPosition.z, eyeY)) * 0.7
    const artistStops = [...groups.values()].map(({ label, box }) => {
      const center = box.getCenter(new THREE.Vector3())
      const size = box.getSize(new THREE.Vector3())
      const normal = facing(box)
      const width = Math.abs(normal.x) > 0 ? size.z : size.x
      const distance = Math.max(width / 2 / (wide * 0.66), size.y / 2 / (tall * 0.5), nearest)
      const position = center.clone().addScaledVector(normal, distance)
      position.x = THREE.MathUtils.clamp(position.x, standMinX, standMaxX)
      position.z = THREE.MathUtils.clamp(position.z, standMinZ, standMaxZ)
      position.y = THREE.MathUtils.lerp(eyeY, center.y, 0.7)
      return { label, zone: 'inside', position, yaw: yawToward(position, center), pitch: pitchToward(position, center) }
    })

    // a walk round the room: along one wall, the next and the last, then out to the middle
    const ORDER = ['Sadhbh Nealon', 'Robert Coan', 'Orla Lynch', 'Treasa Brownlee', 'Stones']
    artistStops.sort((a, b) => ORDER.indexOf(a.label) - ORDER.indexOf(b.label))
    const look = (label, target, x, z, y = eyeY) => {
      const position = new THREE.Vector3(x, y, z)
      return { label, zone: 'inside', position, yaw: yawToward(position, target), pitch: Math.atan2(target.y - y, Math.hypot(target.x - x, target.z - z)) }
    }
    if (moss) artistStops.push(look('Natasha Carroll: moss', moss.clone().add(new THREE.Vector3(0.05, 0.1, -0.12)), moss.x - 0.62, moss.z + 0.66))
    if (hanging) artistStops.push(look('Orla Lynch: hanging work', hanging.clone().setY(eyeY - 0.06), hanging.x + 0.72, hanging.z + 0.62, eyeY - 0.06))
    artistStops.forEach((stop) => {
      addStop(stop)
      addSection(stop)
    })

    // circles at every section and on a grid around the room, without doubling up
    const spacing = Math.min(maxX - minX, maxZ - minZ) * 0.22
    const placed = []
    const placeCircle = (position, stop) => {
      if (placed.some((other) => Math.hypot(other.x - position.x, other.z - position.z) < spacing)) return
      placed.push(position)
      addHotspot(position, 'inside', stop)
    }
    placeCircle(entryPosition, entry)
    artistStops.forEach((stop) => placeCircle(stop.position, stop))
    ;[minX, (minX + maxX) / 2, maxX].forEach((x) => {
      ;[minZ, (minZ + maxZ) / 2, maxZ].forEach((z) => {
        const position = new THREE.Vector3(x, eyeY, z)
        placeCircle(position, addStop({ zone: 'inside', position }))
      })
    })
  }

  const onPhone = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600
  const loader = new GLTFLoader()
  loader.setMeshoptDecoder(MeshoptDecoder)
  loader.load(
    // a light copy of comh-exhibition.glb: the same rooms and names, compressed; phones get a lighter one still
    onPhone ? '/comh-exhibition-phone.glb' : '/comh-exhibition.small.glb',
    (gltf) => {
      const model = gltf.scene
      const bounds = new THREE.Box3().setFromObject(model)
      const size = bounds.getSize(new THREE.Vector3())
      const center = bounds.getCenter(new THREE.Vector3())
      const footprint = Math.max(size.x, size.z)

      if (!Number.isFinite(footprint) || footprint <= 0) {
        setStatus('This model has no measurable exhibition geometry.')
        return
      }

      const scale = 20 / footprint
      model.scale.setScalar(scale)
      model.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale)
      modelRoot.add(model)
      model.updateMatrixWorld(true)

      model.traverse((object) => {
        if (!object.isMesh) return
        const nodeName = object.name.replace(/[^a-z0-9]/gi, '')
        if (artworkDetails[nodeName]) artworkMeshes.push(object)
        if (artworkNodeNames.has(nodeName)) {
          if (portraitPlaneNames.has(nodeName)) object.translateY(0.08)
          const offsetArtworkMaterial = (material) => {
            const artworkMaterial = material.clone()
            artworkMaterial.polygonOffset = true
            artworkMaterial.polygonOffsetFactor = -2
            artworkMaterial.polygonOffsetUnits = -4
            artworkMaterial.emissive = new THREE.Color(0xffffff)
            artworkMaterial.emissiveIntensity = 0
            return artworkMaterial
          }
          object.material = Array.isArray(object.material)
            ? object.material.map(offsetArtworkMaterial)
            : offsetArtworkMaterial(object.material)
          object.renderOrder = 5
        }
        const materials = Array.isArray(object.material) ? object.material : [object.material]
        const isGroundMaterial = materials.some((material) => material.name === 'Material.038')
        if (isGroundMaterial) {
          if (!object.geometry.boundingBox) object.geometry.computeBoundingBox()
          const dimensions = object.geometry.boundingBox.getSize(new THREE.Vector3())
          const horizontalDimensions = [dimensions.x, dimensions.z].sort((a, b) => b - a)
          const isRoad = dimensions.y > 0.1 && horizontalDimensions[0] > horizontalDimensions[1] * 3
          const isWalkway = walkwayMeshNames.has(object.name) || walkwayMeshNames.has(object.geometry.name)

          if (isRoad) {
            const textureRoad = (material) => {
              const roadMaterial = material.clone()
              roadMaterial.color.set(0xffffff)
              roadMaterial.map = asphaltTexture
              roadMaterial.roughness = 0.96
              return roadMaterial
            }
            object.material = Array.isArray(object.material)
              ? object.material.map(textureRoad)
              : textureRoad(object.material)
          } else if (isWalkway) {
            const textureWalkway = (material) => {
              const walkwayMaterial = material.clone()
              walkwayMaterial.color.set(0xffffff)
              walkwayMaterial.map = pavementTexture
              walkwayMaterial.roughness = 0.94
              return walkwayMaterial
            }
            object.material = Array.isArray(object.material)
              ? object.material.map(textureWalkway)
              : textureWalkway(object.material)
          }
        }
        if (/^Realistic glass 2/.test(object.material?.name)) object.material = windowGlass
        walkableMeshes.push(object)
        object.castShadow = true
        object.receiveShadow = true
      })

      if (gltf.animations.length) {
        mixer = new THREE.AnimationMixer(model)
        gltf.animations.forEach((clip) => mixer.clipAction(clip).play())
      }

      const normalizedHeight = size.y * scale
      const normalizedDepth = size.z * scale
      eyeHeight = THREE.MathUtils.clamp(normalizedHeight * 0.38, 1.25, 1.72)
      moveSpeed = THREE.MathUtils.clamp(footprint * scale * 0.16, 2.4, 4.2)

      let galleryFloor = null
      const backWallArtworkBounds = new THREE.Box3()
      model.traverse((object) => {
        if (!object.isMesh) return
        const nodeName = object.name.replace(/[^a-z0-9]/gi, '')
        if (nodeName === 'Plane014') galleryFloor = object
        if (backWallArtworkNodeNames.has(nodeName)) backWallArtworkBounds.expandByObject(object)
      })
      if (galleryFloor && !backWallArtworkBounds.isEmpty()) {
        const floorBounds = new THREE.Box3().setFromObject(galleryFloor)
        let galleryShell = null
        model.traverse((object) => {
          if (object.name === 'node0') galleryShell = object
        })
        const shellBounds = galleryShell
          ? new THREE.Box3().setFromObject(galleryShell)
          : new THREE.Box3().setFromObject(model)
        galleryShellBounds = shellBounds.clone()
        galleryArtworkTarget = backWallArtworkBounds.getCenter(new THREE.Vector3())
        galleryEntryPosition = new THREE.Vector3(
          backWallArtworkBounds.max.x + 0.8,
          floorBounds.max.y + 0.56,
          galleryArtworkTarget.z,
        )
        galleryEntryYaw = Math.PI / 2

        const clearance = 0.75
        const minX = Math.max(shellBounds.min.x + clearance, galleryEntryPosition.x)
        const maxX = shellBounds.max.x - clearance
        const minZ = shellBounds.min.z + clearance
        const maxZ = shellBounds.max.z - clearance
        const width = maxX - minX
        const depth = maxZ - minZ
        if (width > 1 && depth > 1) {
          galleryEntryPosition.x = minX
          galleryEntryPosition.z = THREE.MathUtils.clamp(galleryEntryPosition.z, minZ, maxZ)
          const perimeter = 2 * (width + depth)
          const progress = galleryEntryPosition.z - minZ
          galleryRoute = { minX, maxX, minZ, maxZ, width, depth, perimeter, progress }
        }
      }

      camera.position.set(0, eyeHeight, normalizedDepth * 0.42)
      camera.rotation.order = 'YXZ'
      camera.rotation.set(pitch, yaw, 0)
      routeForward.set(-Math.sin(yaw), 0, -Math.cos(yaw)).normalize()
      routeLeft.set(routeForward.z, 0, -routeForward.x).normalize()
      streetTurnDistance = moveSpeed * 1.25
      buildStops()
      modelLoaded = true
      setStatus('Exhibition ready')
      if (enterButton) {
        enterButton.disabled = false
        enterButton.textContent = 'Enter exhibition'
      }
      // in the Comh window the visitor has already pressed Enter
      if (document.documentElement.classList.contains('is-walk')) enterWalkthrough()
    },
    (event) => {
      if (event.total) setStatus(`Loading exhibition ${Math.round((event.loaded / event.total) * 100)}%`)
    },
    (error) => {
      console.error('Could not load the Comh exhibition model:', error)
      setStatus('The exhibition model could not be loaded. Please check the GLB file.')
      if (enterButton) enterButton.textContent = 'Model unavailable'
    },
  )

  const animate = () => {
    requestAnimationFrame(animate)
    const currentTime = performance.now()
    const delta = Math.min((currentTime - previousFrameTime) / 1000, 0.05)
    previousFrameTime = currentTime
    if (mixer) mixer.update(delta)

    if (isWalking && modelLoaded) {
      if (scene.background !== exteriorSky) scene.background = exteriorSky
      if (movementProgress < 1) {
        movementProgress = Math.min(movementProgress + delta / movementDuration, 1)
        const easedProgress = movementProgress ** 3 * (movementProgress * (movementProgress * 6 - 15) + 10)
        camera.position.lerpVectors(movementStart, movementEnd, easedProgress)
        yaw = turnStartYaw + turnDeltaYaw * easedProgress
        pitch = pitchStart + pitchDelta * easedProgress
        if (movementProgress === 1) arrive()
      }
      if (touchLookPointer === null && movementProgress === 1 && Math.abs(yawSpeed) + Math.abs(pitchSpeed) > 0.002) {
        yaw += yawSpeed * delta
        pitch = THREE.MathUtils.clamp(pitch + pitchSpeed * delta, -1.1, 1.1)
        const slowing = Math.exp(-delta * 5)
        yawSpeed *= slowing
        pitchSpeed *= slowing
      }
      setLens(routeStage)
      camera.rotation.set(pitch, yaw, 0)
      camera.updateMatrixWorld()

      // floor circles in this zone, in reach, and not underfoot; none while moving
      const showHotspots = movementProgress === 1 && !isTransitioning
      hotspots.forEach((spot) => {
        const { zone, near, far } = spot.userData
        const distance = Math.hypot(spot.position.x - camera.position.x, spot.position.z - camera.position.z)
        spot.visible = showHotspots && zone === routeStage && distance > near && distance < far
      })
      placeStreetArrow(showHotspots)
      if (hoveredHotspot && !hoveredHotspot.visible) setHoveredHotspot(null)

      if (artworkHint) artworkHint.hidden = routeStage !== 'inside'
      updateArtworkTags()
    }

    renderer.render(scene, camera)
  }

  animate()
}
