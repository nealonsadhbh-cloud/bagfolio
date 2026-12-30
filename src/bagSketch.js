// THE BAG AS A DRAWING: while a project is open the bag loses its colour and its surface breaks up
// into a fashion flat: a crisp outline, finer inside lines, dashed stitching and grey on the back
// strap. The charms keep flat colour inside a heavier outline, so they are easy to pick out.
// The lines come from the bag's real shape (its depth), so it still turns and the charms still
// swing. It is not the "How I built this" look, which shows the model's wireframe on blue.

import * as THREE from 'three'

const IN_TIME = 1700
const OUT_TIME = 1100
const CHARM_LAYER = 1

// two steps: the first finds the lines, the second smooths them and lays them over the fills, so
// every stroke keeps an even weight and a soft edge
const shared = /* glsl */ `
  #include <common>
  uniform sampler2D tInk;
  uniform sampler2D tColour;
  uniform sampler2D tDepth;
  uniform sampler2D tCharms;  // depth of the charms on their own
  uniform vec2 size;
  uniform vec2 clip;          // camera near, far
  uniform float worldPx;      // world size of one pixel, one unit from the camera
  uniform float density;      // device pixels per css pixel
  uniform float progress;
  uniform vec3 paper;
  uniform mat4 bagFromClip;
  varying vec2 vUv;

  const vec3 INK = vec3(.011, .010, .011);
  const float CHARM_QUIET = .3;  // 0 leaves the charms at full colour, 1 makes them grey
  const vec3 LUM = vec3(.3, .59, .11);

  float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p){
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p){ return noise(p) * .55 + noise(p * 2.1 + 7.) * .3 + noise(p * 4.3 + 3.) * .15; }

  float toZ(float d){ return d >= 1. ? 12. : clip.x * clip.y / (clip.y - (clip.y - clip.x) * d); }
  float depthAt(vec2 px){ return toZ(texture2D(tDepth, px / size).x); }
  float lumAt(vec2 px){ return sqrt(dot(texture2D(tColour, px / size).rgb, LUM)); }
  float charmAt(vec2 px){
    float d = texture2D(tCharms, px / size).x;
    return d < 1. && toZ(d) < depthAt(px) + .004 ? 1. : 0.;
  }
  // a small ring of samples, for soft edges and for the clear gap round each charm
  float charmNear(vec2 p, float r){
    float d = r * .707;
    return max(max(max(charmAt(p + vec2(r, 0)), charmAt(p - vec2(r, 0))), max(charmAt(p + vec2(0, r)), charmAt(p - vec2(0, r)))),
               max(max(charmAt(p + d), charmAt(p - d)), max(charmAt(p + vec2(d, -d)), charmAt(p + vec2(-d, d)))));
  }

  // how sharply the shape bends here, flat being zero; positive on the near side of an edge
  vec2 bend(vec2 p, float w){
    float z = depthAt(p);
    vec2 x = vec2(w, 0), y = vec2(0, w), d = vec2(w * .707), e = vec2(w * .707, -w * .707);
    vec4 b = vec4(depthAt(p + x) + depthAt(p - x), depthAt(p + y) + depthAt(p - y),
                  depthAt(p + d) + depthAt(p - d), depthAt(p + e) + depthAt(p - e)) - 2. * z;
    b /= z * worldPx * w;
    vec4 a = abs(b);
    return vec2(max(max(b.x, b.y), max(b.z, b.w)), max(max(a.x, a.y), max(a.z, a.w)));
  }

`

const linesShader = shared + /* glsl */ `
  void main(){
    vec2 px = vUv * size;
    float raw = texture2D(tDepth, vUv).x;
    float on = raw < 1. ? 1. : 0.;
    float charm = charmAt(px);
    vec4 local = bagFromClip * vec4(vUv * 2. - 1., raw * 2. - 1., 1.);
    vec3 at = local.xyz / local.w;

    float outer = smoothstep(7., 13., bend(px, 1.25 * density).x) * (1. - charm);
    float inner = smoothstep(2.4, 4.4, bend(px, .5 * density).y);

    // white thread on the leather becomes a row of fine dashes
    float thread = smoothstep(.42, .62, lumAt(px)) * (1. - charm);
    float nearThread = 0.;
    for (int i = 0; i < 4; i++) {
      float t = float(i) * 1.5708 + .785;
      nearThread = max(nearThread, smoothstep(.36, .5, lumAt(px + vec2(cos(t), sin(t)) * 2. * density)));
    }
    nearThread *= 1. - charm;

    float strap = step(.175, at.y) * (1. - charm);
    thread *= mix(1., .5, strap);
    float ink = max(outer, max(inner * mix(.6, .34, charm) * (1. - nearThread), thread * .66));
    // the bag's own lines stop just short of a charm, the way an illustrator would leave a gap
    float gap = (1. - charm) * charmNear(px, 2.8 * density);
    ink *= (1. - gap) * on;
    // and each charm is outlined round the outside, so small ones keep all their colour
    ink = max(ink, (1. - charm) * charmNear(px, .8 * density));

    gl_FragColor = vec4(ink, charm, strap * step(at.z, -.004), on);
  }
`

const drawingShader = shared + /* glsl */ `
  void main(){
    vec2 px = vUv * size, cs = px / density;
    vec3 colour = texture2D(tColour, vUv).rgb;
    vec2 h = .6 / size, g = vec2(h.x, -h.y);
    vec4 soft = (texture2D(tInk, vUv + h) + texture2D(tInk, vUv - h) + texture2D(tInk, vUv + g) + texture2D(tInk, vUv - g)) * .25;
    float ink = min(soft.x * 1.45, 1.), charm = soft.y, on = soft.w;

    vec3 fill = mix(vec3(.99), vec3(.6), soft.z);  // the back strap shows its lining side
    // charms: their own colour in flat tones, quietened so the project stays the brightest thing
    float tone = lumAt(px);
    float flatTone = (floor(tone * 4.) + .5) / 4.;
    vec3 hue = colour / max(dot(colour, LUM), .004);
    vec3 marker = clamp(hue * pow(mix(tone, flatTone, .5), 2.) * 1.12 + .012, 0., 1.);
    marker = mix(marker, vec3(dot(marker, LUM)), CHARM_QUIET);
    marker = mix(marker, vec3(1.), .03);
    fill = mix(fill, marker, charm);
    vec3 drawing = mix(mix(paper, fill, on), INK, ink);

    // colour drains first, then the surface breaks up in patches; the lines are there before it goes
    vec3 drained = mix(colour, vec3(dot(colour, LUM)), smoothstep(0., .5, progress) * on * (1. - charm));
    drained = mix(drained, INK, ink * smoothstep(.12, .5, progress) * .8);
    float patchy = fbm(cs * .02) * .7 + noise(cs * .35) * .3;
    float gone = smoothstep(patchy - .12, patchy + .12, smoothstep(.2, 1., progress) * 1.25 - .125);

    gl_FragColor = vec4(mix(drained, drawing, gone), 1.);
    #include <colorspace_fragment>
  }
`

export function createBagSketch({ renderer, scene, camera, paper }) {
  const makeTarget = (samples) => new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    samples,
    depthTexture: new THREE.DepthTexture(1, 1, THREE.FloatType),
  })
  const whole = makeTarget(4)
  const charms = makeTarget(0)
  const lines = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false })
  const uniforms = {
    tInk: { value: null },
    tColour: { value: whole.texture },
    tDepth: { value: whole.depthTexture },
    tCharms: { value: charms.depthTexture },
    size: { value: new THREE.Vector2(1, 1) },
    clip: { value: new THREE.Vector2(0.1, 1000) },
    worldPx: { value: 0.001 },
    density: { value: 1 },
    progress: { value: 0 },
    paper: { value: paper },
    bagFromClip: { value: new THREE.Matrix4() },
  }
  const makeMaterial = (fragmentShader) => new THREE.ShaderMaterial({
    uniforms,
    fragmentShader,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    depthTest: false,
    depthWrite: false,
  })
  const linesMaterial = makeMaterial(linesShader)
  const drawingMaterial = makeMaterial(drawingShader)
  const page = new THREE.Scene()
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), linesMaterial)
  quad.frustumCulled = false
  page.add(quad)
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)

  const restRatio = renderer.getPixelRatio()
  let time = 0
  let last = performance.now()
  let drawnAt = 0

  return {
    // 0 is the leather bag, 1 the finished drawing
    get amount() { return THREE.MathUtils.smoothstep(time, 0, 1) },
    finish() { time = 1 },
    addCharm(mesh) { mesh.layers.enable(CHARM_LAYER) },
    update(open) {
      const now = performance.now()
      const step = Math.min(now - last, 120)
      last = now
      time = THREE.MathUtils.clamp(time + (open ? step / IN_TIME : -step / OUT_TIME), 0, 1)
    },
    // `seen` is the part of the window the bag shows in, in css pixels from the bottom left: once the
    // project is open there is no need to draw what its panel covers
    render(bag, seen) {
      // fine lines are drawn at twice the size so they stay smooth; the leather bag keeps its usual setting
      const ratio = time > 0 ? Math.max(restRatio, 2) : restRatio
      if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio)
      if (time === 0 || !bag) {
        renderer.render(scene, camera)
        return
      }
      renderer.getDrawingBufferSize(uniforms.size.value)
      const settled = time === 1
      const resized = whole.width !== uniforms.size.value.x || whole.height !== uniforms.size.value.y
      if (settled && !resized && performance.now() - drawnAt < 28) return  // the bag turns slowly; 30 a second is plenty
      drawnAt = performance.now()
      const { x: width, y: height } = uniforms.size.value
      whole.setSize(width, height)
      charms.setSize(width, height)
      lines.setSize(width, height)
      // what is outside this part stays as it was last drawn, so a new window size is drawn whole first
      const part = settled && !resized && seen
      ;[whole, charms, lines].forEach((target) => {
        target.scissorTest = !!part
        if (part) target.scissor.set(0, seen.y * ratio, seen.width * ratio, seen.height * ratio)
      })
      uniforms.density.value = ratio
      uniforms.clip.value.set(camera.near, camera.far)
      uniforms.worldPx.value = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / camera.zoom / height
      uniforms.progress.value = this.amount
      renderer.setRenderTarget(whole)
      renderer.render(scene, camera)
      uniforms.bagFromClip.value.copy(bag.matrixWorld).invert()
        .multiply(camera.matrixWorld).multiply(camera.projectionMatrixInverse)
      const layers = camera.layers.mask
      camera.layers.set(CHARM_LAYER)
      renderer.setRenderTarget(charms)
      renderer.render(scene, camera)
      camera.layers.mask = layers
      quad.material = linesMaterial
      uniforms.tInk.value = null
      renderer.setRenderTarget(lines)
      renderer.render(page, flat)
      quad.material = drawingMaterial
      uniforms.tInk.value = lines.texture
      renderer.setRenderTarget(null)
      renderer.render(page, flat)
    },
  }
}
