// TWO PICTURES IN ONE. The mouse is a paintbrush: moving it over a picture paints the other one in, in
// one clean, rounded stroke. Once most of it is painted the rest fills in; leave it half done and the paint fades.
// A picture just revealed is left alone for a few seconds, so brushing over it by accident changes
// nothing; after that, come back with the mouse to paint the first one in again. A finger paints too, and a tap or the
// keyboard swaps them outright. Autoplay, which has no mouse, asks for it with an 'autoplay-wipe' event.
// The pictures go together: just after one has changed, a small stroke is enough for the next to follow.
let lastChange = null // { order, up, at }: the latest picture to change, and to which side

document.querySelectorAll('.wipe').forEach((figure, order) => {
  const pair = figure.querySelector('.wipe-pair')
  const pictures = [...pair.querySelectorAll('img, video')]
  // one of them can be a clip: it runs once, from the start, as it is painted in, and
  // rests on its last frame
  const clip = pair.querySelector('video')
  const still = new Image() // stands in until the clip has loaded
  if (clip) still.src = clip.poster
  const run = (on) => {
    if (!clip) return
    if (!on) clip.pause()
    else if (pictures[up] !== clip && clip.paused) {
      clip.currentTime = 0
      clip.play().catch(() => {})
    }
  }
  const canvas = pair.querySelector('canvas')
  const caption = figure.querySelector('figcaption')
  const names = [caption.textContent, caption.dataset.other]
  const ctx = canvas.getContext('2d')
  const mask = document.createElement('canvas') // where the brush has been
  const paint = mask.getContext('2d')
  const small = document.createElement('canvas') // the same, tiny, to measure how much is painted
  small.width = 24
  small.height = 15
  const gauge = small.getContext('2d', { willReadFrequently: true })

  const BRUSH = 0.13 // how wide the stroke is, as a share of the picture
  const DONE = 0.48 // this much painted counts as all of it
  const FILL = 420
  const FOLLOW = 0.07 // enough when the picture beside it has just changed
  const FOLLOW_TIME = 12000
  const KEEP = 3000 // a picture just revealed can't be painted over for this long
  const LINGER = 1400 // half-finished paint stays this long after the mouse has gone
  let up = 0 // which picture is showing
  let brush = null // where the brush is, while it is down
  let resting = false // no painting until the mouse has left and come back
  let keepUntil = 0
  let busy = false
  let fill = 0
  let timer = 0
  let raf = 0

  function ready() {
    const box = pair.getBoundingClientRect()
    const scale = Math.min(window.devicePixelRatio || 1, 2)
    const w = Math.round(box.width * scale)
    const h = Math.round(box.height * scale)
    if (canvas.width === w && canvas.height === h) return
    canvas.width = mask.width = w
    canvas.height = mask.height = h
  }
  function wash() {
    if (clip && pictures[up] !== clip) run(false)
    clearTimeout(timer)
    cancelAnimationFrame(raf)
    busy = false
    fill = 0
    paint.clearRect(0, 0, mask.width, mask.height)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    canvas.style.transition = 'none'
    canvas.style.opacity = 1
  }

  // the other picture, cropped as the page crops it, seen only where the brush has been
  function draw() {
    const { width: w, height: h } = canvas
    let other = pictures[1 - up]
    if (other === clip && clip && clip.readyState < 2) other = still
    const otherWidth = other.naturalWidth || other.videoWidth
    const otherHeight = other.naturalHeight || other.videoHeight
    ctx.globalCompositeOperation = 'source-over'
    ctx.clearRect(0, 0, w, h)
    ctx.drawImage(mask, 0, 0)
    if (fill) {
      ctx.fillStyle = `rgba(0,0,0,${fill})`
      ctx.fillRect(0, 0, w, h)
    }
    if (!otherWidth) return
    const s = Math.max(w / otherWidth, h / otherHeight)
    const pw = otherWidth * s
    const ph = otherHeight * s
    ctx.globalCompositeOperation = 'source-in'
    ctx.drawImage(other, (w - pw) / 2, (h - ph) / 2, pw, ph)
  }

  // one width all along, round at the ends, and curved through the points so quick turns stay smooth
  function stroke(x, y) {
    paint.lineCap = paint.lineJoin = 'round'
    paint.lineWidth = mask.width * BRUSH
    paint.beginPath()
    if (!brush) {
      run(true)
      brush = { x, y, midX: x, midY: y }
      paint.moveTo(x, y)
      paint.lineTo(x, y)
      paint.stroke()
      return
    }
    if (Math.hypot(x - brush.x, y - brush.y) < 2) return
    const midX = (brush.x + x) / 2
    const midY = (brush.y + y) / 2
    paint.moveTo(brush.midX, brush.midY)
    paint.quadraticCurveTo(brush.x, brush.y, midX, midY)
    paint.stroke()
    brush = { x, y, midX, midY }
  }

  function painted() {
    gauge.clearRect(0, 0, small.width, small.height)
    gauge.drawImage(mask, 0, 0, small.width, small.height)
    const { data } = gauge.getImageData(0, 0, small.width, small.height)
    let sum = 0
    for (let i = 3; i < data.length; i += 4) sum += data[i]
    return sum / (data.length / 4) / 255
  }

  function finish() {
    if (busy) return
    clearTimeout(timer)
    cancelAnimationFrame(raf)
    run(true)
    canvas.style.transition = 'none'
    canvas.style.opacity = 1
    busy = true
    brush = null
    const started = performance.now()
    const step = (now) => {
      fill = Math.min(1, Math.max(0, (now - started) / FILL))
      draw()
      if (fill < 1) {
        raf = requestAnimationFrame(step)
        return
      }
      up = 1 - up
      pair.classList.toggle('is-swapped', up === 1)
      pair.setAttribute('aria-pressed', String(up === 1))
      pair.setAttribute('aria-label', `${names[up]}. Show the other picture: ${names[1 - up]}`)
      caption.textContent = names[up]
      wash()
      keepUntil = performance.now() + KEEP
      lastChange = { order, up, at: performance.now() }
      rest(true)
    }
    raf = requestAnimationFrame(step)
  }
  // while it rests the pointer is an ordinary arrow, not a brush
  function rest(on) {
    resting = on
    pair.classList.toggle('is-resting', on)
  }
  function giveUp() {
    brush = null
    if (busy) return
    clearTimeout(timer)
    timer = setTimeout(() => {
      canvas.style.transition = 'opacity .6s ease'
      canvas.style.opacity = 0
      timer = setTimeout(wash, 620)
    }, LINGER)
  }

  function paintTo(events) {
    if (busy || resting) return
    clearTimeout(timer)
    canvas.style.transition = 'none'
    canvas.style.opacity = 1
    ready()
    const box = pair.getBoundingClientRect()
    for (const event of events) stroke(((event.clientX - box.left) / box.width) * canvas.width, ((event.clientY - box.top) / box.height) * canvas.height)
    draw()
    const follows = lastChange && lastChange.order !== order && lastChange.up !== up && performance.now() - lastChange.at < FOLLOW_TIME
    if (painted() > (follows ? FOLLOW : DONE)) {
      rest(true)
      finish()
    }
  }
  const all = (event) => {
    const events = event.getCoalescedEvents?.() ?? []
    return events.length ? events : [event]
  }

  let tap = null
  pair.addEventListener('pointerenter', (event) => {
    if (event.pointerType !== 'mouse') return
    rest(busy || performance.now() < keepUntil)
    brush = null
    paintTo([event])
  })
  pair.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse') return
    rest(busy || performance.now() < keepUntil)
    brush = null
    tap = { x: event.clientX, y: event.clientY }
    paintTo([event])
  })
  pair.addEventListener('pointermove', (event) => {
    if (tap && Math.hypot(event.clientX - tap.x, event.clientY - tap.y) > 8) tap = null
    paintTo(all(event))
  })
  pair.addEventListener('pointerleave', (event) => {
    if (event.pointerType === 'mouse') giveUp()
  })
  pair.addEventListener('pointerup', (event) => {
    if (event.pointerType === 'mouse') return
    if (tap) {
      ready()
      finish()
    } else giveUp()
    tap = null
  })
  pair.addEventListener('pointercancel', () => {
    tap = null
    giveUp()
  })
  // the keyboard: a click that no pointer made
  pair.addEventListener('click', (event) => {
    if (event.detail !== 0) return
    ready()
    finish()
  })

  // the ways the brush can go on its own, as shares of the picture: back and forth down it, then for
  // the next one tall strokes up and down across it
  const ROUTES = [
    (t) => [0.04 + 0.46 * (1 - Math.cos(t * 3.5 * Math.PI)), 0.12 + 0.76 * t],
    (t) => [0.04 + 0.92 * t, 0.5 + 0.46 * Math.cos(t * 9 * Math.PI)],
  ]
  // on its own the brush is shown as a mouse would show it
  const hand = document.createElement('span')
  hand.className = 'wipe-brush'
  hand.setAttribute('aria-hidden', 'true')
  pair.append(hand)
  document.addEventListener('autoplay-wipe', () => {
    setTimeout(() => {
      if (busy || brush || up) return
      wash()
      ready()
      const { width: w, height: h } = canvas
      const time = 2100
      const started = performance.now()
      let was = 0
      hand.classList.add('is-on')
      const step = (now) => {
        const t = Math.min(1, Math.max(0, (now - started) / time))
        for (; was <= t; was += 0.006) {
          const [x, y] = ROUTES[order % ROUTES.length](was)
          stroke(w * x, h * y)
          hand.style.left = `${x * 100}%`
          hand.style.top = `${y * 100}%`
        }
        draw()
        if (t < 1) raf = requestAnimationFrame(step)
        else {
          hand.classList.remove('is-on')
          finish()
        }
      }
      raf = requestAnimationFrame(step)
    }, order * 2500)
  })
})
