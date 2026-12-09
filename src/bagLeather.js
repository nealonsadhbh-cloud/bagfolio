import * as THREE from 'three'
import { OPEN_WIDTH_GLSL } from './bagZipper.js'

// Leather effects for the scroll story:
//   - a hole opens in the leather between the parted zipper teeth
//   - a lit lining inside the bag shows through the hole and surrounds the camera on the dive.
//
// "Rest space" is world space with the bag unrotated (see bagZipper.js).

const BAG_OFFSET = new THREE.Vector3(0, -2.6, 0)
const BAG_SCALE = 4.5
// Only the top of the bag is cut; the handles rise above this and are left alone.
const OPENING_MAX_Y = -1.66

const restFromBag = new THREE.Matrix4()
  .makeTranslation(BAG_OFFSET.x, BAG_OFFSET.y, BAG_OFFSET.z)
  .multiply(new THREE.Matrix4().makeScale(BAG_SCALE, BAG_SCALE, BAG_SCALE))
const bagFromRest = restFromBag.clone().invert()

export function rigLeather(bagModel, lensUniforms) {
  bagModel.updateMatrixWorld(true)
  const leather = bagModel.getObjectByName('Bag')?.children.find((child) => child.material?.name === 'Leather')
  const sewing = bagModel.getObjectByName('Sewing')
  if (!leather || !sewing) {
    console.warn('Bag leather not found in model')
    return null
  }

  function patch(mesh) {
    const toRest = restFromBag.clone()
      .multiply(bagModel.matrixWorld.clone().invert().multiply(mesh.matrixWorld))
    mesh.material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, lensUniforms, { rigToRest: { value: toRest } })
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>
          uniform mat4 rigToRest;
          varying vec3 vRigRest;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vRigRest = (rigToRest * vec4(transformed, 1.0)).xyz;`)
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
          uniform float zipLensStart;
          uniform float zipLensEnd;
          uniform float zipLensFull;
          uniform float zipHalfWidth;
          varying vec3 vRigRest;
          ${OPEN_WIDTH_GLSL}`)
        .replace('void main() {', `void main() {
          // The opening between the parted zipper teeth (same lens as bagZipper.js).
          if (vRigRest.y > -1.95 && vRigRest.y < ${OPENING_MAX_Y.toFixed(2)} &&
              abs(vRigRest.z) < zipOpenWidth(vRigRest.x)) discard;`)
    }
    mesh.material.needsUpdate = true
  }

  patch(leather)
  patch(sewing)

  const lining = createLining()
  lining.geometry.applyMatrix4(bagFromRest)
  bagModel.add(lining)

  // The model has a thin fabric divider down the middle of the bag; it would show as a
  // dark stripe through the opening.
  const divider = bagModel.getObjectByName('Bag')?.children.find((child) => child.material?.name === 'Fabric')

  return {
    lining,
    setOpen(open) {
      if (divider) divider.visible = !open
    }
  }
}

// A soft rounded pouch just inside the leather, seen from the inside.
function createLining() {
  const ALONG = 48
  const AROUND = 40
  const HALF_LENGTH = 0.74
  const CENTER_Y = -2.12
  const RADIUS_Y = 0.34
  const RADIUS_Z = 0.13

  const positions = []
  const colors = []
  const uvs = []
  const indices = []
  const color = new THREE.Color()
  const top = new THREE.Color(0x4a3428)
  const bottom = new THREE.Color(0x0b0705)

  for (let i = 0; i <= ALONG; i++) {
    const t = i / ALONG * 2 - 1
    const size = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 6)), 0.3)
    for (let j = 0; j <= AROUND; j++) {
      const angle = j / AROUND * Math.PI * 2
      const y = CENTER_Y + RADIUS_Y * size * Math.sin(angle)
      const z = RADIUS_Z * size * Math.cos(angle)
      positions.push(t * HALF_LENGTH, y, z)
      // Darker towards the floor and the ends, as if lit through the opening.
      const light = THREE.MathUtils.smoothstep(y, CENTER_Y - RADIUS_Y, CENTER_Y + RADIUS_Y) * (0.45 + 0.55 * size)
      color.copy(bottom).lerp(top, light)
      colors.push(color.r, color.g, color.b)
      uvs.push(t * 6, j / AROUND * 3)
      if (i < ALONG && j < AROUND) {
        const a = i * (AROUND + 1) + j
        const b = a + AROUND + 1
        indices.push(a, a + 1, b, b, a + 1, b + 1)
      }
    }
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()

  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    map: createTwillTexture(),
    roughness: 0.85,
    metalness: 0,
    side: THREE.BackSide
  }))
  mesh.name = 'Bag lining'
  mesh.raycast = () => {}
  mesh.userData.skipBlueprint = true
  return mesh
}

// Fine diagonal weave so the lining reads as fabric up close.
function createTwillTexture() {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  context.fillStyle = '#b9ada5'
  context.fillRect(0, 0, size, size)
  for (let i = -size; i < size * 2; i += 4) {
    context.strokeStyle = i % 8 === 0 ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.18)'
    context.lineWidth = 1.5
    context.beginPath()
    context.moveTo(i, 0)
    context.lineTo(i + size, size)
    context.stroke()
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}
