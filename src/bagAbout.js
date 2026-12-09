import './bagAbout.css'

// The About page: what's in my bag. The camera has dived through the opening and looks down
// on the things lying on the lining (bagFloor3d.js); each one stands for part of the CV.

const LINKEDIN = 'https://www.linkedin.com/in/sadhbh-nealon-7a9035161'
const EMAIL = 'nealon.sadhbh@gmail.com'

const DETAILS = {
  about: {
    kicker: 'Notebook',
    title: 'About me',
    body: `
      <p>Designer and creative technologist with a background in product design and R&amp;D
      engineering.</p>
      <p>I create interactive 3D, spatial and web-based experiences that connect physical objects
      and digital systems, drawing on engineering, design and storytelling to explore new ways of
      navigating information and environments.</p>
      <p class="bag-note__meta">Irish designer</p>`
  },
  tools: {
    kicker: 'Laptop stickers',
    title: 'Tools',
    body: `
      <dl class="bag-note__groups">
        <div><dt>3D &amp; CAD</dt><dd>SolidWorks, Blender, GLTF</dd></div>
        <div><dt>Web &amp; Interactive</dt><dd>Three.js, JavaScript, HTML/CSS</dd></div>
        <div><dt>Design</dt><dd>Figma, Illustrator, InDesign, Photoshop, Premiere Pro</dd></div>
      </dl>`
  },
  experience: {
    kicker: '',
    title: 'All the hats I wear',
    body: `
      <dl class="bag-note__groups">
        <div><dt>AI Operations &amp; Customer Support</dt><dd>Linda AI · Nov 2026 – Present</dd></div>
      </dl>
      <ul>
        <li>Deliver onboarding and training sessions for dental practices adopting AI reception software.</li>
        <li>Document recurring user questions and workflow friction points, translating onboarding
        insights into UI/UX recommendations and prototype concepts.</li>
      </ul>
      <dl class="bag-note__groups">
        <div><dt>R&amp;D Junior Design Engineer</dt><dd>SubZero Engineering · Aug – Sep 2025</dd></div>
      </dl>
      <ul>
        <li>Automated the SolidWorks-to-Fishbowl ERP workflow using Excel.</li>
        <li>Developed modular product systems for data-centre cooling.</li>
      </ul>
      <dl class="bag-note__groups">
        <div><dt>Product Designer</dt><dd>Choice Stores · Apr – Jul 2025</dd></div>
      </dl>
      <ul>
        <li>Created mockups to help management choose graphics and signage.</li>
        <li>Designed retail graphics, signage and branding for a new store launch.</li>
      </ul>
      <p><a class="bag-note__link" href="${LINKEDIN}" target="_blank" rel="noopener">Full history on LinkedIn ↗</a></p>`
  },
  ncad: {
    kicker: 'Student card',
    title: 'CEAD Drawing & Visual Investigation',
    sub: 'National College of Art & Design · 2024 – 2025'
  },
  ddi: {
    kicker: 'Student card',
    title: 'QQI Graphic Design',
    sub: 'Dublin Design Institute · 2022 – 2023'
  },
  maynooth: {
    kicker: 'Student card',
    title: 'BSc Product Design, Marketing & Innovation',
    sub: 'Maynooth University · 2017 – 2021'
  },
  // set like a perfume box: Sì in the middle, what I bring in gold, my name below
  skills: {
    kicker: '',
    title: 'Sì',
    body: `
      <p class="bag-box__tag">what I bring</p>
      <p class="bag-box__notes">Interactive experiences · Spatial design · Physical-digital systems ·
      Prototyping · CAD modelling · Rendering · Visual communication · User-centred design</p>
      <p class="bag-box__maker">Sadhbh Nealon</p>`
  },
  contact: {
    kicker: 'Business card',
    title: 'Get in contact',
    body: `
      <ul class="bag-note__contact">
        <li>
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5.5" width="18" height="13" rx="1.5"/><path d="M3.5 6.5 12 13l8.5-6.5"/></svg>
          <a href="mailto:${EMAIL}">${EMAIL}</a>
        </li>
        <li>
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 10.5V17M8 7.4v.1M11.5 17v-6.5M11.5 13.2c0-1.6 1-2.7 2.5-2.7s2.5 1 2.5 2.8V17"/></svg>
          <a href="${LINKEDIN}" target="_blank" rel="noopener">linkedin.com/in/sadhbh-nealon</a>
        </li>
      </ul>
      <p class="bag-note__meta">Ireland · Open to relocation</p>`
  }
}

// The main material of each thing, used as its note's background.
const MATERIAL = {
  about: 'cloth', experience: 'ripstop', tools: 'aluminium', skills: 'box', contact: 'business',
  ncad: 'card', ddi: 'card', maynooth: 'card'
}

// The band colour printed on each student card (bagFloor3d.js studentCards).
const SCHOOL_COLOUR = { maynooth: '#3f5f7f', ddi: '#8a4a5c', ncad: '#2f6a55' }

const KEYS_IN_ORDER = [
  'about', 'experience', 'music',
  'ncad', 'ddi', 'maynooth', 'tools', 'skills', 'contact'
]

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

export function createAbout({ onBack } = {}) {
  const section = document.createElement('section')
  section.className = 'bag-about'
  section.id = 'about'
  section.setAttribute('aria-labelledby', 'bag-about-title')

  section.innerHTML = `
    <header class="bag-floor__header">
      <button class="bag-about__back" type="button" data-back-to-bag aria-label="Back to the bag">←</button>
      <div class="bag-floor__heading">
        <h2 class="bag-floor__title" id="bag-about-title" tabindex="-1">What’s in my bag</h2>
        <p class="bag-floor__eyebrow">About me</p>
      </div>
    </header>

    <div class="bag-floor" data-floor>
      <svg class="bag-floor__lines" aria-hidden="true"></svg>
      <div class="bag-floor__labels" role="list" aria-label="Things in my bag"></div>
    </div>

    <div class="bag-now-playing" hidden>
      <div class="bag-now-playing__player"></div>
      <button class="bag-now-playing__close" type="button" aria-label="Close the player">×</button>
    </div>


    <p class="bag-rummage" hidden>
      <span class="bag-rummage__line1">Pack it your way?</span>
      <span class="bag-rummage__line2">Move things around · click for a closer look</span>
    </p>
  `

  const layer = document.createElement('div')
  layer.className = 'bag-note-layer'
  layer.hidden = true
  layer.innerHTML = `
    <div class="bag-note" role="dialog" aria-modal="true" aria-labelledby="bag-note-title" tabindex="-1">
      <button class="bag-note__close" type="button" aria-label="Put it back">×</button>
      <p class="bag-note__kicker"></p>
      <h3 class="bag-note__title" id="bag-note-title"></h3>
      <p class="bag-note__sub"></p>
      <div class="bag-note__body"></div>
    </div>`
  // Outside the section: the section is transformed while it fades in, which would trap a
  // fixed overlay inside it.
  document.body.append(layer)

  const floor = section.querySelector('[data-floor]')
  const lines = section.querySelector('.bag-floor__lines')
  const labelList = section.querySelector('.bag-floor__labels')
  const note = layer.querySelector('.bag-note')
  const labelFor = {}
  const lineFor = {}
  let lastOpener = null

  // MUSIC: the earbuds open a Spotify player for the song (Spotify's own embed, so nothing is
  // hosted here). The API loads on the first click only.
  const SONG = 'spotify:track:5AvrkGFKSu7Hj66y7BPiBE'
  let player = null
  let playerLoading = null
  const loadPlayer = () => {
    playerLoading ??= new Promise((resolve) => {
      window.onSpotifyIframeApiReady = (api) => {
        const holder = document.createElement('div')
        nowPlaying.querySelector('.bag-now-playing__player').append(holder)
        api.createController(holder, { uri: SONG, width: '100%', height: 80 }, (controller) => {
          player = controller
          resolve(controller)
        })
      }
      const script = document.createElement('script')
      script.src = 'https://open.spotify.com/embed/iframe-api/v1'
      script.async = true
      document.head.append(script)
    })
    return playerLoading
  }
  const nowPlaying = section.querySelector('.bag-now-playing')
  document.body.append(nowPlaying)
  // Pinned to the screen corner, so outside the transformed section like the note layer.
  const rummage = section.querySelector('.bag-rummage')
  document.body.append(rummage)
  // ADAPTABILITY: rearranging the bag is the point. Once a few things have been moved, the
  // prompt names it: adaptable.
  const ADAPT_AFTER = 3
  const movedThings = new Set()
  let adapted = false
  const noticeMove = (thing) => {
    movedThings.add(thing)
    if (adapted || movedThings.size < ADAPT_AFTER) return
    adapted = true
    rummage.classList.add('is-changing')
    setTimeout(() => {
      // one word: the visitor has just shown it, so it only needs naming (the hint stays under it)
      rummage.querySelector('.bag-rummage__line1').textContent = 'Adaptable.'
      rummage.classList.remove('is-changing')
      rummage.classList.add('is-adapted')
    }, 350)
  }

  const toggleSong = () => {
    if (!nowPlaying.hidden) {
      player?.pause()
      nowPlaying.hidden = true
      return
    }
    nowPlaying.hidden = false
    loadPlayer().then((controller) => controller.play())
  }
  nowPlaying.querySelector('.bag-now-playing__close').addEventListener('click', toggleSong)

  function openDetail(key, opener) {
    if (key === 'music') {
      toggleSong()
      return
    }
    const detail = DETAILS[key]
    if (!detail) return
    const kicker = note.querySelector('.bag-note__kicker')
    kicker.textContent = detail.kicker || ''
    kicker.hidden = !detail.kicker
    note.querySelector('.bag-note__title').textContent = detail.title
    const sub = note.querySelector('.bag-note__sub')
    sub.textContent = detail.sub || ''
    sub.hidden = !detail.sub
    note.querySelector('.bag-note__body').innerHTML = detail.body || ''
    // each note is made of the thing it came from
    note.dataset.material = MATERIAL[key] || ''
    // student cards take their school's colour, as printed on the card
    if (SCHOOL_COLOUR[key]) note.style.setProperty('--school', SCHOOL_COLOUR[key])
    else note.style.removeProperty('--school')
    // only a keyboard opener gets focus back; after a click nothing should pop up on close
    lastOpener = opener ?? null
    layer.hidden = false
    requestAnimationFrame(() => layer.classList.add('is-open'))
    note.focus()
  }

  function closeDetail() {
    if (layer.hidden) return
    layer.classList.remove('is-open')
    layer.hidden = true
    lastOpener?.focus({ preventScroll: true })
  }

  const backToBag = () => {
    closeDetail()
    onBack?.()
  }

  layer.addEventListener('click', (event) => {
    if (event.target.closest('[data-back-to-bag]')) {
      event.preventDefault()
      backToBag()
      return
    }
    if (event.target === layer || event.target.closest('.bag-note__close')) closeDetail()
  })
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeDetail()
  })

  section.addEventListener('click', (event) => {
    if (event.target.closest('[data-back-to-bag]')) {
      event.preventDefault()
      backToBag()
      return
    }
    const opener = event.target.closest('[data-detail]')
    if (opener) openDetail(opener.dataset.detail, opener)
  })

  // NAMES: a hidden button per thing, the keyboard and screen-reader way in. Each shows
  // beside its thing only while it has keyboard focus.
  function buildLabels(notes) {
    KEYS_IN_ORDER.forEach((key) => {
      const label = document.createElement('button')
      label.type = 'button'
      label.className = 'bag-label'
      label.dataset.detail = key
      label.setAttribute('role', 'listitem')
      label.textContent = notes[key]
      labelList.append(label)
      labelFor[key] = label
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
      lines.append(path)
      lineFor[key] = path
    })
  }

  const labels = {
    place(positions, { width, height, settled }) {
      floor.classList.toggle('is-settled', settled)
      lines.setAttribute('viewBox', `0 0 ${width} ${height}`)
      const cx = width / 2
      const cy = height / 2
      positions.forEach(({ detail, x, y }) => {
        const label = labelFor[detail]
        if (!label) return
        // Push the note out from the middle of the floor, so it sits beside its thing.
        let dx = x - cx
        let dy = y - cy
        const length = Math.hypot(dx, dy) || 1
        dx /= length
        dy /= length
        const reach = Math.min(90, width * 0.07) + 18
        const half = label.offsetWidth / 2
        const lx = clamp(x + dx * reach, half + 6, width - half - 6)
        const ly = clamp(y + dy * reach * 0.75, 16, height - 16)
        label.style.transform = `translate(${lx}px, ${ly}px) translate(-50%, -50%) rotate(${(dx * -3).toFixed(2)}deg)`
        // a slightly bowed pencil line from the note to the thing
        const sx = lx - dx * half * 0.8
        const sy = ly - dy * 12
        const mx = (sx + x) / 2 - dy * 14
        const my = (sy + y) / 2 + dx * 14
        lineFor[detail].setAttribute('d', `M${sx.toFixed(1)} ${sy.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`)
      })
    },
    highlight(detail) {
      Object.entries(labelFor).forEach(([key, label]) => label.classList.toggle('is-lit', key === detail))
      Object.entries(lineFor).forEach(([key, path]) => path.classList.toggle('is-lit', key === detail))
    }
  }

  section.addEventListener('mouseover', (event) => {
    const label = event.target.closest('.bag-label')
    if (label) labels.highlight(label.dataset.detail)
  })
  section.addEventListener('mouseout', (event) => {
    if (event.target.closest('.bag-label')) labels.highlight(null)
  })

  // The 3D scene draws its printed text with the web fonts, so it waits for them.
  let scene = null
  let wantActive = false
  let pendingLeather = null
  let dropped = false
  const fonts = ['700 40px Caveat', '800 40px "Bricolage Grotesque"', '500 20px "DM Sans"', '700 20px "DM Sans"']
  Promise.all(fonts.map((font) => document.fonts.load(font)))
    .catch(() => {})
    .then(() => import('./bagFloor3d.js'))
    .then(({ createFloorScene }) => {
      scene = createFloorScene(floor, {
        labels,
        onSelect: (key) => openDetail(key),
        onMove: noticeMove
      })
      buildLabels(scene.notes)
      if (pendingLeather) scene.setLeather(pendingLeather)
      if (wantActive) scene.setActive(true)
      if (dropped) scene.dropIn()
    })

  return {
    element: section,
    // How far the About page has faded in, from the scroll story.
    setVisibility(amount) {
      wantActive = amount > 0.001
      // leaving the bag stops the music
      if (amount < 0.5 && !nowPlaying.hidden) toggleSong()
      rummage.hidden = amount < 0.5
      scene?.setActive(wantActive)
      if (amount > 0.5 && !dropped) {
        dropped = true
        scene?.dropIn()
      }
    },
    // The bag's leather material, to line the floor with.
    setFloorLeather(material) {
      pendingLeather = material
      scene?.setLeather(material)
    },
    closeDetail
  }
}
