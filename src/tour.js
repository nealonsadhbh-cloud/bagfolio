// AUTOPLAY: a hands-off skim through the portfolio, for someone with a minute to spare. Each project
// opens beside the bag, its page drifts down to the end, then the next charm's project takes over. After
// the last one the window closes, "How I built this" is shown and the business card comes up (see main.js).
// Scrolling, tapping or typing in the page pauses it; closing the window ends it. The window has its own
// controls meanwhile, to pause or to go to another project, and the line along its top can be dragged.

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
const PAUSE_REST = 1.6 // on a phone, where little fits at once, a moment at each moving picture on the way (data-tour-pause)
const PHONE = 700 // pages narrower than this
const SHOW_LIMIT = 14 // a film on the way, loading included
const DEMO_LIMIT = 24 // a page's own demonstration: Trivet's steps, its two films and the print take 21
const LOAD_LIMIT = 8 // a page that is slow to arrive doesn't hold the rest up for ever

const PLAY = 'M8 5.5v13l10.5-6.5z'
const PAUSE = 'M9 6v12M15 6v12'

export function createTour({ panel, buttons, begin, finish }) {
  // in the window itself while the tour is on: pause, and on or back a project
  const controls = panel.tourControls
  const [back, toggle, forward] = controls.querySelectorAll('button')
  const count = controls.querySelector('span')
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
  let left = 0 // where the tour last scrolled the page to
  let scrubbing = false // the line along the top is held
  let skipped = false // it was dragged past the film on the way down
  let given = 0 // until when USK's film has to get going again after being dragged to
  let hero = null // USK's opening film, kept for dragging back to
  let halted = [] // films in the page that the pause button stopped, to carry on with
  let last = 0
  let raf = 0

  function draw() {
    const playing = state === 'playing'
    const name = playing ? 'Pause the tour' : state === 'paused' ? 'Carry on with the tour' : 'Tour the portfolio'
    buttons.forEach((button) => {
      button.setAttribute('aria-label', name)
      button.title = name
      button.querySelector('path').setAttribute('d', playing ? PAUSE : PLAY)
      button.querySelector('span').textContent = 'Tour'
    })
    panel.root.classList.toggle('is-touring', state !== 'off')
    controls.hidden = state === 'off'
    panel.scrubBar.hidden = state === 'off'
    if (state === 'off') return
    toggle.setAttribute('aria-label', name)
    toggle.title = name
    toggle.querySelector('path').setAttribute('d', playing ? PAUSE : PLAY)
    count.textContent = `${index + 1} of ${ORDER.length}`
    back.disabled = index === 0
    const onward = index + 1 < ORDER.length ? 'Next project' : 'Finish the tour'
    forward.setAttribute('aria-label', onward)
    forward.title = onward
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
    left = 0
    halted = []
    scrubbing = false
    skipped = false
    hero = null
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
    opener = hero = page.ownerDocument.querySelector('.usk-hero video')
    if (opener?.currentTime >= OPENER_TO) opener.currentTime = 0
    if (opener?.paused && !opener.dataset.waiting) page.ownerDocument.querySelector('.usk-film-play')?.click()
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

  // to the foot, unless that would cut off the top of the slide
  function scrollToSlide(page) {
    const card = slides.page.querySelector('.cover-card.active')
    const foot = card ? Math.min(distance, Math.max(0, page.scrollTop + card.getBoundingClientRect().top - 14)) : distance
    page.scrollTop = foot * ease(Math.min(1, Math.max(0, (time - 1) / 2)))
  }

  function tickSlides(page) {
    distance = Math.max(0, page.scrollHeight - page.clientHeight)
    if (time < 3.5) scrollToSlide(page)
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

  // how far down puts something in the middle of the window
  function centred(page, part) {
    const box = part.getBoundingClientRect()
    return Math.min(distance, Math.max(0, page.scrollTop + box.top + box.height / 2 - page.clientHeight / 2))
  }

  // the way down the open page: how long it takes, and how far down it is at a given moment
  function wayDown(page) {
    const id = ORDER[index]
    const top = HOLD[id] ?? (distance > 8 ? HOLD_TOP : HOLD_SHORT)
    if (!page || distance <= 8) return { top, scroll: 0, at: () => 0 }
    const find = (name) => [...page.ownerDocument.querySelectorAll(`[${name}]`)]
    // what the page opens with is brought into view first if the window is too short to show it all
    const [opening] = find('data-tour-show')
    const cut = opening && page.scrollTop + opening.getBoundingClientRect().bottom > page.clientHeight
    const most = Number(opening?.dataset.tourShow) || Infinity // USK: no further, or its words run under the controls
    const lead = cut ? Math.min(most, centred(page, opening)) : 0
    const [stop] = find('data-tour-stop')
    const places = stop ? [{ y: centred(page, stop), rest: STOP_REST }]
      : page.clientWidth < PHONE ? find('data-tour-pause').map((part) => ({ y: centred(page, part), rest: PAUSE_REST })) : []
    places.push({ y: distance, rest: 0 })
    // each stretch: from one place to the next, then a rest there
    let from = lead
    let begins = top
    const ways = places.map(({ y, rest }) => {
      const far = Math.max(0, y - from)
      const takes = stop ? Math.max(2.5, far / STOP_SPEED)
        : places.length > 1 ? Math.max(1, far / SPEED)
          : QUICK[id] ?? Math.min(MAX_SCROLL, Math.max(MIN_SCROLL, far / SPEED))
      const way = { from, y, begins, takes, ends: begins + takes + rest }
      from = y
      begins = way.ends
      return way
    })
    return {
      top,
      scroll: begins - top,
      stop,
      there: stop ? ways[0].begins + ways[0].takes : 0,
      at: (time) => {
        if (time <= top) return lead * ease(Math.min(1, Math.max(0, time - 0.3)))
        const way = ways.find((one) => time <= one.ends) ?? ways.at(-1)
        return way.from + (way.y - way.from) * ease(Math.min(1, (time - way.begins) / way.takes))
      }
    }
  }

  // what happens at the foot of the page, and so how long the whole of it takes
  function ending(page, way) {
    const wipes = page?.ownerDocument.querySelector('.wipe')
    const folder = page?.ownerDocument.querySelector('.folder:not([open])')
    return { wipes, folder, total: way.top + way.scroll + (wipes ? HOLD_WIPE : folder ? HOLD_FOLDER : HOLD_END) }
  }

  // THE LINE ALONG THE TOP can be dragged to anywhere in the open project
  function seek(share) {
    share = Math.min(0.99, Math.max(0, share)) // the very end would be the next project
    panel.setProgress(share)
    if (film) {
      if (film.duration) film.currentTime = share * film.duration
      return
    }
    const page = panel.scroller()
    if (!page) return
    distance = Math.max(0, page.scrollHeight - page.clientHeight)
    if (slides) {
      const played = share * (REEL_TO + SLIDE * (slides.count - 1))
      const at = played < REEL_TO ? 0 : 1 + Math.floor((played - REEL_TO) / SLIDE)
      const button = slides.page.querySelector(at > slides.at ? '#nextBtn' : '#prevBtn')
      for (let n = Math.abs(at - slides.at); n > 0; n--) button.click()
      slides.at = at
      time = played
      slides.since = at ? played - (played - REEL_TO) % SLIDE : 0
      if (!at && slides.reel) slides.reel.currentTime = played
      scrollToSlide(page)
      return
    }
    const way = wayDown(page)
    time = share * ending(page, way).total
    // a page's own demonstration doesn't hold it up once it has been passed, nor does the film on the way
    shown = time > way.top - 0.4 && !way.stop ? DEMO_LIMIT : 0
    skipped = !!way.stop && time > way.there
    if (hero) {
      opener = time < way.top ? hero : null
      hero.currentTime = Math.min(time, OPENER_TO)
    }
    page.scrollTop = way.at(time)
    left = page.scrollTop
  }

  function hold() {
    if (state === 'off' || !started || scrubbing) return false
    scrubbing = true
    panel.scrubBar.classList.add('is-held')
    film?.pause()
    haltFilms()
    return true
  }

  function letGo() {
    if (!scrubbing) return
    scrubbing = false
    panel.scrubBar.classList.remove('is-held')
    // USK's film has its own way of starting; past it, it stays where it is
    if (hero) halted = halted.filter((video) => video !== hero)
    const button = hero && !opener && hero.ownerDocument.querySelector('.usk-film-play')
    if (button && button.getAttribute('aria-label')?.startsWith('Pause')) button.click()
    if (slides) halted = [] // the slide it was left on starts instead
    if (state === 'playing') run()
    else haltFilms()
  }

  // the page's own films stop, to be carried on with later
  function haltFilms() {
    if (!started || film) return
    const playing = [...panel.scroller()?.ownerDocument.querySelectorAll('video') ?? []].filter((video) => !video.paused && !video.ended)
    playing.forEach((video) => video.pause())
    halted = [...new Set([...halted, ...playing])]
  }

  function tick(now) {
    if (state !== 'playing') return
    raf = requestAnimationFrame(tick)
    const step = Math.min((now - last) / 1000, 0.5)
    last = now
    if (scrubbing) return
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
    const { wipes, folder, total } = ending(page, way)
    // a page can ask for a moment first: Art shows its sculpture
    // can be turned, EMRLD has its composter cranked. It has a limit too
    const busy = page?.ownerDocument.documentElement.classList.contains('is-showing') && shown < DEMO_LIMIT
    if (busy) shown += step
    time = busy ? Math.min(time + step, Math.max(time, top - 0.4)) : time + step
    // nearly at the film on the way: it starts, and the page stays until it is over
    if (way.stop && !stopped && time > way.there - 0.5) {
      stopped = true
      page.ownerDocument.dispatchEvent(new Event('autoplay-stop'))
    }
    const stuck = way.stop?.paused && shown > 2
    if (way.stop && !skipped && time > way.there && !way.stop.ended && !way.stop.error && !stuck && shown < SHOW_LIMIT) {
      shown += step
      time = way.there
    }
    if (opener) {
      if (opener.dataset.waiting) time = 0 // it is about to start
      // the film's own clock, so a slow start doesn't cut it short; its button stops it on the valley
      const shown = opener.currentTime >= OPENER_TO
      if (shown && !opener.paused) opener.ownerDocument.querySelector('.usk-film-play')?.click()
      if (shown && opener.currentTime > OPENER_TO + 0.1) opener.currentTime = OPENER_TO // a slow computer can run past it
      if (shown || (opener.paused && time > 1.5 && now > given) || time > OPENER_TO + LOAD_LIMIT) {
        opener = null
        time = top
      } else time = Math.min(time, top + LOAD_LIMIT + 1)
    }
    if (page && scroll) {
      page.scrollTop = way.at(opener ? Math.min(time, top) : time)
      left = page.scrollTop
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
    halted.forEach((video) => video.play().catch(() => {}))
    halted = []
    if (started && opener?.paused && !opener.dataset.waiting) {
      given = performance.now() + 2500
      const button = opener.ownerDocument.querySelector('.usk-film-play')
      if (button?.getAttribute('aria-label')?.startsWith('Play')) button.click()
      else opener.play().catch(() => {})
    }
    if (slides && started) playSlide()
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

  function press() {
    if (state === 'playing') {
      // the page's own films stop too, unlike when the visitor takes hold of the page
      haltFilms()
      // paused in the moment before USK's film starts: it is stopped as it does
      const coming = opener?.dataset.waiting ? opener : null
      coming?.addEventListener('play', () => {
        if (state !== 'paused' || opener !== coming) return
        coming.pause()
        halted = [coming]
      }, { once: true })
      pause()
    } else if (state === 'paused') {
      // carry on from wherever the visitor has scrolled to, if they have
      const page = panel.scroller()
      if (started && !film && !slides && page && distance > 8 && Math.abs(page.scrollTop - left) > 4) {
        const way = wayDown(page)
        const from = page.scrollTop - 1
        time = way.top
        while (time < way.top + way.scroll && way.at(time) < from) time += 0.02
      }
      run()
    } else start()
  }

  // to another project, playing or paused as the tour already is
  function go(by) {
    if (state === 'off' || index + by < 0) return
    if (index + by < ORDER.length) show(index + by)
    else next()
  }

  buttons.forEach((button) => button.addEventListener('click', press))
  toggle.addEventListener('click', press)
  back.addEventListener('click', () => go(-1))
  forward.addEventListener('click', () => go(1))

  const bar = panel.scrubBar
  const shareAt = (event) => {
    const box = bar.getBoundingClientRect()
    return (event.clientX - box.left) / box.width
  }
  bar.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || !hold()) return
    event.preventDefault()
    bar.setPointerCapture(event.pointerId)
    seek(shareAt(event))
  })
  bar.addEventListener('pointermove', (event) => { if (scrubbing) seek(shareAt(event)) })
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) bar.addEventListener(type, letGo)
  bar.addEventListener('keydown', (event) => {
    const by = { ArrowRight: 0.05, ArrowUp: 0.05, ArrowLeft: -0.05, ArrowDown: -0.05 }[event.key]
    if (!by || !hold()) return
    event.preventDefault()
    seek(Number(bar.getAttribute('aria-valuenow')) / 100 + by)
    letGo()
  })
  draw()

  return { pause, stop, get state() { return state } }
}
