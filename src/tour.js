// AUTOPLAY: a hands-off skim through the portfolio, for someone with a minute to spare. Each project
// opens beside the bag, its page drifts down to the end, then the next charm's project takes over.
// Scrolling, tapping or typing in the page pauses it; closing the window ends it.

const ORDER = ['usk', 'emrld', 'subzero', 'commercial', 'trivet', 'art', 'comh', 'archive']
const HOLD_TOP = 2.4 // seconds on the opening picture
const HOLD_END = 1.4 // and at the foot of the page
const HOLD_SHORT = 4.4 // a page that fits without scrolling is simply held
const HOLD = { usk: 8.6 } // USK opens on a film, which is left to play through
const SPEED = 260 // pixels a second, within the limits below
const MIN_SCROLL = 3
const MAX_SCROLL = 8
const LOAD_LIMIT = 8 // a page that is slow to arrive doesn't hold the rest up for ever

const PLAY = 'M8 5.5v13l10.5-6.5z'
const PAUSE = 'M9 6v12M15 6v12'

export function createTour({ panel, buttons, begin }) {
  let state = 'off' // 'off' | 'playing' | 'paused'
  let index = 0
  let time = 0
  let waited = 0
  let started = false // the project's page has arrived and its clock is running
  let distance = 0
  let last = 0
  let raf = 0

  function draw() {
    const playing = state === 'playing'
    const name = playing ? 'Pause autoplay' : state === 'paused' ? 'Carry on with autoplay' : 'Autoplay the portfolio'
    buttons.forEach((button) => {
      button.setAttribute('aria-label', name)
      button.title = name
      button.querySelector('path').setAttribute('d', playing ? PAUSE : PLAY)
      button.querySelector('span').textContent = state === 'off' ? 'Autoplay' : `${index + 1} of ${ORDER.length}`
    })
    panel.root.classList.toggle('is-touring', state !== 'off')
  }

  function show(at) {
    index = at
    time = 0
    waited = 0
    started = false
    panel.open(ORDER[index], { tour: true })
    panel.setProgress(0)
    draw()
  }

  function pageArrived() {
    started = true
    const page = panel.scroller()
    if (!page) return
    page.scrollTop = 0
    const film = page.ownerDocument.querySelector('.usk-hero video')
    if (film?.paused) page.ownerDocument.querySelector('.usk-film-play')?.click()
  }

  function tick(now) {
    if (state !== 'playing') return
    raf = requestAnimationFrame(tick)
    const step = Math.min((now - last) / 1000, 0.5)
    last = now
    if (!started) {
      waited += step
      if (panel.isLoading && waited < LOAD_LIMIT) return
      pageArrived()
    }
    const page = panel.scroller()
    // read every time: pictures lower down can still be arriving, which makes the page longer
    distance = page ? Math.max(0, page.scrollHeight - page.clientHeight) : 0
    const top = HOLD[ORDER[index]] ?? (distance > 8 ? HOLD_TOP : HOLD_SHORT)
    const scroll = distance > 8 ? Math.min(MAX_SCROLL, Math.max(MIN_SCROLL, distance / SPEED)) : 0
    const total = top + scroll + HOLD_END
    time += step
    if (page && scroll) {
      const t = Math.min(1, Math.max(0, (time - top) / scroll))
      page.scrollTop = distance * t * t * (3 - 2 * t)
    }
    panel.setProgress(Math.min(1, time / total))
    if (time < total) return
    if (index + 1 < ORDER.length) show(index + 1)
    else {
      stop()
      panel.close()
    }
  }

  function run() {
    state = 'playing'
    last = performance.now()
    cancelAnimationFrame(raf)
    raf = requestAnimationFrame(tick)
    draw()
  }

  function pause() {
    if (state !== 'playing') return
    state = 'paused'
    draw()
  }

  function stop() {
    if (state === 'off') return
    state = 'off'
    cancelAnimationFrame(raf)
    panel.setProgress(0)
    draw()
  }

  // from the open project if there is one, otherwise from the first
  function start() {
    begin(() => {
      show(Math.max(0, ORDER.indexOf(panel.current)))
      run()
    })
  }

  buttons.forEach((button) => button.addEventListener('click', () => {
    if (state === 'playing') pause()
    else if (state === 'paused') {
      // carry on from wherever the visitor has scrolled to
      const page = panel.scroller()
      const top = HOLD[ORDER[index]] ?? HOLD_TOP
      if (page && distance > 8 && page.scrollTop > 4) {
        const scroll = Math.min(MAX_SCROLL, Math.max(MIN_SCROLL, distance / SPEED))
        const at = Math.min(1, page.scrollTop / distance)
        time = top + scroll * (0.5 - Math.sin(Math.asin(1 - 2 * at) / 3))
      }
      run()
    } else start()
  }))
  draw()

  return { pause, stop, get state() { return state } }
}
