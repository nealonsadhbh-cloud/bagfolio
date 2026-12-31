// WHILE THE BAG LOADS: a pale shape of it, where the real one is about to be, slowly fills with leather from
// the foot up. When the model is ready it fills the rest of the way and gives over to it. The picture is in
// index.html, so it is there before any of this script has arrived.

const root = document.querySelector('.bag-loader')
const SHOWS_AT = 250 // ms from the start before it fades in (index.html): a visit quicker than that never sees it
const TOP_UP = 600 // ms, the last of the filling
const FADE = 800
let done = !root

// ready is called once the picture has gone, and the bag can start to move
export function bagPacked(ready) {
  if (done) return ready?.()
  done = true
  if (!(root.getAnimations()[0]?.currentTime > SHOWS_AT)) {
    document.body.classList.remove('bag-packing')
    root.remove()
    return ready?.()
  }
  const full = root.animate(
    [{ '--fill': getComputedStyle(root).getPropertyValue('--fill') }, { '--fill': '100%' }],
    { duration: TOP_UP, easing: 'ease-in-out', fill: 'forwards' }
  )
  full.onfinish = () => {
    document.body.classList.replace('bag-packing', 'bag-packed')
    setTimeout(() => {
      document.body.classList.remove('bag-packed')
      root.remove()
      ready?.()
    }, FADE)
  }
}
