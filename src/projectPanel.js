// PROJECTS OVER THE BAG: a charm opens its project in a panel beside the bag instead of leaving
// for another page. The project pages stay as they are (a shared link still opens one whole); the
// panel shows the same page in a frame, with its own top nav hidden, so each project is edited in
// one place. The address bar follows (?project=commercial), so Back, Escape and shared links work.

export const PROJECTS = {
  comh: { title: 'Comh', kind: 'Exhibition & art', href: '/Comh.html', exhibition: true },
  usk: { title: 'USK', kind: 'AR glasses', href: '/ARGlasses.html' },
  emrld: { title: 'EMRLD', kind: 'Product', href: '/ARGlasses.html#emrld' },
  trivet: { title: 'Trivet', kind: 'Product', href: '/ARGlasses.html#trivet' },
  subzero: { title: 'SubZero', kind: 'Engineering', href: '/SubZero.html' },
  commercial: { title: 'Commercial', kind: 'Client work', href: '/Commercial.html' },
  archive: { title: 'Archive', kind: 'Experiments', href: '/Archive.html' },
}

// the project an old page address stands for, e.g. '/ARGlasses.html#trivet' -> 'trivet'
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

export function createProjectPanel({ onOpen, onClose, onEnterExhibition } = {}) {
  const root = document.createElement('div')
  root.className = 'project-panel'
  root.hidden = true
  root.innerHTML = `
    <div class="project-panel__scrim"></div>
    <section class="project-panel__sheet" role="dialog" aria-modal="false" aria-labelledby="project-panel-title">
      <header class="project-panel__head">
        <div class="project-panel__titles">
          <span class="project-panel__kind"></span>
          <h2 class="project-panel__title" id="project-panel-title"></h2>
        </div>
        <a class="project-panel__full" target="_self">Full page</a>
        <button class="project-panel__close" type="button" aria-label="Close and go back to the bag">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
        </button>
      </header>
      <div class="project-panel__body">
        <iframe class="project-panel__frame" title="Project" loading="eager"></iframe>
        <div class="project-panel__exhibition" hidden>
          <img src="/comh-poster.png" alt="Comh exhibition poster">
          <p>Comh is a virtual exhibition: walk down the street and into the gallery, then look around the
            graphics, the installation and the works.</p>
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
  const full = root.querySelector('.project-panel__full')
  let frame = root.querySelector('.project-panel__frame')
  const exhibition = root.querySelector('.project-panel__exhibition')
  const closeButton = root.querySelector('.project-panel__close')

  let current = null
  let closeTimer = null
  let returnFocus = null

  // each project gets a fresh frame: moving an existing frame to a new page would add a step to the
  // browser's history, and Back would then go through the frame instead of closing the panel
  function loadFrame(src) {
    const next = frame.cloneNode(false)
    next.addEventListener('load', () => {
      if (next === frame) root.classList.remove('is-loading')
    })
    next.setAttribute('src', src)
    frame.replaceWith(next)
    frame = next
  }

  function show(id, { focus = false } = {}) {
    const project = PROJECTS[id]
    if (!project) return
    window.clearTimeout(closeTimer)
    const wasOpen = current !== null
    current = id
    root.hidden = false
    root.dataset.project = id
    kind.textContent = project.kind
    title.textContent = project.title
    full.href = project.href
    exhibition.hidden = !project.exhibition
    frame.hidden = !!project.exhibition
    if (!project.exhibition) {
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

  function hide() {
    if (current === null) return
    current = null
    root.classList.remove('is-on')
    onClose?.()
    closeTimer = window.setTimeout(() => {
      root.hidden = true
      // leave the page so its sounds and animations stop
      const empty = frame.cloneNode(false)
      empty.removeAttribute('src')
      frame.replaceWith(empty)
      frame = empty
    }, OPEN_TIME)
    returnFocus?.focus?.({ preventScroll: true })
    returnFocus = null
  }

  // ADDRESS: opening pushes ?project=id, so Back closes the panel again
  function open(id, options) {
    if (!PROJECTS[id]) return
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

  // put away without a step in history, for when the visitor is leaving for another page anyway
  function dismiss() {
    history.replaceState(null, '', '/')
    hide()
  }

  root.querySelector('.project-panel__enter').addEventListener('click', (event) => {
    if (!onEnterExhibition || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return
    event.preventDefault()
    onEnterExhibition()
  })

  closeButton.addEventListener('click', close)
  root.querySelector('.project-panel__scrim').addEventListener('click', close)
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && current !== null) close()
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

  // a shared link to a project opens it straight away over the bag
  const startId = new URLSearchParams(window.location.search).get('project')
  if (startId && PROJECTS[startId]) {
    history.replaceState({ project: startId, direct: true }, '', window.location.href)
    show(startId)
  }

  return {
    open,
    close,
    dismiss,
    get current() { return current },
    get isOpen() { return current !== null },
    sheet,
  }
}
