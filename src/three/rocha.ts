import * as THREE from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { sorteio } from '../domain/fratura'

/* ---------- Ruído ---------- */
const TAB = (() => { const r = sorteio(91), t = new Float32Array(4096); for (let i = 0; i < 4096; i++) t[i] = r(); return t })()
const em = (x: number, y: number, z: number) => TAB[((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) & 4095]
const cu = (t: number) => t * t * (3 - 2 * t)

/** Ruído suave em 3D, de 0 a 1. */
export function ruido(x: number, y: number, z: number) {
  const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z), u = cu(x - a), v = cu(y - b), w = cu(z - c)
  const m = (p: number, q: number, t: number) => p + (q - p) * t
  return m(
    m(m(em(a, b, c), em(a + 1, b, c), u), m(em(a, b + 1, c), em(a + 1, b + 1, c), u), v),
    m(m(em(a, b, c + 1), em(a + 1, b, c + 1), u), m(em(a, b + 1, c + 1), em(a + 1, b + 1, c + 1), u), v), w)
}

/* ---------- Textura de pedra, feita por código e sem emenda ----------
   R e G = relevo | B = altura (frestas escuras) | A = aspereza (partes molhadas) */
export function texturaDePedra(n: number) {
  const alt = new Float32Array(n * n)
  const camada = (x: number, y: number, p: number, s: number) => {
    const fx = (x / n) * p, fy = (y / n) * p, a = Math.floor(fx), b = Math.floor(fy), u = cu(fx - a), v = cu(fy - b)
    const q = (i: number, j: number) => em(i % p, j % p, s)
    return (q(a, b) * (1 - u) + q(a + 1, b) * u) * (1 - v) + (q(a, b + 1) * (1 - u) + q(a + 1, b + 1) * u) * v
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let h = 0, f = 0.5
    for (let o = 0; o < 7; o++) { const c = camada(x, y, 4 << o, o); h += (o > 1 && o < 5 ? 1 - Math.abs(c * 2 - 1) : c) * f; f *= 0.58 }
    const fenda = Math.abs(camada(x, y, 5, 20) + camada(x, y, 11, 21) * 0.5 + camada(x, y, 34, 22) * 0.34 + camada(x, y, 90, 23) * 0.12 - 0.98)
    alt[y * n + x] = h * 0.72 - Math.max(0, 1 - fenda * 34) * 0.16
  }
  const d = new Uint8Array(n * n * 4), k = n / 52
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, h = alt[i]
    const dx = alt[y * n + ((x + 1) % n)] - alt[y * n + ((x + n - 1) % n)], dy = alt[((y + 1) % n) * n + x] - alt[((y + n - 1) % n) * n + x]
    const b = (v: number) => Math.max(0, Math.min(255, v * 255))
    d[i * 4] = b(0.5 - dx * k * 0.5); d[i * 4 + 1] = b(0.5 - dy * k * 0.5); d[i * 4 + 2] = b(h); d[i * 4 + 3] = b(0.3 + camada(x, y, 7, 30) * 0.5 + h * 0.25)
  }
  const t = new THREE.DataTexture(d, n, n)
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter
  t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true
  return t
}

/* ---------- Material: a textura é projetada pelos três lados, sem esticar ---------- */
export const VARIAVEIS = /* glsl */ `varying vec3 vPl; varying vec3 vNl; varying mat3 vMl;`
export const PEDRA_FRAG = /* glsl */ `
  uniform sampler2D uPedra; uniform float uEscala;
  ${VARIAVEIS}
  vec4 pedraCor; vec3 pedraRelevo;
  void lerPedra() {
    vec3 w = pow(abs(normalize(vNl)), vec3(5.)); w /= dot(w, vec3(1.));
    vec4 x = texture2D(uPedra, vPl.zy * uEscala), y = texture2D(uPedra, vPl.xz * uEscala), z = texture2D(uPedra, vPl.xy * uEscala);
    pedraCor = x * w.x + y * w.y + z * w.z;
    pedraRelevo = w.x * vec3(0., x.g - .5, x.r - .5) + w.y * vec3(y.r - .5, 0., y.g - .5) + w.z * vec3(z.rg - .5, 0.);
  }`

/** Teto de brilho: luz colada na pedra não vira clarão branco. */
export const TETO = 'outgoingLight *= min(1., 1.6 / max(.001, max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b))));'

export function materialDePedra(tex: THREE.Texture, escala: number) {
  const m = new THREE.MeshStandardMaterial({ color: 0xb4b0b6, roughness: 1, metalness: 0.05 })
  m.onBeforeCompile = (s) => {
    s.uniforms.uPedra = { value: tex }; s.uniforms.uEscala = { value: escala }
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${VARIAVEIS}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vNl = normal;
        #ifdef USE_INSTANCING
          mat3 mi = mat3(instanceMatrix); vMl = normalMatrix * mi; vPl = position * length(mi[0]) + float(gl_InstanceID % 17) * 1.7;
        #else
          vMl = normalMatrix; vPl = position;
        #endif`)
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${PEDRA_FRAG}`)
      .replace('#include <color_fragment>', `lerPedra(); diffuseColor.rgb *= mix(.12, 1.2, smoothstep(.3, .95, pedraCor.b));`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = clamp(pedraCor.a * 1.05 - .12, .2, 1.);`)
      .replace('#include <normal_fragment_maps>', `normal = normalize(vMl * normalize(normalize(vNl) + pedraRelevo * 2.2));`)
      .replace('#include <opaque_fragment>', `${TETO}\n#include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => 'pedra'
  return m
}

/** Pedra lascada: uma esfera cortada por planos, com relevo por cima. */
export function geometriaDeRocha(semente: number, detalhe: number) {
  const r = sorteio(semente * 7919 + 3)
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, detalhe)
  g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-4)
  const planos = Array.from({ length: 13 }, () => ({ n: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), d: 0.5 + r() * 0.32 }))
  const p = g.attributes.position, v = new THREE.Vector3(), q = new THREE.Vector3(1, 0.65 + r() * 0.35, 0.7 + r() * 0.5)
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    for (const c of planos) { const e = v.dot(c.n) - c.d; if (e > 0) v.addScaledVector(c.n, -e * 0.94) }
    const k = 1 + (ruido(v.x * 3 + semente, v.y * 3, v.z * 3) - 0.5) * 0.16 + (ruido(v.x * 9, v.y * 9 + semente, v.z * 9) - 0.5) * 0.05
    v.multiplyScalar(k).multiply(q); p.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  return g
}
