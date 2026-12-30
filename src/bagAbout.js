import './bagAbout.css'

// The About page: what's in my bag. The camera has dived through the opening and looks down
// on the things lying on the lining (bagFloor3d.js); each one stands for part of the CV.

const LINKEDIN = 'https://www.linkedin.com/in/sadhbh-nealon-7a9035161'
const EMAIL = 'nealon.sadhbh@gmail.com'

// One shelf of apps on the laptop's screen: [letters, name, tile colour, letter colour].
const appGroup = (name, apps) => `
  <section>
    <h4>${name}</h4>
    <ul>${apps.map(([letters, app, tile, ink = '#fff']) => `
      <li><span aria-hidden="true" style="background:${tile};color:${ink}">${letters}</span>${app}</li>`).join('')}
    </ul>
  </section>`

const DETAILS = {
  about: {
    kicker: '',
    title: 'About me',
    body: `
      <p class="bag-note__lead">I’m a <em>painter</em> who learned engineering, and a
      <em>designer</em> who builds with AI.</p>
      <ul class="bag-prints">
        <li class="is-paint"><a href="/?project=art"><img src="/about/paint.jpg" alt="Jude, an oil portrait">
          <b>I paint</b> <span>Jude, oil on canvas</span></a></li>
        <li class="is-worlds"><a href="/?project=comh"><img src="/about/worlds.jpg" alt="The Comh gallery, modelled in Blender">
          <b>I build worlds</b> <span>Comh, an exhibition you can walk through online</span></a></li>
        <li class="is-bag"><a href="/" data-back-to-bag><img src="/about/bag.jpg" alt="The 3D handbag with its charms">
          <b>I make the familiar strange</b> <span>My portfolio is a handbag</span></a></li>
        <li class="is-made"><a href="/?project=emrld"><img src="/about/made.jpg" alt="EMRLD's engineering drawings in a printed booklet">
          <b>I make things work</b> <span>Technical drawings for EMRLD, a composter</span></a></li>
      </ul>
      <p class="bag-note__close-line"><b>I make sense of things</b> R&amp;D designer and
      communicator. I’ve worked on cooling for data centres and taught design graphics. Now I help
      dental teams feel at home with AI.</p>`
  },
  tools: {
    kicker: 'Laptop',
    title: 'Tools',
    body: `
      <div class="bag-menubar" aria-hidden="true"><b>Sadhbh Nealon</b><span>File</span><span>Edit</span><span>View</span><time></time></div>
      <div class="bag-apps">
        ${appGroup('3D &amp; CAD', [['SW', 'SolidWorks', '#d5261d'], ['Bl', 'Blender', '#e87d0d'], ['gl', 'GLTF', '#5c9a2e']])}
        ${appGroup('Web &amp; Interactive', [['3', 'Three.js', '#1b1b1d'], ['Py', 'Python', '#306998', '#ffd43b'], ['&lt;/&gt;', 'HTML/CSS', '#e4572e']])}
        ${appGroup('Design', [['Fi', 'Figma', '#8b5cf6'], ['Ai', 'Illustrator', '#330000', '#ff9a00'], ['Id', 'InDesign', '#49021f', '#ff3366'], ['Ps', 'Photoshop', '#001e36', '#31a8ff'], ['Pr', 'Premiere Pro', '#1c0a3a', '#b48cff']])}
      </div>`
  },
  experience: {
    kicker: '',
    title: 'All the hats I wear',
    body: `
      <dl class="bag-note__groups">
        <div><dt>AI Operations &amp; Customer Support</dt><dd>Linda AI · Nov 2026 – Present</dd></div>
      </dl>
      <ul>
        <li>I train dental teams to use their new AI receptionist.</li>
        <li>I note where people get stuck, then sketch and prototype ways to fix it.</li>
      </ul>
      <dl class="bag-note__groups">
        <div><dt>R&amp;D Junior Design Engineer</dt><dd>SubZero Engineering · Aug – Sep 2025</dd></div>
      </dl>
      <ul>
        <li>Designed modular cooling products for data centres.</li>
        <li>Automated the handover from SolidWorks to the stock system (Fishbowl), using Excel.</li>
      </ul>
      <dl class="bag-note__groups">
        <div><dt>Product Designer</dt><dd>Choice Stores · Apr – Jul 2025</dd></div>
      </dl>
      <ul>
        <li>Designed the graphics, signage and branding for a new store opening.</li>
        <li>Mocked up the options so management could see them before choosing.</li>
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
  // set like a perfume box: N°5 at the top, what I bring as its scent notes, my name below
  skills: {
    kicker: '',
    title: 'N°5',
    body: `
      <p class="bag-box__tag">My fragrance</p>
      <dl class="bag-box__notes">
        <div><dt>Top notes</dt><dd>Interactive experiences, spatial design, visual communication</dd></div>
        <div><dt>Heart notes</dt><dd>Physical-digital systems, prototyping, rendering</dd></div>
        <div><dt>Base notes</dt><dd>User-centred design, CAD modelling</dd></div>
      </dl>
      <p class="bag-box__maker">Sadhbh Nealon</p>`
  },
  // a printed card: who on the left, how to get in touch on the right
  contact: {
    kicker: 'Business card',
    title: 'Sadhbh Nealon',
    sub: 'Creative Technologist',
    body: `
      <p class="bag-card__where">Ireland · Open to relocation</p>
      <ul class="bag-card__details">
        <li><a href="mailto:${EMAIL}">${EMAIL}</a></li>
        <li><a href="${LINKEDIN}" target="_blank" rel="noopener">linkedin.com/in/sadhbh-nealon</a></li>
        <li><a href="/Sadhbh-Nealon-CV.pdf" download="Sadhbh Nealon CV.pdf">Download CV ↓</a></li>
      </ul>`
  }
}

// The main material of each thing, used as its note's background.
const MATERIAL = {
  about: 'cloth', experience: 'ripstop', tools: 'aluminium', skills: 'box', contact: 'business',
  ncad: 'card', ddi: 'card', maynooth: 'card'
}

// The things that open up, by their name in the 3D scene.
const OPENS = { about: 'notebook', tools: 'laptop' }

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
      </div>
    </header>

    <div class="bag-floor" data-floor>
      <svg class="bag-floor__lines" aria-hidden="true"></svg>
      <div class="bag-floor__labels" role="list" aria-label="Things in my bag"></div>
    </div>

    <div class="bag-now-playing" hidden role="group" aria-label="Blood Orange, Vivid Light">
      <div class="bag-now-playing__player" aria-hidden="true"></div>
      <div class="bag-now-playing__controls">
        <button class="bag-now-playing__btn" type="button" data-song="restart" aria-label="Back to the start"><svg viewBox="0 0 24 24"><path d="M6 5h2.5v14H6zM19 5v14L9 12z"/></svg></button>
        <button class="bag-now-playing__play" type="button" data-song="toggle" aria-label="Play"><span></span></button>
        <button class="bag-now-playing__btn" type="button" aria-label="Next" disabled><svg viewBox="0 0 24 24"><path d="M15.5 5H18v14h-2.5zM5 5v14l10-7z"/></svg></button>
        <button class="bag-now-playing__btn bag-now-playing__repeat" type="button" data-song="repeat" aria-label="Repeat" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12"/><path d="M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/></svg></button>
      </div>
      <div class="bag-now-playing__progress">
        <span class="bag-now-playing__time" data-time="now">0:00</span>
        <div class="bag-now-playing__bar" data-song="seek" role="slider" aria-label="Song position" tabindex="0" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span></span></div>
        <span class="bag-now-playing__time" data-time="total">0:00</span>
      </div>
      <button class="bag-now-playing__close" type="button" aria-label="Close the player">×</button>
    </div>


    <p class="bag-rummage" hidden>
      <span class="bag-rummage__line1">Perfect fit?</span>
      <span class="bag-rummage__line2"><span>Drag to rearrange</span><span>${matchMedia('(hover: none)').matches ? 'Tap' : 'Click'} to inspect</span></span>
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
  let scene = null
  const calm = matchMedia('(prefers-reduced-motion: reduce)')

  // MUSIC: the earbuds open a small player bar. The sound comes from the label's YouTube upload
  // (nothing is hosted here); its video stays out of sight and the bar drives it.
  const SONG_ID = 'ggN4SRDDOr4'
  const nowPlaying = section.querySelector('.bag-now-playing')
  document.body.append(nowPlaying)
  // Pinned to the screen corner, so outside the transformed section like the note layer.
  const rummage = section.querySelector('.bag-rummage')
  document.body.append(rummage)
  // FIT: rearranging the bag is the point. Once a few things have been moved, the prompt
  // answers its own question: fits in, stands out.
  const ADAPT_AFTER = 3
  const movedThings = new Set()
  let adapted = false
  const noticeMove = (thing) => {
    movedThings.add(thing)
    if (adapted || movedThings.size < ADAPT_AFTER) return
    adapted = true
    rummage.classList.add('is-changing')
    setTimeout(() => {
      // the visitor has just made the bag their own, so it only needs naming. The type plays it
      // out: "Fits in." quiet and upright, "Stands out." in italic. They've been dragging and
      // clicking already, so the instructions under it go.
      rummage.querySelector('.bag-rummage__line1').innerHTML =
        '<span class="bag-rummage__fit">Fits in.</span> <span class="bag-rummage__out">Stands out.</span>'
      rummage.querySelector('.bag-rummage__line2').hidden = true
      rummage.classList.remove('is-changing')
      rummage.classList.add('is-adapted')
    }, 350)
  }

  let yt = null
  let ytLoading = null
  let repeat = false
  let ticker = 0
  const clock = (sec) => {
    const t = Math.max(0, Math.floor(sec || 0))
    return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`
  }
  const playButton = nowPlaying.querySelector('[data-song="toggle"]')
  const bar = nowPlaying.querySelector('.bag-now-playing__bar')
  const showTime = () => {
    if (!yt?.getDuration) return
    const total = yt.getDuration() || 0
    const now = yt.getCurrentTime() || 0
    const pct = total ? (now / total) * 100 : 0
    bar.firstElementChild.style.width = `${pct}%`
    bar.setAttribute('aria-valuenow', Math.round(pct))
    nowPlaying.querySelector('[data-time="now"]').textContent = clock(now)
    nowPlaying.querySelector('[data-time="total"]').textContent = clock(total)
  }
  const showState = (playing) => {
    playButton.classList.toggle('is-playing', playing)
    playButton.setAttribute('aria-label', playing ? 'Pause' : 'Play')
    clearInterval(ticker)
    if (playing) ticker = setInterval(showTime, 250)
    showTime()
  }
  const loadYouTube = () => {
    ytLoading ??= new Promise((resolve) => {
      const holder = document.createElement('div')
      nowPlaying.querySelector('.bag-now-playing__player').append(holder)
      const make = () => {
        const player = new window.YT.Player(holder, {
          videoId: SONG_ID,
          host: 'https://www.youtube-nocookie.com',
          playerVars: { autoplay: 1, controls: 0, playsinline: 1, rel: 0 },
          events: {
            onReady: () => {
              yt = player
              resolve(player)
            },
            onStateChange: (event) => {
              const { PLAYING, ENDED } = window.YT.PlayerState
              if (event.data === ENDED && repeat) {
                player.seekTo(0, true)
                player.playVideo()
                return
              }
              showState(event.data === PLAYING)
            },
          },
        })
      }
      if (window.YT?.Player) return make()
      window.onYouTubeIframeAPIReady = make
      const script = document.createElement('script')
      script.src = 'https://www.youtube.com/iframe_api'
      document.head.append(script)
    })
    return ytLoading
  }
  const toggleSong = () => {
    if (!nowPlaying.hidden) {
      yt?.pauseVideo()
      nowPlaying.hidden = true
      return
    }
    nowPlaying.hidden = false
    loadYouTube().then((player) => player.playVideo())
  }
  nowPlaying.addEventListener('click', (event) => {
    const control = event.target.closest('[data-song]')
    if (!control || !yt) return
    const action = control.dataset.song
    if (action === 'toggle') {
      if (yt.getPlayerState() === window.YT.PlayerState.PLAYING) yt.pauseVideo()
      else yt.playVideo()
    } else if (action === 'restart') {
      yt.seekTo(0, true)
      showTime()
    } else if (action === 'repeat') {
      repeat = !repeat
      control.setAttribute('aria-pressed', String(repeat))
    } else if (action === 'seek') {
      const box = bar.getBoundingClientRect()
      yt.seekTo(((event.clientX - box.left) / box.width) * yt.getDuration(), true)
      showTime()
    }
  })
  bar.addEventListener('keydown', (event) => {
    if (!yt || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return
    yt.seekTo(yt.getCurrentTime() + (event.key === 'ArrowRight' ? 5 : -5), true)
    showTime()
  })
  nowPlaying.querySelector('.bag-now-playing__close').addEventListener('click', toggleSong)

  // OUT OF THE BAG: the business card slides up out of the bag's opening, tilts as it comes free,
  // then comes forward and settles. mouth is where the opening is on the screen. The part still
  // in the bag is clipped off along the opening.
  let rising = []
  function riseFrom(mouth) {
    const box = note.getBoundingClientRect()
    const scale = Math.min(0.62, (mouth.width * 0.62) / note.offsetWidth)
    const height = note.offsetHeight * scale
    const x = mouth.x - (box.left + box.width / 2)
    const y = mouth.y - (box.top + box.height / 2) // the card's middle on the opening
    const OUT = 0.86 // how much of the card shows before it leaves the bag
    const pose = (shown, turn) => `translate(${x}px, ${y + height * (0.5 - shown)}px) rotate(${turn}deg) scale(${scale})`
    const clip = (shown) => `inset(-80px -80px ${(1 - shown) * 100}% -80px)`
    const timing = { duration: calm.matches ? 800 : 1250, fill: 'backwards' }
    const free = 0.5
    rising = [
      note.animate([
        { transform: pose(0, 0), clipPath: clip(0), easing: 'cubic-bezier(.3, 0, .3, 1)' },
        { transform: pose(OUT, 0), clipPath: clip(OUT), offset: free, easing: 'cubic-bezier(.45, 0, .2, 1)' },
        { transform: `translate(${x * 0.6}px, ${(y - height * 0.36) * 0.6}px) rotate(-4deg) scale(${scale + (1 - scale) * 0.4})`, clipPath: 'inset(-80px)', offset: 0.68, easing: 'cubic-bezier(.2, .6, .2, 1)' },
        { transform: 'none', clipPath: 'inset(-80px)' }
      ], timing),
      // the bag stays bright and sharp until the card is out of it
      layer.animate([
        { opacity: 1, backgroundColor: 'rgba(12,7,5,0)', backdropFilter: 'blur(0px)' },
        { opacity: 1, backgroundColor: 'rgba(12,7,5,0)', backdropFilter: 'blur(0px)', offset: free },
        { opacity: 1, backgroundColor: 'rgba(12,7,5,.55)', backdropFilter: 'blur(3px)' }
      ], timing)
    ]
  }

  function openDetail(key, opener, mouth) {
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
    // the notebook and the laptop open where they lie, and this is written on what's inside
    const opened = OPENS[key] && scene?.open(OPENS[key], { calm: calm.matches })
    if (!opened) scene?.close({ calm: calm.matches })
    layer.classList.toggle('is-inside', !!opened)
    layer.classList.remove('is-ready')
    document.body.classList.toggle('bag-inside-thing', !!opened)
    note.removeAttribute('style')
    const clockFace = note.querySelector('.bag-menubar time')
    if (clockFace) clockFace.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    // student cards take their school's colour, as printed on the card
    if (SCHOOL_COLOUR[key]) note.style.setProperty('--school', SCHOOL_COLOUR[key])
    else note.style.removeProperty('--school')
    // only a keyboard opener gets focus back; after a click nothing should pop up on close
    lastOpener = opener ?? null
    rising.forEach((animation) => animation.cancel())
    rising = []
    layer.hidden = false
    note.scrollTop = 0
    if (mouth) {
      layer.classList.add('is-open')
      riseFrom(mouth)
    } else requestAnimationFrame(() => layer.classList.add('is-open'))
    note.focus({ preventScroll: true })
  }

  function closeDetail() {
    if (layer.hidden) return
    layer.classList.remove('is-open', 'is-inside', 'is-ready')
    layer.hidden = true
    note.removeAttribute('style')
    document.body.classList.remove('bag-inside-thing')
    scene?.close({ calm: calm.matches })
    lastOpener?.focus({ preventScroll: true })
  }

  // The page or screen's place on the display. The writing is set at one size and scaled to it,
  // and appears once the thing has finished opening.
  function placeOnFace({ x, y, width, height, narrow, ready }) {
    if (!layer.classList.contains('is-inside')) return
    const size = narrow ? 350 : 960
    const scale = width / size
    note.style.width = `${size}px`
    note.style.height = `${height / scale}px`
    note.style.transform = `translate(${x}px, ${y}px) scale(${scale})`
    layer.classList.toggle('is-narrow', narrow)
    layer.classList.toggle('is-ready', ready)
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
    // a project opens over the bag, without loading a new page, so the music isn't cut off
    const project = event.target.closest('a[href^="/?project="]')
    if (project && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey) {
      event.preventDefault()
      backToBag()
      window.dispatchEvent(new CustomEvent('bagfolio:project', { detail: project.getAttribute('href') }))
      return
    }
    if (!event.target.closest('.bag-note') || event.target.closest('.bag-note__close')) closeDetail()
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
        onMove: noticeMove,
        onFace: placeOnFace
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
      // the music plays on when the visitor leaves the bag; the player is how it's stopped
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
    openDetail,
    closeDetail
  }
}
