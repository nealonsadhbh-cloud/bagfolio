// THE FIRST VISIT: two things worth knowing, shown on the bag itself. A few of its charms take turns to
// sway while a line leads from each to the project it opens; then a note under Tour says there is a quick
// way through. Each is shown once, on the landing page only, and gives way to the first click, key or
// scroll. ?intro in the address shows it again. The About page has one of its own, for the things in the
// bag (see bagAbout.js), which says what to show and where each thing is.

const SHOWN = [
  { charm: 'sunglasses', id: 'usk', title: 'AR glasses' },
  { charm: 'keychain', id: 'comh', title: 'Comh exhibition' },
  { charm: 'cordEnd', id: 'emrld', title: 'EMRLD composter' },
]
const WAIT = 1.6 // seconds after the bag's own invitation has come up
const EACH = 2.7 // how long each charm's turn is
const GAP = 0.45 // the last preview fades out before the next comes up
const REST = 0.9 // before the note about the tour, and once a visitor is back at the bag
const NOTE = 7 // how long that stays
const KEY = 'bagfolio-intro'
const STOPS = ['pointerdown', 'keydown', 'wheel', 'touchstart']

// boxOf, where the previews go beside the things rather than beside the whole bag: a thing's edges on
// the screen. reveal scrolls to a thing, or back to the top with none.
export function createIntro({
  pointOf, sway, atRest, openProject, startTour, tourButton, prompt, boxOf, reveal,
  shown = SHOWN, key = KEY, how = 'a charm to open its project'
}) {
  const again = new URLSearchParams(window.location.search).has('intro')
  let seen = []
  try {
    seen = again ? [] : (localStorage.getItem(key) || '').split(',')
  } catch { /* storage is off: it shows each time */ }
  const left = ['charms', 'tour'].filter((part) => !seen.includes(part))
  if (!left.length) return { tick() {} }

  const touch = window.matchMedia('(hover: none)').matches
  const root = document.createElement('div')
  root.className = 'intro'
  root.setAttribute('aria-hidden', 'true') // the same things are in the links and buttons already there
  root.innerHTML = `
    <svg class="intro__line"><path class="is-halo"></path><path></path><circle class="intro__ring" r="13"></circle><circle r="3.5"></circle></svg>
    <button class="intro__card" type="button" tabindex="-1">
      <img alt="" width="480" height="300">
      <span class="intro__title"></span>
      <span class="intro__how">${touch ? 'Tap' : 'Click'} ${how}</span>
    </button>
    <button class="intro__note" type="button" tabindex="-1">Short on time? <span>Take the tour</span></button>`
  document.body.append(root)
  const [halo, line, ring, dot] = root.querySelector('svg').children
  const card = root.querySelector('.intro__card')
  const picture = card.querySelector('img')
  const note = root.querySelector('.intro__note')
  shown.forEach(({ id }) => { new Image().src = `/intro/${id}.jpg` })

  let time = -WAIT
  let last = 0
  let at = -1 // whose turn it is
  let side = 1

  function done(part) {
    left.splice(left.indexOf(part), 1)
    if (again) return
    try {
      localStorage.setItem(key, ['charms', 'tour'].filter((one) => !left.includes(one)).join())
    } catch { /* as above */ }
  }

  function hide() {
    root.classList.remove('is-charm', 'is-note')
    tourButton.classList.remove('is-shown')
    prompt.classList.remove('is-behind')
    at = -1
    time = -REST
  }

  // the first touch, click, key or scroll of the visitor's own
  function stop(event) {
    if (root.contains(event.target)) return
    const showing = root.classList.contains('is-note') ? 'tour' : root.classList.contains('is-charm') ? 'charms' : null
    // the way into the tour has been found, so there is nothing to say about it
    if (tourButton.contains(event.target) && left.includes('tour')) done('tour')
    if (showing && left.includes(showing)) done(showing)
    hide()
  }
  STOPS.forEach((type) => window.addEventListener(type, stop, { capture: true, passive: true }))

  card.addEventListener('click', () => {
    const { id } = shown[Math.max(0, at)]
    if (left.includes('charms')) done('charms')
    hide()
    openProject(id)
  })
  note.addEventListener('click', () => {
    if (left.includes('tour')) done('tour')
    hide()
    startTour()
  })

  // beside the bag on the charm's own side; on a phone, under the bag
  function place(point) {
    const { innerWidth: width, innerHeight: height } = window
    const box = { w: card.offsetWidth, h: card.offsetHeight }
    const narrow = width < 700
    let x = side < 0 ? width * 0.3 - box.w - 24 : width * 0.7 + 24
    let y = point.y - box.h * 0.35
    const thing = boxOf?.(shown[at].charm)
    if (thing) {
      side = thing.right + 28 + box.w < width - 24 ? 1 : -1
      x = side > 0 ? thing.right + 28 : thing.left - 28 - box.w
    }
    if (narrow) {
      x = (width - box.w) / 2
      y = height - box.h - 28
    }
    x = Math.min(width - box.w - 24, Math.max(24, x))
    y = Math.min(height - box.h - 24, Math.max(narrow ? 0 : 170, y))
    card.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`
    const end = narrow ? { x: Math.min(x + box.w - 24, Math.max(x + 24, point.x)), y } : { x: side < 0 ? x + box.w : x, y: y + box.h * 0.35 }
    const bend = (end.x - point.x) / 2
    const path = narrow
      ? `M${point.x} ${point.y}L${end.x} ${end.y}`
      : `M${point.x} ${point.y}C${point.x + bend} ${point.y} ${end.x - bend} ${end.y} ${end.x} ${end.y}`
    halo.setAttribute('d', path)
    line.setAttribute('d', path)
    for (const circle of [ring, dot]) {
      circle.setAttribute('cx', point.x)
      circle.setAttribute('cy', point.y)
    }
  }

  function tickCharms() {
    const turn = Math.floor(time / EACH)
    if (turn >= shown.length) {
      done('charms')
      hide()
      return
    }
    const { charm, id, title } = shown[turn]
    const point = pointOf(charm)
    if (!point) return
    if (turn !== at) {
      at = turn
      side = point.x < window.innerWidth / 2 ? -1 : 1
      picture.src = `/intro/${id}.jpg`
      card.querySelector('.intro__title').textContent = title
      if (window.innerWidth < 700) prompt.classList.add('is-behind')
      reveal?.(charm)
      sway(charm)
    }
    place(point)
    root.classList.toggle('is-charm', time - turn * EACH < EACH - GAP)
  }

  function tickNote() {
    if (time > NOTE) {
      done('tour')
      hide()
      return
    }
    if (!root.classList.contains('is-note')) reveal?.(null)
    const box = tourButton.getBoundingClientRect()
    const x = Math.min(box.left, window.innerWidth - note.offsetWidth - 16)
    note.style.translate = `${x.toFixed(1)}px ${(box.top + box.height / 2 + 18).toFixed(1)}px`
    note.style.setProperty('--tip', `${(box.left + 14 - x).toFixed(1)}px`)
    tourButton.classList.add('is-shown')
    root.classList.add('is-note')
  }

  return {
    // once a frame, from when the bag has made its own invitation
    tick(now) {
      if (!left.length) {
        if (root.isConnected && !root.classList.contains('is-gone')) {
          root.classList.add('is-gone')
          STOPS.forEach((type) => window.removeEventListener(type, stop, true))
          setTimeout(() => root.remove(), 800)
        }
        return
      }
      const step = Math.min((now - last) / 1000, 0.1)
      last = now
      if (!atRest()) {
        if (root.matches('.is-charm, .is-note')) hide()
        time = Math.min(time, -REST)
        return
      }
      time += step
      if (time < 0) return
      if (left[0] === 'charms') tickCharms()
      else tickNote()
    },
  }
}
