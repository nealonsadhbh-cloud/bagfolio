// THE FILMS play while they are on screen, from the moment the page opens. The one at the top has its
// own button to pause it; the quiet loop has none. A film can be held on its first picture for a moment
// first (hold, in ms, from when the page has loaded); it is marked data-waiting until then.
const PLAY_ICON = 'M8 5.5v13l10.5-6.5z'
const PAUSE_ICON = 'M9 6v12M15 6v12'
function playOnScreen(box, name, always = false, hold = 0) {
  const film = box.querySelector('video')
  const button = box.querySelector('.usk-play')
  const still = matchMedia('(prefers-reduced-motion:reduce)')
  let wanted = always || !still.matches
  let seen = false
  function show() {
    button?.setAttribute('aria-label', `${wanted ? 'Pause' : 'Play'} the ${name}`)
    button?.querySelector('path').setAttribute('d', wanted ? PAUSE_ICON : PLAY_ICON)
    if (!wanted || !seen || film.dataset.waiting) film.pause()
    // scrolling away while it starts also ends the play request; only a real refusal turns it off
    else film.play().catch((error) => { if (error.name === 'NotAllowedError') { wanted = false; show() } })
  }
  if (hold) {
    film.dataset.waiting = 'true'
    const start = () => setTimeout(() => { delete film.dataset.waiting; show() }, hold)
    if (document.readyState === 'complete') start()
    else window.addEventListener('load', start, { once: true })
  }
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; show() }, { threshold: .2 }).observe(box)
  if (button) {
    button.hidden = false
    button.addEventListener('click', () => { wanted = !wanted; show() })
  }
  still.addEventListener('change', () => { wanted = always || !still.matches; show() })
  // a film that doesn't loop goes back to its first picture and waits there for the button
  film.addEventListener('ended', () => { wanted = false; film.currentTime = 0; show() })
  return film
}

// at the top: the glasses turn round and go on, then the slopes are seen through the lens, with
// the distance to the turn counting down
(() => {
  const hero = document.querySelector('.usk-hero')
  const hud = hero.querySelector('.usk-hud')
  const metres = hud.querySelector('b')
  const HUD_FROM = 4.6, HUD_TO = 6.1   // seconds into the film
  const film = playOnScreen(hero, 'film', true, 1800) // time to read what they are
  function tick() {
    const t = film.currentTime
    hud.classList.toggle('is-on', t > HUD_FROM && t < HUD_TO)
    metres.textContent = `${Math.round((200 - Math.max(0, t - HUD_FROM) * 100) / 10) * 10} m`
    if (!film.paused) requestAnimationFrame(tick)
  }
  film.addEventListener('play', () => {
    hero.classList.add('is-started')
    requestAnimationFrame(tick)
  })
})();

// IN THE LENS: soft ripples of cold and heat rolling in from above and below, with film grain.
// They move whenever they are on screen. If animations are turned off on
// the computer they still roll, but slower and without the flickering grain.
(() => {
  const box = document.querySelector('.usk-lens')
  const canvas = box.querySelector('canvas')
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false })
  const still = matchMedia('(prefers-reduced-motion:reduce)')

  const turn = box.querySelector('.usk-turn')
  const turns = ['Left in 200 m', 'Left in 150 m', 'Left in 100 m', 'Left in 50 m', 'Turn left', 'Straight on']
  // autoplay goes by once, straight after the film has counted down to 80 m, so it carries on from there
  let touring = false
  document.addEventListener('autoplay', () => {
    touring = true
    turn.textContent = 'Left in 70 m'
  })
  if (!gl) return

  const shader = (type, source) => {
    const s = gl.createShader(type)
    gl.shaderSource(s, source)
    gl.compileShader(s)
    return s
  }
  const program = gl.createProgram()
  gl.attachShader(program, shader(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'))
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, `
    precision highp float;
    uniform vec2 size; uniform float time, dpr, flicker;
    float grain(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + flicker * 43.7) * 43758.5453); }
    vec3 heat(float v){
      vec3 c = vec3(.035, .045, .05);
      c = mix(c, vec3(.02, .36, .38), smoothstep(.04, .36, v));
      c = mix(c, vec3(.98, .36, .1), smoothstep(.28, .6, v));
      c = mix(c, vec3(.47, .5, .98), smoothstep(.5, .8, v));
      return mix(c, vec3(.78, .97, 1.), smoothstep(.76, 1., v));
    }
    void main(){
      vec2 uv = gl_FragCoord.xy / size;
      float wide = min(size.x / size.y, 1.7);
      float x = (uv.x - .5) * wide;
      float y = abs(uv.y - .5) * 2.;            // 0 in the middle, 1 at the top and bottom
      float r = length(vec2(x * .95, 1.35 - y)); // rings centred just past each edge
      float wave = .5 + .5 * cos(r * 21. + time * 1.5);
      float near = smoothstep(1.12, .3, r);      // strongest at the edges, gone by the words
      float v = near * (.3 + .92 * wave) * (1. - .35 * smoothstep(.2, .95, abs(x)));
      v *= smoothstep(.12, .55, y);
      v += (grain(floor(gl_FragCoord.xy / dpr)) - .5) * .085 * (.35 + near);
      gl_FragColor = vec4(heat(clamp(v, 0., 1.)) + (grain(gl_FragCoord.yx) - .5) * .035, 1.);
    }`))
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(gl.getAttribLocation(program, 'p'))
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0)
  const at = (name) => gl.getUniformLocation(program, name)
  const size = at('size'), time = at('time'), dpr = at('dpr'), flicker = at('flicker')

  let raf = 0
  let clock = 1, last = 0
  let seen = false
  function draw(now) {
    const ratio = Math.min(devicePixelRatio || 1, 1.5)
    const w = Math.round(box.clientWidth * ratio), h = Math.round(box.clientHeight * ratio)
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
    gl.viewport(0, 0, w, h)
    gl.uniform2f(size, w, h)
    gl.uniform1f(dpr, ratio)
    if (last) clock += Math.min(now - last, 100) / 1000 * (still.matches && !touring ? .6 : 1)
    last = now
    gl.uniform1f(time, clock)
    gl.uniform1f(flicker, still.matches ? 1 : clock % 7)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    raf = seen ? requestAnimationFrame(draw) : 0
  }
  const start = () => { if (!raf) raf = requestAnimationFrame(draw) }
  new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting
    last = 0
    if (seen) start()
  }).observe(box)
  new ResizeObserver(start).observe(box)

  let n = 0
  setInterval(() => {
    if (!seen || touring) return
    n = (n + 1) % turns.length
    turn.textContent = turns[n]
  }, 1700)
})()

// the snowboarder, riding on a loop beside the portrait
playOnScreen(document.querySelector('.usk-rider'), 'snowboarder', true)
