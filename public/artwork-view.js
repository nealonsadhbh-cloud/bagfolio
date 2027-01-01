// ARTWORK, LARGER: clicking a piece on the Artwork page opens it over the whole window with its title and
// medium, and the arrows, the arrow keys or a swipe go on to the next. Inside the bag's project window the
// view belongs to the page around it, so it has the full screen and not just the window's width.
const host = window.parent !== window && document.documentElement.classList.contains('is-embedded')
  ? window.parent.document : document
const VIEWER = 'https://unpkg.com/@google/model-viewer/dist/model-viewer.min.js'

const pieces = [...document.querySelectorAll('figure[data-title]')].map((figure) => ({
  figure,
  title: figure.dataset.title,
  medium: figure.dataset.medium,
  image: figure.querySelector('img'),
  model: figure.querySelector('model-viewer'),
}))

const icon = (path) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`
let dialog = null
let at = 0

function build() {
  if (!host.querySelector('link[data-artwork-view]')) {
    const sheet = host.createElement('link')
    sheet.rel = 'stylesheet'
    sheet.href = '/artwork-view.css'
    sheet.dataset.artworkView = ''
    host.head.append(sheet)
  }
  dialog = host.createElement('dialog')
  dialog.className = 'artwork-view'
  dialog.tabIndex = -1
  dialog.setAttribute('aria-label', 'Artwork')
  dialog.innerHTML = `
    <div class="artwork-view__stage"></div>
    <div class="artwork-view__words" aria-live="polite"><p class="artwork-view__title"></p><p class="artwork-view__medium"></p></div>
    <p class="artwork-view__count"></p>
    <button class="artwork-view__button is-back" type="button" aria-label="Previous artwork">${icon('M14.5 5.5 8 12l6.5 6.5')}</button>
    <button class="artwork-view__button is-next" type="button" aria-label="Next artwork">${icon('M9.5 5.5 16 12l-6.5 6.5')}</button>
    <button class="artwork-view__button is-close" type="button" aria-label="Close">${icon('M6 6l12 12M18 6 6 18')}</button>`
  const on = (name, run) => dialog.querySelector(name).addEventListener('click', run)
  on('.is-back', () => show(at - 1))
  on('.is-next', () => show(at + 1))
  on('.is-close', () => dialog.close())
  // the empty space around a piece closes it too
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog || event.target.matches('.artwork-view__stage')) dialog.close()
  })
  // keys are kept from the bag behind, where Escape would close the project as well
  dialog.addEventListener('keydown', (event) => {
    event.stopPropagation()
    if (event.key === 'Escape') {
      event.preventDefault()
      dialog.close()
    }
    if (event.target.localName === 'model-viewer') return // there the arrows turn the sculpture
    if (event.key === 'ArrowLeft') show(at - 1)
    if (event.key === 'ArrowRight') show(at + 1)
  })
  let from = null
  dialog.addEventListener('touchstart', (event) => {
    from = event.touches.length === 1 && !event.target.closest('model-viewer, button') ? event.touches[0].clientX : null
  }, { passive: true })
  dialog.addEventListener('touchend', (event) => {
    const by = from === null ? 0 : event.changedTouches[0].clientX - from
    if (Math.abs(by) > 45) show(at + (by < 0 ? 1 : -1))
    from = null
  })
  dialog.addEventListener('close', () => {
    dialog.querySelector('.artwork-view__stage').replaceChildren()
    pieces[at].figure.querySelector('.art-open')?.focus({ preventScroll: true })
  })
  host.body.append(dialog)
}

function show(index) {
  at = (index + pieces.length) % pieces.length
  const { title, medium, image, model } = pieces[at]
  let piece
  if (model) {
    if (!host.defaultView.customElements.get('model-viewer') && !host.querySelector('script[data-artwork-view]')) {
      const script = host.createElement('script')
      script.type = 'module'
      script.src = VIEWER
      script.dataset.artworkView = ''
      host.head.append(script)
    }
    piece = host.createElement('model-viewer')
    for (const { name, value } of model.attributes) {
      if (!['class', 'style', 'data-tour-show', 'ar-status'].includes(name)) piece.setAttribute(name, value)
    }
  } else {
    piece = host.createElement('img')
    piece.width = image.getAttribute('width')
    piece.height = image.getAttribute('height')
    piece.alt = image.alt
    // the picture already on the page stands in until the larger one is here
    piece.style.backgroundImage = `url("${image.src}")`
    piece.src = image.dataset.large || image.src
  }
  piece.classList.add('artwork-view__piece')
  dialog.querySelector('.artwork-view__stage').replaceChildren(piece)
  dialog.querySelector('.artwork-view__title').textContent = title
  dialog.querySelector('.artwork-view__medium').textContent = medium
  dialog.querySelector('.artwork-view__count').textContent = `${at + 1} of ${pieces.length}`
}

function open(index) {
  if (!dialog) build()
  show(index)
  if (!dialog.open) dialog.showModal()
  dialog.focus() // for the arrow keys, without a ring round the first button
}

pieces.forEach(({ figure, title, image, model }, index) => {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'art-open'
  button.setAttribute('aria-label', `View ${title} larger`)
  button.innerHTML = icon('M14 5h5v5M19 5l-6 6M10 19H5v-5M5 19l6-6')
  button.addEventListener('click', () => open(index))
  figure.append(button)
  if (image) image.addEventListener('click', () => open(index))
  if (model) {
    // a click opens the sculpture; a drag still turns it
    let down = null
    model.addEventListener('pointerdown', (event) => { down = [event.clientX, event.clientY] }, true)
    model.addEventListener('click', (event) => {
      if (down && Math.hypot(event.clientX - down[0], event.clientY - down[1]) < 5) open(index)
    })
  }
})

// it goes when the project behind it does
window.addEventListener('pagehide', () => {
  dialog?.remove()
  dialog = null
})
