import * as THREE from 'three'
import { SimplexNoise } from 'three/addons/math/SimplexNoise.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { detalhar } from './acabamento'
import { sorteio, texBacon, texPicles, texTomate } from './texturas'

export type CamadaTipo = 'paoTopo' | 'paoBase' | 'carne' | 'frango' | 'queijo' | 'alface' | 'tomate' | 'cebola' | 'picles' | 'bacon' | 'ovo' | 'molho' | 'palha'

/** Peça pronta: base em y = 0; `altura` é quanto ela ocupa na pilha. O pão tem raio 1. */
export interface Peca { grupo: THREE.Group; altura: number }

const ruidoBase = new SimplexNoise({ random: sorteio(77) })
const ruido = (x: number, y: number, z: number) => ruidoBase.noise3d(x, y, z)
const fbm = (x: number, y: number, z: number) => ruido(x, y, z) * 0.6 + ruido(x * 2.1, y * 2.1, z * 2.1) * 0.3 + ruido(x * 4.3, y * 4.3, z * 4.3) * 0.15
const cor = (c: string) => new THREE.Color(c)
const mistura = (a: THREE.Color, b: THREE.Color, t: number) => a.clone().lerp(b, THREE.MathUtils.clamp(t, 0, 1))
const suave = THREE.MathUtils.smoothstep

let detalhe = 1
export const definirDetalhe = (d: number) => { detalhe = d }

/** Superfície fechada em torno do eixo Y. u dá a volta; v vai do centro de baixo ao centro de cima. */
function superficie(nu: number, nv: number, fn: (u: number, v: number) => [number, number, number]) {
  nu = Math.round(nu * detalhe); nv = Math.round(nv * detalhe)
  const pos: number[] = [], uv: number[] = [], idx: number[] = []
  for (let j = 0; j <= nv; j++) for (let i = 0; i < nu; i++) {
    const [x, y, z] = fn(i / nu, j / nv)
    pos.push(x, y, z); uv.push(x * 0.5 + 0.5, z * 0.5 + 0.5)
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * nu + i, b = j * nu + ((i + 1) % nu), c = a + nu, d = b + nu
    idx.push(a, c, b, b, c, d)
  }
  let g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g = mergeVertices(g, 1e-5)
  g.computeVertexNormals()
  return g
}

/** Perfil de disco com borda arredondada: devolve [raio, y]. */
function disco(v: number, R: number, H: number, b = H / 2): [number, number] {
  if (v < 0.3) return [((R - b) * v) / 0.3, 0]
  if (v < 0.62) { const a = -Math.PI / 2 + (Math.PI * (v - 0.3)) / 0.32; return [R - b + b * Math.cos(a), H / 2 + (H / 2) * Math.sin(a)] }
  return [(R - b) * (1 - (v - 0.62) / 0.38), H]
}

function relevo(g: THREE.BufferGeometry, fn: (x: number, y: number, z: number) => number) {
  const p = g.attributes.position, n = g.attributes.normal
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), d = fn(x, y, z)
    p.setXYZ(i, x + n.getX(i) * d, y + n.getY(i) * d, z + n.getZ(i) * d)
  }
  g.computeVertexNormals()
  return g
}

function colorir(g: THREE.BufferGeometry, fn: (x: number, y: number, z: number, ny: number) => THREE.Color) {
  const p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) fn(p.getX(i), p.getY(i), p.getZ(i), n.getY(i)).toArray(c, i * 3)
  g.setAttribute('color', new THREE.BufferAttribute(c, 3))
  return g
}

const material = (p: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(p)
function malha(g: THREE.BufferGeometry, m: THREE.Material) {
  const x = new THREE.Mesh(g, m)
  x.castShadow = x.receiveShadow = true
  return x
}
const grupo = (...o: THREE.Object3D[]) => new THREE.Group().add(...o)

/** Ruído celular: devolve distância ao grão mais próximo e um número fixo daquele grão. */
function celulas(x: number, y: number, z: number): [number, number] {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z)
  let menor = 9, id = 0
  for (let a = ix - 1; a <= ix + 1; a++) for (let b = iy - 1; b <= iy + 1; b++) for (let c = iz - 1; c <= iz + 1; c++) {
    let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 2147483647 ^ 0x5bd1e995)
    h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16
    const dx = a + (h & 255) / 255 - x, dy = b + ((h >> 8) & 255) / 255 - y, dz = c + ((h >> 16) & 255) / 255 - z
    const d = dx * dx + dy * dy + dz * dz
    if (d < menor) { menor = d; id = (h >>> 24) / 255 }
  }
  return [Math.sqrt(menor), id]
}

/** Gotas de água pousadas na superfície: é o que faz a salada parecer gelada. */
function gotas(g: THREE.BufferGeometry, n: number, semente: number, serve: (x: number, y: number, z: number, ny: number) => boolean) {
  const r = sorteio(semente), p = g.attributes.position, nm = g.attributes.normal
  const gota = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), matGota(), n)
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), cima = new THREE.Vector3(0, 1, 0), pos = new THREE.Vector3(), nor = new THREE.Vector3()
  let feitas = 0
  for (let i = 0; i < n * 60 && feitas < n; i++) {
    const k = Math.floor(r() * p.count)
    pos.fromBufferAttribute(p, k); nor.fromBufferAttribute(nm, k)
    if (!serve(pos.x, pos.y, pos.z, nor.y)) continue
    if (nor.y < 0) nor.negate()
    const e = 0.009 + r() ** 3 * 0.024
    gota.setMatrixAt(feitas++, m.compose(pos, q.setFromUnitVectors(cima, nor), new THREE.Vector3(e, e * 0.6, e)))
  }
  gota.count = feitas; gota.renderOrder = 1
  return gota
}

const memo = <T,>(f: () => T) => { let v: T | undefined; return () => (v ??= f()) }
const matGota = memo(() => material({ color: '#ffffff', transparent: true, opacity: 0.3, roughness: 0.02, clearcoat: 1, clearcoatRoughness: 0, envMapIntensity: 2.4, depthWrite: false }))

const matPao = memo(() => detalhar(material({ vertexColors: true, roughness: 0.46, clearcoat: 0.42, clearcoatRoughness: 0.28 }), { escala: 15, relevo: 0.011, manchas: 0.2, brilho: 0.22, oclusao: false }))
const matBase = memo(() => detalhar(material({ vertexColors: true, roughness: 0.62, clearcoat: 0.15, clearcoatRoughness: 0.4 }), { escala: 17, relevo: 0.013, manchas: 0.22, brilho: 0.15 }))
const MIOLO = cor('#ecca8b'), DOURADO = cor('#c2752a'), TOSTADO = cor('#7e3a10'), CLARO = cor('#dfac62')

const domo = (u: number, a: number): [number, number, number] => {
  const t = u * Math.PI * 2
  const r = 1.03 * Math.pow(Math.max(0, Math.cos(a)), 0.82)
  const y = a < 0 ? 0.17 + 0.17 * Math.sin(a) / Math.sin(0.9) : 0.17 + 0.5 * Math.sin(a)
  const o = 1 + 0.018 * ruido(Math.cos(t) * 1.2, y * 2, Math.sin(t) * 1.2)
  return [Math.cos(t) * r * o, y * (1 + 0.03 * ruido(Math.cos(t) * r, 5, Math.sin(t) * r)), Math.sin(t) * r * o]
}

function paoTopo(): Peca {
  const borda = domo(0, -0.9)[0]
  const g = superficie(128, 60, (u, v) => {
    if (v < 0.25) { const t = u * Math.PI * 2, r = (borda * v) / 0.25; return [Math.cos(t) * r, 0, Math.sin(t) * r] }
    return domo(u, -0.9 + ((v - 0.25) / 0.75) * (Math.PI / 2 + 0.9))
  })
  colorir(g, (x, y, z, ny) => {
    if (y < 0.012 && ny < -0.4) return mistura(MIOLO, DOURADO, suave(Math.hypot(x, z), 0.72, 0.92) * 0.7 + fbm(x * 5, 0, z * 5) * 0.2)
    const base = mistura(CLARO, DOURADO, suave(y, 0.02, 0.2))
    return mistura(base, TOSTADO, suave(y, 0.12, 0.58) * 0.8 + fbm(x * 1.7, y * 2, z * 1.7) * 0.34)
  })
  const r = sorteio(21), n = 130
  const semente = new THREE.SphereGeometry(1, 10, 8)
  const sp = semente.attributes.position
  for (let i = 0; i < sp.count; i++) { const k = 1 - 0.42 * Math.max(0, sp.getZ(i)); sp.setX(i, sp.getX(i) * k); sp.setY(i, sp.getY(i) * k) }
  semente.scale(0.026, 0.014, 0.041); semente.computeVertexNormals()
  const gergelim = new THREE.InstancedMesh(semente, material({ color: '#f3dcae', roughness: 0.4, clearcoat: 0.35 }), n)
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), giro = new THREE.Quaternion(), cima = new THREE.Vector3(0, 1, 0)
  for (let i = 0; i < n; i++) {
    const s = 1 - (i + 0.5) / n * 0.86, a = Math.asin(s), u = (i * 0.61803 + r() * 0.07) % 1, a2 = Math.min(1.54, a + (r() - 0.5) * 0.12)
    const p = new THREE.Vector3(...domo(u, a2))
    const du = new THREE.Vector3(...domo(u + 0.002, a2)).sub(p), da = new THREE.Vector3(...domo(u, a2 + 0.01)).sub(p)
    const normal = da.cross(du).normalize(); if (normal.y < 0) normal.negate()
    q.setFromUnitVectors(cima, normal); giro.setFromAxisAngle(cima, r() * 6.28); q.multiply(giro)
    const e = 0.85 + r() * 0.35
    gergelim.setMatrixAt(i, m.compose(p.addScaledVector(normal, 0.006), q, new THREE.Vector3(e, e, e)))
    gergelim.setColorAt(i, mistura(cor('#ffffff'), cor('#c99a55'), r() ** 1.6))
  }
  gergelim.castShadow = true
  return { grupo: grupo(malha(g, matPao()), gergelim), altura: 0.67 }
}

function paoBase(): Peca {
  const g = superficie(128, 50, (u, v) => {
    const t = u * Math.PI * 2; let [r, y] = disco(v, 1, 0.3, 0.17)
    r *= 1 + 0.012 * ruido(Math.cos(t), y * 3, Math.sin(t))
    if (y > 0.299) y += 0.012 * fbm(Math.cos(t) * r * 5, 2, Math.sin(t) * r * 5)
    return [Math.cos(t) * r, y, Math.sin(t) * r]
  })
  colorir(g, (x, y, z) => y > 0.27
    ? mistura(MIOLO, DOURADO, suave(Math.hypot(x, z), 0.75, 0.95) * 0.6 + fbm(x * 4, 1, z * 4) * 0.25)
    : mistura(TOSTADO, CLARO, suave(y, 0.02, 0.24) * 0.85 + fbm(x * 2, y, z * 2) * 0.3))
  return { grupo: grupo(malha(g, matBase())), altura: 0.29 }
}

function carne(): Peca {
  const g = superficie(300, 110, (u, v) => {
    const t = u * Math.PI * 2, [r0, y] = disco(v, 1.0, 0.25, 0.12)
    const r = r0 * (1 + 0.05 * ruido(Math.cos(t) * 2, 3, Math.sin(t) * 2) + 0.02 * ruido(Math.cos(t) * 6, 3, Math.sin(t) * 6))
    return [Math.cos(t) * r, y, Math.sin(t) * r]
  })
  // Carne moída: grãos arredondados, com frestas fundas entre eles.
  const p = g.attributes.position, cores = new Float32Array(p.count * 3), desvio = new Float32Array(p.count)
  const queimado = cor('#1d0c06'), assado = cor('#4a2110'), corado = cor('#83431f')
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), w = 0.12 * ruido(x * 5, y * 5, z * 5)
    const [d, id] = celulas(x * 9.5 + w * 6, y * 11, z * 9.5 - w * 6), [d2, id2] = celulas(x * 21, y * 22, z * 21)
    desvio[i] = 0.05 * (0.62 - d) + 0.014 * (0.6 - d2) + 0.02 * fbm(x * 3, y * 3, z * 3)
    const c = mistura(mistura(assado, corado, id * 0.75 + id2 * 0.3 - 0.1), queimado, suave(d, 0.42, 0.8) * 0.9 + suave(fbm(x * 2.2, 4, z * 2.2), 0, 0.5) * 0.55)
    c.toArray(cores, i * 3)
  }
  let i = 0
  relevo(g, () => desvio[i++])
  g.setAttribute('color', new THREE.BufferAttribute(cores, 3))
  return { grupo: grupo(malha(g, detalhar(material({ vertexColors: true, roughness: 0.5, clearcoat: 0.55, clearcoatRoughness: 0.22 }), { escala: 26, relevo: 0.012, manchas: 0.35, brilho: 0.75 }))), altura: 0.285 }
}

function frango(): Peca {
  const g = superficie(300, 110, (u, v) => {
    const t = u * Math.PI * 2, [r0, y] = disco(v, 0.97, 0.23, 0.11)
    const r = r0 * (1 + 0.045 * ruido(Math.cos(t) * 1.6, 8, Math.sin(t) * 1.6))
    return [Math.cos(t) * r, y, Math.sin(t) * r]
  })
  const p = g.attributes.position, cores = new Float32Array(p.count * 3), desvio = new Float32Array(p.count)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), crosta = 1 - Math.abs(ruido(x * 6, y * 6, z * 6)), [d, id] = celulas(x * 15, y * 15, z * 15)
    desvio[i] = 0.055 * crosta ** 3 + 0.03 * id * (0.8 - d) + 0.012 * ruido(x * 30, y * 30, z * 30)
    mistura(mistura(cor('#7d3a0b'), cor('#c67a22'), crosta ** 2 + (0.6 - d) * 0.4), cor('#efb95c'), suave(id * (1 - d), 0.35, 0.85) * 0.75).toArray(cores, i * 3)
  }
  let i = 0
  relevo(g, () => desvio[i++])
  g.setAttribute('color', new THREE.BufferAttribute(cores, 3))
  return { grupo: grupo(malha(g, detalhar(material({ vertexColors: true, roughness: 0.66, clearcoat: 0.2, clearcoatRoughness: 0.35 }), { escala: 30, relevo: 0.014, manchas: 0.3, brilho: 0.35 }))), altura: 0.285 }
}

function queijo(): Peca {
  const n = Math.round(76 * detalhe), dobra = 1.01, k0 = 6.4
  const g = new THREE.BoxGeometry(2.1, 0.05, 2.1, n, 2, n)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), z = p.getZ(i)
    const lado = p.getY(i) / 0.025, borda = Math.max(Math.abs(x), Math.abs(z))
    // cantos arredondados e borda que escorreu um pouco mais em alguns pontos
    const canto = Math.max(0, Math.abs(x) + Math.abs(z) - 1.8) * 0.22, a0 = Math.atan2(z, x)
    x -= Math.sign(x) * canto; z -= Math.sign(z) * canto
    let r = Math.hypot(x, z) || 1e-6
    const fim = suave(borda, 0.85, 1.05), derrete = fim * (0.13 * ruido(Math.cos(a0) * 2.6, 31, Math.sin(a0) * 2.6) + 0.05)
    const sobra = Math.max(0, r + derrete - dobra), grossura = 0.022 + 0.014 * suave(borda, 0.94, 1.02) - 0.012 * suave(borda, 1.03, 1.05)
    let y = 0.024 + lado * grossura
    if (sobra > 0) {
      const ang = Math.min(1.42, sobra * k0), arco = 1 / k0, resto = Math.max(0, sobra - ang * arco)
      const alvo = dobra + Math.sin(ang) * arco + resto * Math.cos(ang) + lado * grossura * Math.sin(ang)
      y = 0.024 + lado * grossura * Math.cos(ang) - (1 - Math.cos(ang)) * arco - resto * Math.sin(ang)
      x *= alvo / r; z *= alvo / r; r = alvo
    }
    p.setXYZ(i, x, y + 0.02 * ruido(x * 2.2, 1, z * 2.2) + 0.007 * ruido(x * 6, 1, z * 6), z)
  }
  let liso: THREE.BufferGeometry = g.clone(); liso.deleteAttribute('normal'); liso.deleteAttribute('uv')
  liso = mergeVertices(liso, 1e-4); liso.computeVertexNormals()
  const m = malha(liso, detalhar(material({ color: '#ef9408', roughness: 0.36, clearcoat: 0.5, clearcoatRoughness: 0.2 }), { escala: 9, relevo: 0.006, manchas: 0.1, brilho: 0.3, luz: 0.22 }))
  return { grupo: grupo(m), altura: 0.05 }
}

function alface(): Peca {
  const folha = (s: number, R: number, y0: number) => {
    const g = superficie(300, 26, (u, v) => {
      const t = u * Math.PI * 2, c = Math.cos(t), n = Math.sin(t), k = v ** 2.6
      const onda = Math.sin(t * 13 + s + 2.2 * ruido(c * 1.4, s, n * 1.4)) + 0.5 * Math.sin(t * 29 + s * 3 + 3 * ruido(c * 2, s + 4, n * 2))
      const r = R * v * (1 + 0.07 * ruido(c * 1.8, s, n * 1.8)) + 0.03 * k * Math.cos(t * 21 + s)
      return [c * r, y0 + 0.075 * k * onda + 0.02 * fbm(c * r * 3, s, n * r * 3) - 0.07 * v ** 7, n * r]
    })
    return colorir(g, (x, y, z) => {
      const r = Math.hypot(x, z) / R
      const veia = suave(Math.abs(ruido(Math.atan2(z, x) * 6, r * 1.5, s)), 0, 0.16)
      return mistura(mistura(cor('#dfe79a'), cor('#6fa52a'), suave(r, 0.35, 0.86)), cor('#2f6d14'), suave(r, 0.78, 1.06) * 0.8 + (veia - 0.7) * 0.4 + (y - y0) * 1.8)
    })
  }
  const m = detalhar(material({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.4, clearcoat: 0.4, clearcoatRoughness: 0.25 }), { escala: 13, relevo: 0.012, manchas: 0.22, brilho: 0.35, luz: 0.4 })
  const baixo = folha(1, 1.2, 0.03), cima = folha(4.7, 1.13, 0.085), fora = (x: number, _y: number, z: number) => Math.hypot(x, z) > 0.86
  return { grupo: grupo(malha(baixo, m), malha(cima, m), gotas(baixo, 90, 61, fora), gotas(cima, 80, 62, fora)), altura: 0.12 }
}

function tomate(): Peca {
  const g = superficie(72, 30, (u, v) => {
    const t = u * Math.PI * 2, [r, y] = disco(v, 0.54, 0.085, 0.03)
    const k = r * (1 + 0.025 * Math.sin(t * 5))
    return [Math.cos(t) * k, y + 0.006 * ruido(Math.cos(t) * r * 8, 0, Math.sin(t) * r * 8), Math.sin(t) * k]
  })
  const uv = g.attributes.uv, p = g.attributes.position
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 1.12 + 0.5, p.getZ(i) / 1.12 + 0.5)
  const m = detalhar(material({ map: texTomate(), roughness: 0.24, clearcoat: 0.9, clearcoatRoughness: 0.08 }), { escala: 14, relevo: 0.007, manchas: 0.18, brilho: 0.25, luz: 0.3 })
  const agua = gotas(g, 26, 63, (_x, y, _z, ny) => y > 0.02 && ny > -0.3)
  const out = new THREE.Group()
  for (let i = 0; i < 4; i++) {
    const f = malha(g, m), a = (i / 4) * Math.PI * 2 + 0.5
    f.position.set(Math.cos(a) * 0.5, i % 2 ? 0.03 : 0, Math.sin(a) * 0.5)
    f.rotation.set(0.05 * Math.sin(a * 2), i * 1.3, 0.05 * Math.cos(a * 3), 'YXZ')
    f.add(agua.clone()); out.add(f)
  }
  return { grupo: out, altura: 0.115 }
}

function cebola(): Peca {
  const r = sorteio(33), out = new THREE.Group()
  const m = detalhar(material({ vertexColors: true, roughness: 0.24, clearcoat: 0.8, clearcoatRoughness: 0.12 }), { escala: 18, relevo: 0.004, manchas: 0.12, brilho: 0.2, luz: 0.3 })
  for (let i = 0; i < 11; i++) {
    const R = 0.24 + r() * 0.26, tubo = 0.026 + r() * 0.012
    const g = new THREE.TorusGeometry(R, tubo, 12, Math.round(64 * detalhe)).rotateX(Math.PI / 2)
    const p = g.attributes.position, f = r() * 6
    for (let k = 0; k < p.count; k++) {
      const a = Math.atan2(p.getZ(k), p.getX(k)), e = 1 + 0.07 * Math.sin(a * 2 + f)
      p.setXYZ(k, p.getX(k) * e, p.getY(k) * 1.25 + 0.02 * Math.sin(a * 3 + f), p.getZ(k) * (2 - e))
    }
    g.computeVertexNormals()
    colorir(g, (x, _y, z) => mistura(cor('#f0dfe6'), cor('#6d1546'), suave(Math.hypot(x, z) - R, -0.012, 0.03)))
    const a = i * 2.4, d = i < 3 ? 0.22 : 0.62 - R * 0.12
    const x = malha(g, m); x.position.set(Math.cos(a) * d, 0.035 + (i % 3) * 0.018, Math.sin(a) * d)
    x.rotation.set((r() - 0.5) * 0.12, 0, (r() - 0.5) * 0.12)
    out.add(x)
  }
  return { grupo: out, altura: 0.09 }
}

function picles(): Peca {
  const g = superficie(90, 20, (u, v) => {
    const t = u * Math.PI * 2, [r, y] = disco(v, 0.3, 0.05, 0.015), k = r * (1 + 0.022 * Math.sin(t * 22) * (r / 0.3) ** 4)
    return [Math.cos(t) * k, y, Math.sin(t) * k]
  })
  const uv = g.attributes.uv, p = g.attributes.position
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 0.62 + 0.5, p.getZ(i) / 0.62 + 0.5)
  const m = detalhar(material({ map: texPicles(), roughness: 0.26, clearcoat: 0.85, clearcoatRoughness: 0.12 }), { escala: 20, relevo: 0.008, manchas: 0.22, brilho: 0.25, luz: 0.25 })
  const out = new THREE.Group()
  for (let i = 0; i < 8; i++) {
    const f = malha(g, m), a = (i / 7) * Math.PI * 2, d = i === 7 ? 0 : 0.7
    f.position.set(Math.cos(a) * d, i % 2 ? 0.028 : 0.004, Math.sin(a) * d)
    f.rotation.set(0.07 * Math.sin(i * 5), i * 2, 0.07 * Math.cos(i * 3), 'YXZ')
    out.add(f)
  }
  return { grupo: out, altura: 0.075 }
}

function bacon(): Peca {
  const out = new THREE.Group()
  for (let i = 0; i < 4; i++) {
    const g = new THREE.BoxGeometry(2.6, 0.034, 0.42, Math.round(150 * detalhe), 1, 14)
    const p = g.attributes.position
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k), z = p.getZ(k) / 0.21, fora = Math.max(0, Math.abs(x) - 1.03)
      const onda = ruido(x * 2.6, i * 9, z * 0.5), crespo = ruido(x * 5.5, i * 9 + 4, z * 0.9)
      p.setXYZ(k, x - Math.sign(x) * fora * 0.15,
        p.getY(k) * (1 - 0.3 * z * z) + 0.05 * onda + 0.03 * crespo * Math.abs(z) + 0.022 * Math.sin(x * 9 + i * 2) - fora * 0.72 - fora * fora * 0.3,
        z * 0.2 * (1 + 0.22 * ruido(x * 2.2, i * 5, Math.sign(z) * 2)) + 0.05 * Math.sin(x * 2.4 + i * 1.7))
    }
    g.computeVertexNormals()
    const f = malha(g, detalhar(material({ map: texBacon(40 + i), roughness: 0.36, clearcoat: 0.75, clearcoatRoughness: 0.14 }), { escala: 16, relevo: 0.013, manchas: 0.35, brilho: 0.6, luz: 0.1 }))
    const cruz = i > 1
    f.position.set(cruz ? (i === 2 ? -0.36 : 0.36) : 0, 0.065 + (cruz ? 0.05 : 0), cruz ? 0 : (i ? 0.36 : -0.36))
    f.rotation.y = (cruz ? Math.PI / 2 : 0) + (i - 1.5) * 0.12
    out.add(f)
  }
  return { grupo: out, altura: 0.15 }
}

function ovo(): Peca {
  const g = superficie(140, 50, (u, v) => {
    const t = u * Math.PI * 2, c = Math.cos(t), n = Math.sin(t)
    const [r0, y] = disco(v, 1, 0.06, 0.03), r = r0 * (1.06 + 0.11 * ruido(c * 1.3, 12, n * 1.3) + 0.03 * ruido(c * 5, 2, n * 5))
    const miolo = 0.06 * (1 - suave(r, 0.2, 0.55))
    return [c * r, y + (y > 0.03 ? miolo + 0.014 * fbm(c * r * 4, 6, n * r * 4) : 0) - 0.5 * Math.max(0, r - 1), n * r]
  })
  colorir(g, (x, y, z) => mistura(cor('#f3eee2'), cor('#8f5216'), suave(Math.hypot(x, z) + 0.1 * ruido(x * 5, y, z * 5), 0.98, 1.16) * 0.85))
  const gema = malha(new THREE.SphereGeometry(0.34, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.5, 1),
    detalhar(material({ color: '#f58300', roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.04 }), { escala: 8, relevo: 0.002, manchas: 0.12, luz: 0.3 }))
  gema.position.set(0.05, 0.09, 0.08)
  return { grupo: grupo(malha(g, detalhar(material({ vertexColors: true, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.15 }), { escala: 14, relevo: 0.008, manchas: 0.07, brilho: 0.3, luz: 0.12 })), gema), altura: 0.12 }
}

function molho(): Peca {
  const g = superficie(180, 40, (u, v) => {
    const t = u * Math.PI * 2, c = Math.cos(t), n = Math.sin(t)
    const gota = Math.max(0, ruido(c * 2.3, 20, n * 2.3) - 0.15)
    const [r0, y] = disco(v, 1, 0.05), r = r0 * (0.96 + 0.05 * ruido(c * 1.5, 9, n * 1.5) + 0.2 * gota)
    const fora = Math.max(0, r - 0.95)
    return [c * (r + 0.02 - fora * 0.3), y - fora * 1.9 + (y > 0.04 ? 0.012 * fbm(c * r * 3, 3, n * r * 3) : 0), n * (r + 0.02 - fora * 0.3)]
  })
  return { grupo: grupo(malha(g, detalhar(material({ color: '#dd8544', roughness: 0.24, clearcoat: 0.9, clearcoatRoughness: 0.08 }), { escala: 22, relevo: 0.003, manchas: 0.25, brilho: 0.15, luz: 0.18 }))), altura: 0.045 }
}

function palha(): Peca {
  const r = sorteio(55), n = Math.round(520 * Math.max(0.6, detalhe))
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), detalhar(material({ color: '#ffffff', roughness: 0.5, clearcoat: 0.3 }), { escala: 30, relevo: 0.002, manchas: 0.25 }), n)
  const mat = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler()
  for (let i = 0; i < n; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * 0.98
    e.set((r() - 0.5) * 0.5, r() * 6.283, (r() - 0.5) * 0.55)
    mat.compose(new THREE.Vector3(Math.cos(a) * d, 0.02 + r() * 0.13 * (1.15 - d * 0.5), Math.sin(a) * d), q.setFromEuler(e),
      new THREE.Vector3(0.18 + r() * 0.24, 0.017, 0.019))
    m.setMatrixAt(i, mat); m.setColorAt(i, mistura(cor('#eebb4c'), cor('#a85f12'), r() ** 2))
  }
  m.castShadow = m.receiveShadow = true
  return { grupo: grupo(m), altura: 0.14 }
}

const FABRICA: Record<CamadaTipo, () => Peca> = { paoTopo, paoBase, carne, frango, queijo, alface, tomate, cebola, picles, bacon, ovo, molho, palha }
const prontas = new Map<CamadaTipo, Peca>()

/** Cada peça é criada uma vez; as demais compartilham geometria e material. */
export function criarPeca(tipo: CamadaTipo): Peca {
  let p = prontas.get(tipo)
  if (!p) prontas.set(tipo, (p = FABRICA[tipo]()))
  return { grupo: p.grupo.clone(), altura: p.altura }
}
