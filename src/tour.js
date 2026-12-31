// AUTOPLAY: a hands-off skim through the portfolio, for someone with a minute to spare. Each project
// opens beside the bag, its page drifts down to the end, then the next charm's project takes over. After
// the last one the window closes, "How I built this" is shown and the business card comes up (see main.js).
// Scrolling, tapping or typing in the page pauses it; closing the window ends it.

const ORDER = ['usk', 'emrld', 'subzero', 'commercial', 'trivet', 'comh', 'art', 'archive']
const HOLD_TOP = 2.4 // seconds on the opening picture
const HOLD_END = 1.4 // and at the foot of the page
const HOLD_WIPE = 6.6 // longer where the pictures at the foot are painted over to show others (see wipe.js)
const HOLD_FOLDER = 3.4 // or where a folder's drawings jump up, as they do under a mouse
const HOLD_SHORT = 4.4 // a page that fits without scrolling is simply held
const OPENER_TO = 5.82 // USK opens on a film, played to here: still on the valley, before it fades back to the glasses
const HOLD = { usk: OPENER_TO }
const REEL = '/motion-graphics-tour.mp4' // Archive's reel with the exhibition cut out, as Comh has already shown it: logo, then old computer
const REEL_TO = 13.73 // it plays to here, as the globe comes up on the computer's screen,
const SLIDE = 2.8 // then each of the other slides in its carousel gets this long
const SLIDE_SKIP = ['School Logo'] // except these, which are left for visitors to find
const SPEED = 260 // pixels a second, within the limits below
const MIN_SCROLL = 3
const MAX_SCROLL = 8
const QUICK = { art: 1.6 } // scrolls that are over sooner, whatever their length
const STOP_SPEED = 170 // slower where there is a film to stop at on the way down (data-tour-stop), here the shoppers,
const STOP_REST = 0.9 // with a moment on its last picture before moving on
const SHOW_LIMIT = 14 // a page's own demonstration, loading included
const LOAD_LIMIT = 8 // a page that is slow to arrive doesn't hold the rest up for ever

const PLAY = 'M8 5.5v13l10.5-6.5z'
const PAUSE = 'M9 6v12M15 6v12'

export function createTour({ panel, buttons, begin, finish }) {
  let state = 'off' // 'off' | 'playing' | 'paused'
  let index = 0
  let time = 0
  let waited = 0
  let started = false // the project's page has arrived and its clock is running
  let distance = 0
  let slides = null // Archive's carousel, clicked through a slide at a time
  let film = null // a project shown as a film, which sets its own length
  let opener = null // USK's opening film, until it has been shown
  let shown = 0 // how long the page has been showing something of its own before it scrolls
  let wiped = false // the pictures at the foot of the page have been painted over
  let stopped = false // the film on the way down has been started
  let last = 0
  let raf = 0

  function draw() {
    const playing = state === 'playing'
    const name = playing ? 'Pause the tour' : state === 'paused' ? 'Carry on with the tour' : 'Tour the portfolio'
    buttons.forEach((button) => {
      button.setAttribute('aria-label', name)
      button.title = name
      button.querySelector('path').setAttribute('d', playing ? PAUSE : PLAY)
      button.querySelector('span').textContent = state === 'off' ? 'Tour' : `${index + 1} of ${ORDER.length}`
    })
    panel.root.classList.toggle('is-touring', state !== 'off')
  }

  function show(at) {
    index = at
    time = 0
    waited = 0
    shown = 0
    started = false
    film = null
    slides = null
    wiped = false
    stopped = false
    opener = null
    panel.hideFilm()
    if (ORDER[index] === 'comh' || ORDER[index + 1] === 'comh') panel.readyFilm()
    panel.open(ORDER[index], { tour: true })
    panel.setProgress(0)
    draw()
  }

  function pageArrived() {
    started = true
    film = panel.showFilm()
    if (film) {
      waited = 0
      film.play().catch(() => {})
      return
    }
    const page = panel.scroller()
    if (!page) return
    page.scrollTop = 0
    page.ownerDocument.dispatchEvent(new Event('autoplay'))
    opener = page.ownerDocument.querySelector('.usk-hero video')
    if (opener?.currentTime >= OPENER_TO) opener.currentTime = 0
    if (opener?.paused) page.ownerDocument.querySelector('.usk-film-play')?.click()
    const cards = [...page.ownerDocument.querySelectorAll('.cover-card')]
    // the ones left out are at the end of the row
    while (SLIDE_SKIP.some((name) => cards.at(-1)?.getAttribute('aria-label') === `Show ${name}`)) cards.pop()
    if (cards.length) {
      slides = { page: page.ownerDocument, reel: cards[0].querySelector('video'), count: cards.length, at: 0, since: 0 }
      if (slides.reel) slides.reel.src = REEL
      playSlide()
    }
  }

  // with animations turned off on the computer a slide's film waits for its button, so press it
  function playSlide() {
    if (slides.page.querySelector('.cover-card.active video')?.paused) slides.page.querySelector('#playBtn')?.click()
  }

  function tickSlides(page) {
    distance = Math.max(0, page.scrollHeight - page.clientHeight)
    const down = Math.min(1, Math.max(0, (time - 1) / 2))
    if (time < 3.5) page.scrollTop = distance * down * down * (3 - 2 * down)
    const total = REEL_TO + SLIDE * (slides.count - 1)
    // the reel's own clock, so a slow start doesn't cut it short, up to a point
    const played = slides.at ? REEL_TO + SLIDE * (slides.at - 1) + time - slides.since : slides.reel?.currentTime ?? time
    panel.setProgress(Math.min(1, played / total))
    const done = slides.at ? time - slides.since >= SLIDE : played >= REEL_TO || time > REEL_TO + LOAD_LIMIT
    if (!done) return
    if (slides.at + 1 >= slides.count) {
      next()
      return
    }
    slides.at += 1
    slides.since = time
    slides.page.querySelector('#nextBtn').click()
    playSlide()
  }

  const ease = (t) => t * t * (3 - 2 * t)

  // the way down the open page: how long it takes, and how far down it is at a given moment
  function wayDown(page) {
    const id = ORDER[index]
    const top = HOLD[id] ?? (distance > 8 ? HOLD_TOP : HOLD_SHORT)
    if (!page || distance <= 8) return { top, scroll: 0, at: () => 0 }
    const stop = page.ownerDocument.querySelector('[data-tour-stop]')
    if (!stop) {
      const scroll = QUICK[id] ?? Math.min(MAX_SCROLL, Math.max(MIN_SCROLL, distance / SPEED))
      return { top, scroll, at: (time) => distance * ease(Math.min(1, Math.max(0, (time - top) / scroll))) }
    }
    const box = stop.getBoundingClientRect()
    const y = Math.min(distance, Math.max(0, page.scrollTop + box.top + box.height / 2 - page.clientHeight / 2))
    const first = Math.max(2.5, y / STOP_SPEED)
    const second = Math.max(2.5, (distance - y) / STOP_SPEED)
    const there = top + first
    return {
      top,
      scroll: first + STOP_REST + second,
      stop,
      there,
      at: (time) => time <= there + STOP_REST
        ? y * ease(Math.min(1, Math.max(0, (time - top) / first)))
        : y + (distance - y) * ease(Math.min(1, (time - there - STOP_REST) / second))
    }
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
    if (film) {
      // a film that can't load gives way to the still page
      waited = film.readyState < 3 ? waited + step : 0
      if (film.error || waited > LOAD_LIMIT) {
        film = null
        panel.hideFilm()
        return
      }
      panel.setProgress(film.duration ? film.currentTime / film.duration : 0)
      if (film.ended) next()
      return
    }
    const page = panel.scroller()
    if (slides && page) {
      time += step
      tickSlides(page)
      return
    }
    // read every time: pictures lower down can still be arriving, which makes the page longer
    distance = page ? Math.max(0, page.scrollHeight - page.clientHeight) : 0
    const way = wayDown(page)
    const { top, scroll } = way
    const wipes = page?.ownerDocument.querySelector('.wipe')
    const folder = page?.ownerDocument.querySelector('.folder:not([open])')
    const total = top + scroll + (wipes ? HOLD_WIPE : folder ? HOLD_FOLDER : HOLD_END)
    // a page can ask for a moment first: Art shows its sculpture
    // can be turned, EMRLD has its composter cranked. It has a limit too
    const busy = page?.ownerDocument.documentElement.classList.contains('is-showing') && shown < SHOW_LIMIT
    if (busy) shown += step
    time = busy ? Math.min(time + step, Math.max(time, top - 0.4)) : time + step
    // nearly at the film on the way: it starts, and the page stays until it is over
    if (way.stop && !stopped && time > way.there - 0.5) {
      stopped = true
      page.ownerDocument.dispatchEvent(new Event('autoplay-stop'))
    }
    const stuck = way.stop?.paused && shown > 2
    if (way.stop && time > way.there && !way.stop.ended && !way.stop.error && !stuck && shown < SHOW_LIMIT) {
      shown += step
      time = way.there
    }
    if (opener) {
      // the film's own clock, so a slow start doesn't cut it short; its button stops it on the valley
      const shown = opener.currentTime >= OPENER_TO
      if (shown && !opener.paused) opener.ownerDocument.querySelector('.usk-film-play')?.click()
      if (shown && opener.currentTime > OPENER_TO + 0.1) opener.currentTime = OPENER_TO // a slow computer can run past it
      if (shown || (opener.paused && time > 1.5) || time > OPENER_TO + LOAD_LIMIT) {
        opener = null
        time = top
      } else time = Math.min(time, top + LOAD_LIMIT + 1)
    }
    if (page && scroll && !opener) {
      page.scrollTop = way.at(time)
    }
    // up as the page comes to rest, and back down before moving on
    folder?.classList.toggle('is-peeked', time >= top + scroll + 0.2 && time < total - 0.7)
    if (wipes && !wiped && time >= top + scroll) {
      wiped = true
      page.ownerDocument.dispatchEvent(new Event('autoplay-wipe'))
    }
    panel.setProgress(Math.min(1, time / total))
    if (time >= total && !opener) next()
  }

  function next() {
    if (index + 1 < ORDER.length) show(index + 1)
    else {
      stop()
      panel.close()
      finish?.()
    }
  }

  function run() {
    state = 'playing'
    if (film && !film.ended) film.play().catch(() => {})
    last = performance.now()
    cancelAnimationFrame(raf)
    raf = requestAnimationFrame(tick)
    draw()
  }

  function pause() {
    if (state !== 'playing') return
    state = 'paused'
    film?.pause()
    draw()
  }

  function stop() {
    if (state === 'off') return
    state = 'off'
    film = null
    panel.hideFilm()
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
      if (!slides && page && distance > 8 && page.scrollTop > 4) {
        const way = wayDown(page)
        const from = page.scrollTop - 1
        time = way.top
        while (time < way.top + way.scroll && way.at(time) < from) time += 0.02
      }
      run()
    } else start()
  }))
  draw()

  return { pause, stop, get state() { return state } }
}
