// THE LAST WORD of the tour: back at the bag, the name and title in the corner turn over, once, like a
// sign: "Charmed? Let's work together". Clicking it opens the contact card, and a small label under Contact
// says so too. The label goes with the visitor's first click, key or scroll. The sign turns back to the
// name when they open something else.
// in ms: the bag has all but settled when the sign turns; its own timing is in style.css
const TURN = 450
const LABEL = 1900
const STOPS = ['pointerdown', 'keydown', 'wheel', 'touchstart']

// sign is the name and title; left is called at the visitor's first move
export function createCharmed({ sign, contact, openContact, left }) {
  const touch = window.matchMedia('(hover: none)').matches
  const root = document.createElement('div')
  root.className = 'charmed'
  root.hidden = true
  root.innerHTML = `<button class="intro__note charmed__card" type="button">${touch ? 'Tap' : 'Click'} <span>Contact</span> to get in touch</button>`
  document.body.append(root)
  const label = root.querySelector('.charmed__card')
  const signButton = sign.querySelector('.name-sign__open')
  let timers = []
  let up = false // the label, and the bag held still
  let turned = false // the sign

  // under Contact, its point at the middle of the word
  function place() {
    const box = contact.getBoundingClientRect()
    const x = Math.max(12, Math.min(box.left - 6, window.innerWidth - label.offsetWidth - 12))
    label.style.translate = `${x.toFixed(1)}px ${(box.bottom + 11).toFixed(1)}px`
    label.style.setProperty('--tip', `${(box.left + box.width / 2 - x - 4).toFixed(1)}px`)
  }

  function turn(to) {
    if (turned === to) return
    turned = to
    sign.classList.toggle('is-turned', to)
    signButton.hidden = !to
  }

  function hide() {
    if (!up) return
    up = false
    timers.forEach(clearTimeout)
    root.classList.remove('is-card')
    contact.classList.remove('is-shown')
    window.removeEventListener('resize', place)
    STOPS.forEach((type) => window.removeEventListener(type, stop, true))
    timers = [setTimeout(() => { root.hidden = true }, 500)]
    left()
  }

  function stop(event) {
    // a key may be on its way to the label or the sign, and a press on them is its own click
    if (root.contains(event.target) || signButton.contains(event.target) || event.key === 'Tab' || event.key === 'Shift') return
    hide()
  }

  function show() {
    timers.forEach(clearTimeout)
    up = true
    root.hidden = false
    timers = [
      setTimeout(() => turn(true), TURN),
      setTimeout(() => {
        place()
        root.classList.add('is-card')
        contact.classList.add('is-shown')
      }, LABEL),
    ]
    window.addEventListener('resize', place)
    STOPS.forEach((type) => window.addEventListener(type, stop, { capture: true, passive: true }))
  }

  for (const button of [label, signButton]) {
    button.addEventListener('click', (event) => {
      hide()
      openContact(event)
    })
  }

  return {
    show,
    // called as the page is drawn: elsewhere is true once something other than the bag is open
    tick(elsewhere) { if (turned && elsewhere) turn(false) },
    get isUp() { return up },
  }
}
