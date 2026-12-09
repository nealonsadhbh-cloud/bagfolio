import * as THREE from 'three'

// Rigs the zipper that is already on the bag model so it can be opened.
//
// In the optimised bag.glb the zipper (teeth, tape stitching, slider and pull) is merged
// into the 'Sewing' mesh along with the bag's other stitching. This splits it back out:
//   - teeth and tape stitches get a path position and a side, and a vertex shader parts
//     them behind the slider
//   - the slider and pull become one rigid piece that travels along the zipper's path.
//
// "Rest space" below is world space with the bag unrotated: main.js places the bag root at
// (0, -2.6, 0) at scale 4.5. The zipper runs in the x/y plane at z = 0: up the left end,
// across the top and down the right end.

const BAG_OFFSET = new THREE.Vector3(0, -2.6, 0)
const BAG_SCALE = 4.5
const ZIPPER_MAX_Y = -1.69
const PATH_CENTER_Y = -2.6

// Half-width of the open gap at a rest-space x. The gap opens from where the zipper comes
// onto the top of the bag, holds a steady width, and narrows to a V at the slider.
// Shared by the teeth (here) and the hole in the leather (bagLeather.js).
export const OPEN_WIDTH_GLSL = `
  float zipOpenWidth(float x) {
    if (zipLensEnd - zipLensStart <= 0.001 || x <= zipLensStart || x >= zipLensEnd) return 0.0;
    return zipHalfWidth *
      smoothstep(0.0, 0.25, x - zipLensStart) *
      smoothstep(0.0, zipLensFull, zipLensEnd - x);
  }
`

export function rigModelZipper(bagModel) {
  const sewing = bagModel.getObjectByName('Sewing')
  if (!sewing?.isMesh || !sewing.geometry.index) {
    console.warn('Bag zipper not found in model')
    return null
  }

  const geometry = sewing.geometry
  const positions = geometry.attributes.position
  const index = geometry.index

  bagModel.updateMatrixWorld(true)
  const restFromBag = new THREE.Matrix4()
    .makeTranslation(BAG_OFFSET.x, BAG_OFFSET.y, BAG_OFFSET.z)
    .multiply(new THREE.Matrix4().makeScale(BAG_SCALE, BAG_SCALE, BAG_SCALE))
  const bagFromRest = restFromBag.clone().invert()
  const meshToBag = bagModel.matrixWorld.clone().invert().multiply(sewing.matrixWorld)
  const toRest = restFromBag.clone().multiply(meshToBag)
  const fromRest = toRest.clone().invert()

  // Connected pieces of the merged mesh (vertices are split at UV seams, so join by position).
  const parents = Int32Array.from({ length: positions.count }, (_, i) => i)
  const find = (i) => {
    while (parents[i] !== i) {
      parents[i] = parents[parents[i]]
      i = parents[i]
    }
    return i
  }
  const join = (a, b) => { parents[find(b)] = find(a) }
  const byPosition = new Map()
  for (let i = 0; i < positions.count; i++) {
    const key = `${positions.getX(i).toFixed(5)},${positions.getY(i).toFixed(5)},${positions.getZ(i).toFixed(5)}`
    if (byPosition.has(key)) join(i, byPosition.get(key))
    else byPosition.set(key, i)
  }
  for (let i = 0; i < index.count; i += 3) {
    join(index.getX(i), index.getX(i + 1))
    join(index.getX(i), index.getX(i + 2))
  }

  const pieces = new Map()
  const point = new THREE.Vector3()
  for (let i = 0; i < positions.count; i++) {
    const root = find(i)
    point.fromBufferAttribute(positions, i).applyMatrix4(toRest)
    let piece = pieces.get(root)
    if (!piece) {
      piece = { count: 0, min: point.clone(), max: point.clone() }
      pieces.set(root, piece)
    }
    piece.count++
    piece.min.min(point)
    piece.max.max(point)
  }

  const teeth = []
  const stitches = []
  const sliderRoots = new Set()
  pieces.forEach((piece, root) => {
    piece.root = root
    piece.center = piece.min.clone().add(piece.max).multiplyScalar(0.5)
    const size = piece.max.clone().sub(piece.min)
    const z = Math.abs(piece.center.z)
    if (piece.center.y > ZIPPER_MAX_Y) return
    if (piece.count > 500 && z < 0.01) sliderRoots.add(root)
    else if (piece.count <= 500 && z < 0.008 && size.length() < 0.03) teeth.push(piece)
    else if (piece.count <= 500 && z > 0.02 && z < 0.04 && size.length() < 0.03) stitches.push(piece)
  })
  if (teeth.length < 50 || sliderRoots.size === 0) {
    console.warn('Bag zipper parts not recognised in model')
    return null
  }

  // Path along the zipper: tooth centres ordered from the bottom of the left end, smoothed.
  const ordered = teeth
    .map((piece) => piece.center)
    .sort((a, b) => Math.atan2(b.y - PATH_CENTER_Y, b.x) - Math.atan2(a.y - PATH_CENTER_Y, a.x))
  const path = []
  for (let i = 0; i < ordered.length; i += 3) {
    const sum = new THREE.Vector2()
    let n = 0
    for (let j = Math.max(0, i - 4); j <= Math.min(ordered.length - 1, i + 4); j++) {
      sum.x += ordered[j].x
      sum.y += ordered[j].y
      n++
    }
    path.push(sum.divideScalar(n))
  }
  const lengths = [0]
  for (let i = 1; i < path.length; i++) {
    lengths.push(lengths[i - 1] + path[i].distanceTo(path[i - 1]))
  }
  const pathLength = lengths[lengths.length - 1]

  function nearestS(x, y) {
    const p = new THREE.Vector2(x, y)
    let best = Infinity
    let bestS = 0
    const segment = new THREE.Vector2()
    const offset = new THREE.Vector2()
    for (let i = 1; i < path.length; i++) {
      segment.subVectors(path[i], path[i - 1])
      const lengthSq = segment.lengthSq() || 1e-9
      const t = THREE.MathUtils.clamp(offset.subVectors(p, path[i - 1]).dot(segment) / lengthSq, 0, 1)
      const distance = offset.copy(path[i - 1]).addScaledVector(segment, t).distanceToSquared(p)
      if (distance < best) {
        best = distance
        bestS = lengths[i - 1] + t * (lengths[i] - lengths[i - 1])
      }
    }
    return bestS
  }

  function locate(s) {
    s = THREE.MathUtils.clamp(s, 0, pathLength)
    let i = 1
    while (i < lengths.length - 1 && lengths[i] < s) i++
    const t = (s - lengths[i - 1]) / ((lengths[i] - lengths[i - 1]) || 1)
    return { i, t }
  }

  function pointAt(s, target = new THREE.Vector3()) {
    const { i, t } = locate(s)
    return target.set(
      THREE.MathUtils.lerp(path[i - 1].x, path[i].x, t),
      THREE.MathUtils.lerp(path[i - 1].y, path[i].y, t),
      0
    )
  }

  function angleAt(s) {
    const { i } = locate(s)
    const a = path[Math.max(0, i - 2)]
    const b = path[Math.min(path.length - 1, i + 1)]
    return Math.atan2(b.y - a.y, b.x - a.x)
  }

  // Path position along the top of the bag closest to a given x.
  function sAtTopX(x) {
    let bestS = 0
    let best = Infinity
    path.forEach((p, i) => {
      if (p.y < -1.85) return
      const distance = Math.abs(p.x - x)
      if (distance < best) {
        best = distance
        bestS = lengths[i]
      }
    })
    return bestS
  }

  // Split the merged mesh.
  const zipS = new Float32Array(positions.count)
  const zipSide = new Float32Array(positions.count)
  const zipRoots = new Map()
  ;[...teeth, ...stitches].forEach((piece) => {
    zipRoots.set(piece.root, {
      s: nearestS(piece.center.x, piece.center.y),
      side: Math.sign(piece.center.z) || 1
    })
  })
  for (let i = 0; i < positions.count; i++) {
    const info = zipRoots.get(find(i))
    if (info) {
      zipS[i] = info.s
      zipSide[i] = info.side
    }
  }

  const restIndices = []
  const zipIndices = []
  const sliderIndices = []
  for (let i = 0; i < index.count; i += 3) {
    const root = find(index.getX(i))
    const target = zipRoots.has(root) ? zipIndices : sliderRoots.has(root) ? sliderIndices : restIndices
    target.push(index.getX(i), index.getX(i + 1), index.getX(i + 2))
  }

  function subMesh(indices, material, name) {
    const subGeometry = geometry.clone()
    subGeometry.setIndex(indices)
    const mesh = new THREE.Mesh(subGeometry, material)
    mesh.name = name
    mesh.position.copy(sewing.position)
    mesh.quaternion.copy(sewing.quaternion)
    mesh.scale.copy(sewing.scale)
    return mesh
  }

  // Shared with the leather shader so the hole and the teeth stay in step. Lens values are
  // rest-space x positions along the top of the bag.
  const lensUniforms = {
    zipLensStart: { value: 0 },
    zipLensEnd: { value: 0 },
    zipLensFull: { value: 1 },
    zipHalfWidth: { value: 0 }
  }
  const uniforms = {
    ...lensUniforms,
    zipFrom: { value: 0 },
    zipSlider: { value: 0 },
    zipToRest: { value: toRest },
    zipFromRest: { value: fromRest }
  }

  const zipMaterial = sewing.material.clone()
  zipMaterial.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float zipS;
        attribute float zipSide;
        uniform float zipFrom;
        uniform float zipSlider;
        uniform float zipLensStart;
        uniform float zipLensEnd;
        uniform float zipLensFull;
        uniform float zipHalfWidth;
        uniform mat4 zipToRest;
        uniform mat4 zipFromRest;
        ${OPEN_WIDTH_GLSL}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        if (zipSide != 0.0 && zipS > zipFrom && zipS < zipSlider) {
          vec3 restPosition = (zipToRest * vec4(transformed, 1.0)).xyz;
          float gap = zipOpenWidth(restPosition.x);
          float separation = 0.0035 + gap;
          float z = restPosition.z + zipSide * separation;
          // Follow the bag's rounded top as the teeth move apart, and lift them onto the
          // leather so they stay visible along the edges of the opening.
          restPosition.y -= 4.0 * (z * z - restPosition.z * restPosition.z);
          restPosition.y += 0.006 * smoothstep(0.0, 0.01, gap);
          restPosition.z = z;
          transformed = (zipFromRest * vec4(restPosition, 1.0)).xyz;
        }`)
  }

  const zipGeometryMesh = subMesh(zipIndices, zipMaterial, 'Zipper teeth')
  zipGeometryMesh.geometry.setAttribute('zipS', new THREE.BufferAttribute(zipS, 1))
  zipGeometryMesh.geometry.setAttribute('zipSide', new THREE.BufferAttribute(zipSide, 1))
  zipGeometryMesh.frustumCulled = false
  zipGeometryMesh.renderOrder = 2

  const sliderMesh = subMesh(sliderIndices, sewing.material.clone(), 'Zipper slider')
  sliderMesh.renderOrder = 2

  sewing.geometry = subMesh(restIndices, sewing.material, '').geometry
  sewing.parent.add(zipGeometryMesh, sliderMesh)

  // The slider and pull turn around a point on the path as they travel.
  const sliderCenter = new THREE.Vector3()
  pieces.forEach((piece, root) => {
    if (sliderRoots.has(root)) sliderCenter.add(piece.center.clone().multiplyScalar(piece.count))
  })
  const sliderCount = [...sliderRoots].reduce((sum, root) => sum + pieces.get(root).count, 0)
  sliderCenter.divideScalar(sliderCount)
  const sliderStart = nearestS(sliderCenter.x, sliderCenter.y)
  const sliderStartAngle = angleAt(sliderStart)
  uniforms.zipFrom.value = sliderStart
  uniforms.zipSlider.value = sliderStart
  const sliderPivot = new THREE.Group()
  sliderPivot.name = 'Zipper slider pivot'
  sewing.parent.add(sliderPivot)
  sliderPivot.position.copy(pointAt(sliderStart).applyMatrix4(bagFromRest))
  sliderPivot.attach(sliderMesh)

  const pivotPoint = new THREE.Vector3()

  // slider: path position. The opening runs in x from lensStart to wherever the slider is
  // (capped at lensMax); lensFull is how far behind the slider the gap reaches full width.
  function setState({ slider, lensStart, lensMax, lensFull, halfWidth }) {
    uniforms.zipSlider.value = slider
    pointAt(slider, pivotPoint)
    lensUniforms.zipLensStart.value = lensStart
    lensUniforms.zipLensEnd.value = Math.min(pivotPoint.y > -1.85 ? pivotPoint.x : lensStart, lensMax)
    lensUniforms.zipLensFull.value = lensFull
    lensUniforms.zipHalfWidth.value = halfWidth
    sliderPivot.position.copy(pivotPoint.applyMatrix4(bagFromRest))
    sliderPivot.rotation.z = angleAt(slider) - sliderStartAngle
  }

  return {
    sliderStart,
    pathLength,
    pointAt,
    sAtTopX,
    setState,
    lensUniforms,
    materials: [zipMaterial, sliderMesh.material]
  }
}
