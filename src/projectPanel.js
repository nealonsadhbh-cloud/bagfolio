// PROJECTS OVER THE BAG: a charm opens its project in a panel beside the bag instead of leaving
// for another page. Each project is a page of its own, shown here in a frame; opened by itself it
// comes back here (public/in-window.js). The address bar follows (?project=commercial), so Back, Escape and shared links work.

import { DOODLES } from './loadingDoodles.js'

export const PROJECTS = {
  comh: { title: 'Comh', kind: '', href: '/Comh.html', exhibition: true },
  art: { title: 'Artwork', kind: '', href: '/Art.html' },
  // these pages open on their own logo, so the panel says what the thing is instead of its name
  usk: { title: 'USK', heading: 'AR glasses', kind: '', href: '/ARGlasses.html' },
  emrld: { title: 'EMRLD', heading: 'Composter', kind: '', href: '/EMRLD.html' },
  trivet: { title: 'Trivet', kind: '', href: '/Trivet.html' },
  subzero: { title: 'SubZero', heading: 'SubZero Engineering', kind: '', href: '/SubZero.html' },
  commercial: { title: 'Choice Stores', kind: '', href: '/Commercial.html' },
  archive: { title: 'Archive', kind: '', href: '/Archive.html' },
}

// the project an old page address stands for, e.g. '/EMRLD.html' -> 'emrld'
export function projectFromHref(href) {
  const match = Object.entries(PROJECTS).find(([, project]) => project.href === href)
  if (match) return match[0]
  const page = href.split('#')[0]
  return Object.keys(PROJECTS).find((id) => PROJECTS[id].href === page) ?? null
}

function embedSrc(href) {
  const [page, hash] = href.split('#')
  return `${page}?embed=1${hash ? `#${hash}` : ''}`
}

const OPEN_TIME = 520

export function createProjectPanel({ onOpen, onClose, onPick, onTouch } = {}) {
  const root = document.createElement('div')
  root.className = 'project-panel'
  root.hidden = true
  root.innerHTML = `
    <section class="project-panel__sheet" role="dialog" aria-modal="false" aria-labelledby="project-panel-title">
      <header class="project-panel__head">
        <div class="project-panel__titles">
          <span class="project-panel__kind"></span>
          <h2 class="project-panel__title" id="project-panel-title"></h2>
        </div>
        <div class="project-panel__tour" role="group" aria-label="Tour" hidden>
          <button type="button" aria-label="Previous project" title="Previous project"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6l-6 6 6 6"/></svg></button>
          <button class="is-toggle" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg></button>
          <span></span>
          <button type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6l6 6-6 6"/></svg></button>
        </div>
        <button class="project-panel__close" type="button" aria-label="Close and go back to the bag">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
        </button>
      </header>
      <div class="project-panel__scrub" role="slider" tabindex="0" aria-label="Move through this project" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" hidden>
        <div class="project-panel__progress"></div>
      </div>
      <div class="project-panel__body">
        <iframe class="project-panel__frame" title="Project" loading="eager"></iframe>
        <div class="project-panel__exhibition" hidden>
          <div class="project in-panel">
            <section class="project-idea" style="padding-top:0">
              <div>
                <h2>Walk through the exhibition</h2>
                <p>A group exhibition I contributed paintings to, helped design and later reconstructed as an explorable digital gallery.</p>
                <a class="project-panel__enter" href="/Comh.html">Enter exhibition</a>
              </div>
              <img class="project-picture" src="/projects/comh.jpg" alt="The Comh gallery seen from the street">
            </section>
            <section class="project-more">
              <figure>
                <img class="project-picture" src="/projects/comh-poster.jpg" alt="Comh exhibition poster" style="--at:50% 30%">
                <figcaption>Poster and identity</figcaption>
              </figure>
              <figure>
                <img class="project-picture" src="/comh-artworks.jpg" alt="Artworks in the exhibition">
                <figcaption>In the gallery</figcaption>
              </figure>
            </section>
          </div>
        </div>
        <div class="project-panel__walk" hidden>
          <video disablepictureinpicture muted playsinline preload="none" poster="/projects/comh-walk.jpg" src="/projects/comh-walk.mp4" aria-label="A walk through the Comh exhibition: up the street, into the gallery and along each artist's wall"></video>
          <a class="project-panel__enter" href="/Comh.html">Enter exhibition</a>
        </div>
        <div class="project-panel__loading" aria-hidden="true"></div>
      </div>
    </section>
  `
  document.body.append(root)

  const sheet = root.querySelector('.project-panel__sheet')
  const kind = root.querySelector('.project-panel__kind')
  const title = root.querySelector('.project-panel__title')
  const progress = root.querySelector('.project-panel__progress')
  const loading = root.querySelector('.project-panel__loading')
  let frame = root.querySelector('.project-panel__frame')
  const exhibition = root.querySelector('.project-panel__exhibition')
  const walk = root.querySelector('.project-panel__walk')
  const walkFilm = walk.querySelector('video')
  const closeButton = root.querySelector('.project-panel__close')

  let current = null
  let closeTimer = null
  let returnFocus = null

  // each project gets a fresh frame: moving an existing frame to a new page would add a step to the
  // browser's history, and Back would then go through the frame instead of closing the panel
  function loadFrame(src) {
    const next = frame.cloneNode(false)
    next.addEventListener('load', () => {
      if (next !== frame) return
      root.classList.remove('is-loading')
      // the visitor taking hold of the page themselves pauses autoplay
      for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown']) {
        next.contentWindow.addEventListener(type, () => onTouch?.(), { passive: true })
      }
    })
    next.setAttribute('src', src)
    frame.replaceWith(next)
    frame = next
  }

  // ENTER EXHIBITION: the walk-through takes over the whole window, with only the close button over it
  let walking = false
  function enterExhibition() {
    if (current === null || !PROJECTS[current].exhibition) return
    walking = true
    root.classList.add('is-walking', 'is-loading')
    exhibition.hidden = true
    frame.hidden = false
    loadFrame(embedSrc(PROJECTS[current].href))
    frame.title = 'Comh exhibition walk-through'
    closeButton.focus({ preventScroll: true })
  }

  function show(id, { focus = false } = {}) {
    const project = PROJECTS[id]
    if (!project) return
    walking = false
    root.classList.remove('is-walking')
    window.clearTimeout(closeTimer)
    const wasOpen = current !== null
    current = id
    root.hidden = false
    if (root.dataset.project !== id) loading.innerHTML = DOODLES[id]
    root.dataset.project = id
    kind.textContent = project.kind
    kind.hidden = !project.kind
    title.textContent = project.heading ?? project.title
    exhibition.hidden = !project.exhibition
    frame.hidden = !!project.exhibition
    if (project.exhibition) {
      if (frame.hasAttribute('src')) emptyFrame()
      root.classList.remove('is-loading')
    } else {
      const src = embedSrc(project.href)
      if (frame.getAttribute('src') !== src) {
        root.classList.add('is-loading')
        loadFrame(src)
      }
    }
    frame.title = project.title
    // the sheet slides in on the next frame, so the transition runs from its closed place
    requestAnimationFrame(() => root.classList.add('is-on'))
    if (focus) {
      returnFocus = document.activeElement
      closeButton.focus({ preventScroll: true })
    }
    if (!wasOpen) onOpen?.(id)
  }

  // leave the page so its sounds and animations stop
  function emptyFrame() {
    const empty = frame.cloneNode(false)
    empty.removeAttribute('src')
    frame.replaceWith(empty)
    frame = empty
  }

  function hide() {
    if (current === null) return
    current = null
    walking = false
    root.classList.remove('is-on')
    onClose?.()
    closeTimer = window.setTimeout(() => {
      root.hidden = true
      root.classList.remove('is-walking')
      emptyFrame()
    }, OPEN_TIME)
    returnFocus?.focus?.({ preventScroll: true })
    returnFocus = null
  }

  // ADDRESS: opening pushes ?project=id, so Back closes the panel again
  function open(id, options) {
    if (!PROJECTS[id]) return
    if (!options?.tour) onPick?.()
    if (current === id) return
    const url = `/?project=${id}`
    const state = history.state
    if (state?.project) history.replaceState({ project: id, direct: state.direct }, '', url)
    else history.pushState({ project: id }, '', url)
    show(id, options)
  }

  function close() {
    if (current === null) return
    // a project opened from the bag steps back; one the visitor arrived at directly has no bag
    // page behind it in history, so the address is just put back
    if (history.state?.project && !history.state.direct) history.back()
    else {
      history.replaceState(null, '', '/')
      hide()
    }
  }

  window.addEventListener('popstate', (event) => {
    const id = event.state?.project
    if (id && PROJECTS[id]) show(id)
    else hide()
  })

  root.querySelectorAll('.project-panel__enter').forEach((link) => link.addEventListener('click', (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return
    event.preventDefault()
    onPick?.() // autoplay ends here
    enterExhibition()
  }))

  closeButton.addEventListener('click', close)
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && current !== null) close()
    // the exhibition is walked with the arrow keys too, wherever the focus is
    if (walking && event.key.startsWith('Arrow') && frame.contentDocument?.body) {
      event.preventDefault()
      const { key, repeat } = event
      frame.contentDocument.body.dispatchEvent(new KeyboardEvent('keydown', { key, repeat, bubbles: true, cancelable: true }))
    }
  })

  // the page inside asks for things the panel does: close, or move to another project
  window.addEventListener('message', (event) => {
    if (event.origin !== window.location.origin || event.source !== frame.contentWindow) return
    const data = event.data || {}
    if (data.type === 'bagfolio:close') close()
    if (data.type === 'bagfolio:open') {
      const id = projectFromHref(data.href)
      if (id) open(id)
      else window.location.href = data.href
    }
  })

  for (const type of ['wheel', 'touchstart', 'pointerdown']) {
    exhibition.addEventListener(type, () => onTouch?.(), { passive: true })
    walk.addEventListener(type, () => onTouch?.(), { passive: true })
  }

  // a shared link to a project opens it straight away over the bag
  const startId = new URLSearchParams(window.location.search).get('project')
  if (startId && PROJECTS[startId]) {
    history.replaceState({ project: startId, direct: true }, '', window.location.href)
    show(startId)
  }

  return {
    open,
    close,
    get current() { return current },
    get isOpen() { return current !== null },
    get isWalking() { return walking },
    sheet,
    root,
    tourControls: root.querySelector('.project-panel__tour'),
    scrubBar: root.querySelector('.project-panel__scrub'),
    get isLoading() { return root.classList.contains('is-loading') },
    // whatever scrolls in the open project: its page, or Comh's own panel
    scroller() {
      if (current === null) return null
      return PROJECTS[current].exhibition ? exhibition : frame.contentDocument?.scrollingElement ?? null
    },
    // Comh's walk-through on film, for autoplay: the exhibition itself is far too big to load in passing
    readyFilm() { walkFilm.preload = 'auto' },
    showFilm() {
      if (current === null || !PROJECTS[current].exhibition) return null
      walk.hidden = false
      walkFilm.currentTime = 0
      return walkFilm
    },
    hideFilm() {
      walk.hidden = true
      walkFilm.pause()
    },
    setProgress(share) {
      progress.style.transform = `scaleX(${share})`
      progress.parentElement.setAttribute('aria-valuenow', Math.round(share * 100))
    },
  }
}
