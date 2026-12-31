import './bagAbout.css'
import { createIntro } from './intro.js'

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
  cards: {
    kicker: 'Student cards',
    title: 'Education',
    body: `
      <ul>
        <li>CEAD Drawing &amp; Visual Investigation, National College of Art &amp; Design, 2024 – 2025</li>
        <li>QQI Graphic Design, Dublin Design Institute, 2022 – 2023</li>
        <li>BSc Product Design, Marketing &amp; Innovation, Maynooth University, 2017 – 2021</li>
      </ul>`
  },
  // set like a perfume box: N°1 at the top, what I bring as its scent notes, my name below
  skills: {
    kicker: '',
    title: 'N°1',
    body: `
      <p class="bag-box__tag">My fragrance</p>
      <dl class="bag-box__notes">
        <div><dt>Top notes</dt><dd>Interactive experiences <i>·</i> Spatial design<br>Visual communication</dd></div>
        <div><dt>Heart notes</dt><dd>Physical-digital systems <i>·</i> Prototyping<br>Rendering</dd></div>
        <div><dt>Base notes</dt><dd>User-centred design <i>·</i> CAD modelling</dd></div>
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
        <li><a href="mailto:${EMAIL}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="4.5" width="20" height="15" rx="2"/><path d="m2.8 6 9.2 7.5L21.2 6"/></svg><span>${EMAIL}</span></a></li>
        <li><a href="${LINKEDIN}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="4"/><path stroke-width="2.4" d="M7.4 10.6v6.2M7.4 7.2v.1M11.6 16.8v-6.2M11.6 13.4c0-3.6 5.2-3.9 5.2-.2v3.6"/></svg><span>linkedin.com/in/sadhbh-nealon</span></a></li>
        <li><a href="/Sadhbh-Nealon-CV.pdf" download="Sadhbh Nealon CV.pdf"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 2h8.8L19.5 7.2V20a2 2 0 0 1-2 2h-12a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM14 2.2V7.5h5.3"/></svg><span>Download CV ↓</span></a></li>
      </ul>`
  }
}

// The main material of each thing, used as its note's background.
const MATERIAL = {
  about: 'cloth', experience: 'ripstop', tools: 'aluminium', skills: 'box', contact: 'business',
  cards: 'card'
}

// The things that open up, by their name in the 3D scene.
const OPENS = {
  about: 'notebook', tools: 'laptop', experience: 'cap', skills: 'perfume',
  cards: 'cards'
}
// The three student cards open together.
const TOGETHER = { ncad: 'cards', ddi: 'cards', maynooth: 'cards' }

const KEYS_IN_ORDER = [
  'about', 'experience', 'music',
  'ncad', 'ddi', 'maynooth', 'tools', 'skills', 'contact'
]

// With one thing open, scrolling, swiping or the arrows go on to the next. Only the things with
// something to read: the earbuds just play music.
const STEPS = ['tools', 'about', 'experience', 'skills', 'cards', 'contact']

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
      <button class="bag-autoplay" type="button" ><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5l12 7-12 7z"/></svg>About Me Tour</button>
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

  const stepper = document.createElement('div')
  stepper.className = 'bag-stepper'
  stepper.hidden = true
  stepper.setAttribute('role', 'group')
  stepper.setAttribute('aria-label', 'Things in my bag')
  stepper.innerHTML = `
    <button type="button" data-step="-1" aria-label="Previous thing">←</button>
    <span aria-live="polite"></span>
    <button type="button" data-step="1" aria-label="Next thing">→</button>`
  // one way out, always in the same corner, whichever thing is open
  const away = document.createElement('button')
  away.type = 'button'
  away.className = 'bag-away'
  away.setAttribute('aria-label', 'Put it back')
  away.textContent = '×'
  document.body.append(stepper, away)
  away.addEventListener('click', () => putAway())

  const floor = section.querySelector('[data-floor]')
  const lines = section.querySelector('.bag-floor__lines')
  const labelList = section.querySelector('.bag-floor__labels')
  const note = layer.querySelector('.bag-note')
  const labelFor = {}
  const lineFor = {}
  let lastOpener = null
  let wantActive = false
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
      if (!adapted) return // they've left meanwhile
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

  // the bag is as it was the next time it's opened
  const asked = rummage.querySelector('.bag-rummage__line1').innerHTML
  const askAgain = () => {
    movedThings.clear()
    adapted = false
    rummage.querySelector('.bag-rummage__line1').innerHTML = asked
    rummage.querySelector('.bag-rummage__line2').hidden = false
    rummage.classList.remove('is-changing', 'is-adapted')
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
  let noSong = false // closed while the earbuds were still going in, so it isn't started again
  const toggleSong = ({ atOnce = false } = {}) => {
    if (!nowPlaying.hidden) {
      yt?.pauseVideo()
      nowPlaying.hidden = true
      noSong = document.body.classList.contains('bag-listening')
      scene?.putBack('earbuds', { atOnce })
      return
    }
    nowPlaying.hidden = false
    // it may have been closed again while it was loading
    loadYouTube().then((player) => nowPlaying.hidden ? player.pauseVideo() : player.playVideo())
  }
  nowPlaying.addEventListener('click', (event) => {
    const control = event.target.closest('[data-song]')
    if (!control || !yt) return
    const action = control.dataset.song
    if (action === 'toggle') {
      const { PLAYING, BUFFERING } = window.YT.PlayerState
      if ([PLAYING, BUFFERING].includes(yt.getPlayerState())) yt.pauseVideo()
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
    event.stopPropagation() // these arrows move the song, not the bag's pages
    yt.seekTo(yt.getCurrentTime() + (event.key === 'ArrowRight' ? 5 : -5), true)
    showTime()
  })
  nowPlaying.querySelector('.bag-now-playing__close').addEventListener('click', toggleSong)

  // ON THE LANDING PAGE the business card turns into view, edge-on to face-on, and settles.
  let turning = null
  let openKey = null
  window.addEventListener('load', () => setTimeout(() => { new Image().src = '/contact/paper.webp' }, 1500))
  function endTurn() {
    turning?.cancel()
    turning = null
    layer.classList.remove('is-turning', 'is-leaving')
  }
  const view = 'perspective(1500px)'
  function turnIn() {
    layer.classList.add('is-turning', 'is-open')
    // with animations turned off on the computer: only the turn, without the swing at the end
    turning = note.animate(calm.matches
      ? [
          { transform: `${view} rotateY(-88deg)`, opacity: 0 },
          { opacity: 1, offset: 0.12 },
          { transform: `${view} rotateY(0deg)`, opacity: 1 }
        ]
      : [
          { transform: `${view} translateY(60px) rotateZ(-12deg) rotateY(-94deg) scale(.86)`, easing: 'cubic-bezier(.3, .1, .2, 1)' },
          { transform: `${view} translateY(-4px) rotateZ(1deg) rotateY(13deg) scale(1.015)`, offset: 0.62, easing: 'ease-in-out' },
          { transform: `${view} translateY(0) rotateZ(-.3deg) rotateY(-4deg) scale(1)`, offset: 0.83, easing: 'ease-in-out' },
          { transform: `${view} translateY(0) rotateZ(0deg) rotateY(0deg) scale(1)` }
        ], { duration: calm.matches ? 1100 : 1500, easing: calm.matches ? 'cubic-bezier(.35, .1, .2, 1)' : 'linear', fill: 'backwards' })
  }
  function turnAway() {
    if (layer.classList.contains('is-leaving')) return
    layer.classList.add('is-leaving')
    turning = note.animate([
      { transform: `${view} rotateY(0deg)`, opacity: 1 },
      { transform: `${view} rotateY(${calm.matches ? 50 : 92}deg)`, opacity: calm.matches ? 0 : 1 }
    ], { duration: 300, easing: 'cubic-bezier(.5, 0, .9, .6)', fill: 'forwards' })
    turning.onfinish = closeDetail
  }

  function openDetail(key, opener, { turn = false } = {}) {
    if (key === 'music') {
      if (nowPlaying.hidden && scene) putEarbudsIn(() => takeEyesOffEarbuds())
      else toggleSong()
      return
    }
    // anything else picked up meanwhile
    if (document.body.classList.contains('bag-listening')) takeEyesOffEarbuds({ next: true })
    key = TOGETHER[key] ?? key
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
    // among the other things the business card has the same dark behind it; on the landing page, the bag
    const plain = !opened && wantActive && !!scene
    if (plain) scene.dim()
    else if (!opened) scene?.close({ calm: calm.matches })
    layer.classList.toggle('is-plain', plain)
    layer.classList.toggle('is-inside', !!opened)
    layer.classList.remove('is-ready')
    document.body.classList.toggle('bag-inside-thing', !!opened || plain)
    note.removeAttribute('style')
    const clockFace = note.querySelector('.bag-menubar time')
    if (clockFace) clockFace.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    // only a keyboard opener gets focus back; after a click nothing should pop up on close
    lastOpener = opener ?? null
    layer.hidden = false
    note.scrollTop = 0
    endTurn()
    openKey = key
    // the card can also come up over the bag's outside, where there is nothing to browse
    stepper.hidden = !wantActive
    stepper.querySelector('span').textContent = `${STEPS.indexOf(key) + 1} / ${STEPS.length}`
    if (turn && key === 'contact') turnIn()
    else requestAnimationFrame(() => layer.classList.add('is-open'))
    note.focus({ preventScroll: true })
  }

  function closeDetail() {
    if (layer.hidden) return
    endTurn()
    layer.classList.remove('is-open', 'is-inside', 'is-ready', 'is-plain')
    layer.hidden = true
    stepper.hidden = true
    openKey = null
    note.removeAttribute('style')
    document.body.classList.remove('bag-inside-thing')
    scene?.close({ calm: calm.matches })
    lastOpener?.focus({ preventScroll: true })
  }

  // The page or screen's place on the display. The writing is set at one size and scaled to it,
  // and appears once the thing has finished opening.
  function placeOnFace({ x, y, width, height, size: ownSize, narrow, ready }) {
    if (!layer.classList.contains('is-inside')) return
    const size = ownSize ?? (narrow ? 350 : 960)
    const scale = width / size
    note.style.width = `${size}px`
    note.style.height = `${height / scale}px`
    note.style.transform = `translate(${x}px, ${y}px) scale(${scale})`
    layer.classList.toggle('is-narrow', narrow)
    layer.classList.toggle('is-ready', ready)
  }

  // STEPPING from one open thing to the next, round and round
  const STEP_REST = 750 // the least time between two steps, so one flick is one step
  let steppedAt = 0
  function step(by) {
    if (stepper.hidden || performance.now() - steppedAt < STEP_REST) return
    steppedAt = performance.now()
    const next = STEPS[(STEPS.indexOf(openKey) + by + STEPS.length) % STEPS.length]
    // the next note arrives the way a first one does
    layer.classList.remove('is-open')
    void note.offsetWidth
    openDetail(next, lastOpener, { turn: next === 'contact' })
  }
  // a long note is read to its end before a scroll moves on
  const canScroll = (by) => by > 0
    ? note.scrollTop + note.clientHeight < note.scrollHeight - 2
    : note.scrollTop > 2
  let wheelAt = 0
  let wheelSum = 0
  let wheelReads = false
  window.addEventListener('wheel', (event) => {
    if (stepper.hidden || event.ctrlKey) return
    const now = event.timeStamp // when it was pushed, however late a busy page hears of it
    const by = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY
    // a new push of the wheel or trackpad, rather than the glide of the last one
    if (now - wheelAt > 260) {
      wheelSum = 0
      wheelReads = canScroll(by)
    }
    wheelAt = now
    if (wheelReads) return
    if (now - steppedAt < STEP_REST) {
      wheelSum = 0
      return
    }
    wheelSum += by
    if (Math.abs(wheelSum) < 40) return
    step(Math.sign(wheelSum))
    wheelSum = 0
    wheelReads = true // the rest of this push does nothing more
  }, { passive: true })
  let touch = null
  window.addEventListener('touchstart', (event) => {
    const { clientX: x, clientY: y } = event.touches[0]
    touch = stepper.hidden || event.touches.length > 1 ? null : { x, y, down: canScroll(1), up: canScroll(-1) }
  }, { passive: true })
  window.addEventListener('touchend', (event) => {
    if (!touch) return
    const dx = touch.x - event.changedTouches[0].clientX
    const dy = touch.y - event.changedTouches[0].clientY
    const across = Math.abs(dx) > Math.abs(dy)
    const by = across ? dx : dy
    if (Math.abs(by) > 50 && (across || !(by > 0 ? touch.down : touch.up))) step(Math.sign(by))
    touch = null
  }, { passive: true })
  stepper.addEventListener('click', (event) => {
    const button = event.target.closest('[data-step]')
    if (button) step(Number(button.dataset.step))
  })

  // PUTTING THE EARBUDS IN (bagFloor3d.js earbuds): the song starts as they reach the ears
  let earbudTimer = 0
  function putEarbudsIn(then) {
    clearInterval(earbudTimer)
    noSong = false
    document.body.classList.add('bag-inside-thing', 'bag-listening')
    scene.open('earbuds', { calm: calm.matches })
    const started = performance.now()
    earbudTimer = setInterval(() => {
      const late = performance.now() - started > 15000 // whatever happens, it doesn't get stuck here
      const done = late ? 1 : scene.progress('earbuds')
      if (done > 0.82 && nowPlaying.hidden && !noSong) toggleSong()
      if (done < 1) return
      clearInterval(earbudTimer)
      then()
    }, 60)
  }
  // back to the whole bag, or straight on to the next thing, with them in and the song playing
  function takeEyesOffEarbuds({ next = false } = {}) {
    if (!document.body.classList.contains('bag-listening')) return
    clearInterval(earbudTimer)
    // closed already: they come out again, once the scene has moved on
    if (noSong) setTimeout(() => nowPlaying.hidden && scene?.putBack('earbuds', { atOnce: calm.matches }), 0)
    else if (nowPlaying.hidden) toggleSong()
    noSong = false
    document.body.classList.remove('bag-listening')
    if (next) return
    document.body.classList.remove('bag-inside-thing')
    scene?.close({ calm: calm.matches })
  }

  // AUTOPLAY: the earbuds come first and the song starts, then each thing in turn, left up long enough
  // to read. After the business card the song fades out and it's back to the whole bag. Any click, key or scroll from
  // the visitor stops it where it is and leaves them in charge, except on the music player: the song can be
  // paused or closed and the rest carries on.
  const PLAY = [
    ['music', 0], ['tools', 4500], ['about', 8000], ['experience', 9000], ['skills', 7000], ['cards', 5000], ['contact', 6000]
  ] // how long each stays, in ms, once it has opened
  const PLAY_STOPS = ['pointerdown', 'keydown', 'wheel', 'touchstart']
  let playTimer = 0
  let playing = false
  function stopPlaying(event) {
    if (!playing) return
    if (event?.type && (nowPlaying.contains(event.target) && event.key !== 'Escape' || event.key === 'Tab' || event.key === 'Shift')) return
    playing = false
    document.body.classList.remove('bag-auto')
    clearTimeout(playTimer)
    yt?.setVolume?.(100) // in case it was fading
    PLAY_STOPS.forEach((type) => window.removeEventListener(type, stopPlaying, true))
    takeEyesOffEarbuds()
  }
  // the song fades, the card is put away, and everything is back in the bag
  const FADE = 1400
  function endPlaying() {
    const started = performance.now()
    const fade = () => {
      const left = 1 - (performance.now() - started) / FADE
      if (left > 0) {
        yt?.setVolume?.(100 * left)
        playTimer = setTimeout(fade, 50)
        return
      }
      if (!nowPlaying.hidden) toggleSong({ atOnce: true }) // the earbuds are just back in the bag
      stopPlaying()
      putAway()
    }
    fade()
  }
  function playFrom(n) {
    const [key, stay] = PLAY[n]
    if (key === 'music') {
      if (nowPlaying.hidden) putEarbudsIn(() => playFrom(n + 1))
      else playFrom(n + 1) // they're in already
      return
    }
    openDetail(key, null, { turn: key === 'contact' })
    // the reading time counts from when the thing is open, however long that takes on this computer
    const asked = performance.now()
    const whenOpen = () => {
      if (OPENS[key] && !layer.classList.contains('is-ready') && performance.now() - asked < 14000) {
        playTimer = setTimeout(whenOpen, 100)
        return
      }
      playTimer = setTimeout(() => PLAY[n + 1] ? playFrom(n + 1) : endPlaying(), stay)
    }
    whenOpen()
  }
  section.querySelector('.bag-autoplay').addEventListener('click', () => {
    if (!scene || playing) return
    playing = true
    document.body.classList.add('bag-auto')
    PLAY_STOPS.forEach((type) => window.addEventListener(type, stopPlaying, { capture: true, passive: true }))
    playFrom(0)
  })

  const putAway = () => layer.classList.contains('is-turning') ? turnAway() : closeDetail()

  const backToBag = () => {
    stopPlaying()
    closeDetail()
    onBack?.()
  }

  let pressedOn = null
  window.addEventListener('pointerdown', (event) => { pressedOn = event.target }, true)
  layer.addEventListener('click', (event) => {
    // on a touch screen the tap that opened it also lands here as a click, and would shut it again
    if (event.detail && pressedOn && !layer.contains(pressedOn)) {
      event.preventDefault()
      return
    }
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
    if (!event.target.closest('.bag-note') || event.target.closest('.bag-note__close')) putAway()
  })
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') putAway()
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown' && !canScroll(1)) step(1)
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp' && !canScroll(-1)) step(-1)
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

  // THE FIRST VISIT (see intro.js): three of the things take turns, then the tour is offered
  let settledIn = false
  let shownFully = false
  const middleOf = (thing) => {
    const box = scene?.edges(thing)
    return box && { x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 }
  }
  const intro = createIntro({
    key: 'bagfolio-intro-about',
    shown: [
      { charm: 'laptop', id: 'tools', title: 'My tools' },
      { charm: 'notebook', id: 'about', title: 'About me' },
      { charm: 'cap', id: 'experience', title: 'Experience' }
    ],
    how: 'an item to look inside',
    prompt: rummage,
    tourButton: section.querySelector('.bag-autoplay'),
    startTour: () => section.querySelector('.bag-autoplay').click(),
    openProject: (id) => openDetail(id),
    sway: (thing) => scene.nudge(thing),
    pointOf: middleOf,
    boxOf: (thing) => scene.edges(thing),
    // on a phone the bag is taller than the screen
    reveal: (thing) => {
      const top = thing ? section.scrollTop + middleOf(thing).y - window.innerHeight * 0.4 : 0
      section.scrollTo({ top, behavior: calm.matches ? 'auto' : 'smooth' })
    },
    atRest: () => shownFully && settledIn && !playing && layer.hidden && !document.body.classList.contains('bag-inside-thing')
  })

  const labels = {
    place(positions, { width, height, settled }) {
      settledIn = settled
      intro.tick(performance.now())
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
      if (wantActive && amount <= 0.001) askAgain()
      wantActive = amount > 0.001
      shownFully = amount > 0.99
      if (!shownFully) intro.tick(performance.now()) // puts it away if it was up
      if (!wantActive) stopPlaying()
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
    closeDetail,
    putAway
  }
}
