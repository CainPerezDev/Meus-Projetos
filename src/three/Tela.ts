import * as THREE from 'three'
import { fraturar, sorteio } from '../domain/fratura'
import { PEDRA_FRAG, TETO, VARIAVEIS } from './rocha'

export const LARGURA = 3.2, ALTURA = 2

/* Movimento de cada estilhaço, igual para a pedra e para os fios de luz */
const VOO = /* glsl */ `
  attribute vec3 aCentro; attribute vec4 aSorte;
  uniform float uMonta, uQuebra, uTempo;
  mat3 gira(vec3 e, float a){ e = normalize(e); float s = sin(a), c = cos(a), o = 1. - c;
    return mat3(o*e.x*e.x+c, o*e.x*e.y+e.z*s, o*e.z*e.x-e.y*s, o*e.x*e.y-e.z*s, o*e.y*e.y+c, o*e.y*e.z+e.x*s, o*e.z*e.x+e.y*s, o*e.y*e.z-e.x*s, o*e.z*e.z+c); }
  float encaixe(){ float k = clamp(uMonta * 1.75 - aSorte.w * .75, 0., 1.); return k*k*(3.-2.*k); }
  float estouro(){ return clamp(uQuebra * 1.4 - length(aCentro.xy) * .2, 0., 1.); }
  vec3 voo(float k, float q){
    vec3 longe = aCentro * 1.5 + (aSorte.xyz - .5) * vec3(15., 11., 11.) + vec3(0., -1.5, -4.5);
    longe.y += sin(uTempo * .8 + aSorte.x * 6.3) * .25;
    float a = (1. - k) * 2.4 * (aSorte.y - .2); longe.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * longe.xy;
    vec3 p = mix(longe, aCentro, k); p.z += sin(k * 3.1416) * 1.1;
    vec3 fora = vec3(normalize(aCentro.xy + (aSorte.xy - .5) * .6 + 1e-3) * (2.5 + 5.5 * aSorte.x), -13. * aSorte.y - 1.);
    return p + fora * q * (1.6 - .6 * q) + vec3(0., -3.8, 0.) * q * q;
  }
  mat3 rodopio(float k, float q){ return gira(aSorte.xyz - .5 + 1e-3, (1. - k) * (4. + 7. * aSorte.w) + q * (3. + 7. * aSorte.z)); }`

/* As rachaduras entram pela beira e correm pelas mesmas linhas em que a tela vai quebrar. Resultado: 0 = inteiro, 1 = rachado. */
const RACHA = /* glsl */ `uniform float uRacha;
  float rachado(vec2 u){ vec2 b = min(u, 1. - u) * vec2(1.6, 1.); float d = min(b.x, b.y) + .1 * sin(u.x * 17. + u.y * 9.) + .07 * sin(u.y * 31. - u.x * 13.); float f = uRacha * .82 - .18; return 1. - smoothstep(f - .05, f + .05, d); }`

/** Tela de um projeto: estilhaços de pedra que se encaixam até formar a imagem do site. */
export function criarTela(captura: THREE.Texture, pedra: THREE.Texture, semente: number, completa: boolean) {
  const pecas = fraturar(LARGURA, ALTURA, completa ? 110 : 60, semente), r = sorteio(semente + 77)
  const pos: number[] = [], nor: number[] = [], cen: number[] = [], sor: number[] = [], uv: number[] = [], inf: number[] = []
  const fc: number[] = [], fs: number[] = [], fp: number[] = []
  for (const poli of pecas) {
    const n = poli.length, cx = poli.reduce((t, p) => t + p[0], 0) / n, cy = poli.reduce((t, p) => t + p[1], 0) / n
    const s = [r(), r(), r(), Math.min(1, Math.hypot(cx / 1.6, cy) * 0.62 + r() * 0.35)], e = 0.05 + r() * 0.24
    // info: x = face da frente, y = distância até a borda da peça
    const v = (x: number, y: number, z: number, nx: number, ny: number, nz: number, frente: number, dentro: number) => {
      pos.push(x - cx, y - cy, z); nor.push(nx, ny, nz); cen.push(cx, cy, 0); sor.push(...s); uv.push(x / LARGURA + 0.5, y / ALTURA + 0.5); inf.push(frente, dentro)
    }
    const raio = Math.max(...poli.map((p) => Math.hypot(p[0] - cx, p[1] - cy)))
    poli.forEach((a, i) => {
      const b = poli[(i + 1) % n], nx = b[1] - a[1], ny = a[0] - b[0], c = Math.hypot(nx, ny) || 1
      v(cx, cy, 0, 0, 0, 1, 1, raio); v(a[0], a[1], 0, 0, 0, 1, 1, 0); v(b[0], b[1], 0, 0, 0, 1, 1, 0)
      const m = (p: [number, number]) => [cx + (p[0] - cx) * 0.72, cy + (p[1] - cy) * 0.72] as const, A = m(a), B = m(b)
      for (const [p, z] of [[a, 0], [A, -e], [b, 0], [b, 0], [A, -e], [B, -e]] as const) v(p[0], p[1], z, (nx / c) * 0.9, (ny / c) * 0.9, -0.43, 0, 0)
      v(cx, cy, -e * 1.35, 0, 0, -1, 0, 0); v(B[0], B[1], -e, 0, 0, -1, 0, 0); v(A[0], A[1], -e, 0, 0, -1, 0, 0)
    })
    for (const ponta of [0, 1]) { fc.push(cx, cy, 0); fs.push(...s); fp.push(ponta, 0, 0) }
  }
  const atr = (g: THREE.BufferGeometry, k: string, a: number[], n: number) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n))
  const g = new THREE.BufferGeometry()
  atr(g, 'position', pos, 3); atr(g, 'normal', nor, 3); atr(g, 'aCentro', cen, 3); atr(g, 'aSorte', sor, 4); atr(g, 'aUv', uv, 2); atr(g, 'aInfo', inf, 2)

  const u = { uMonta: { value: 0 }, uQuebra: { value: 0 }, uTempo: { value: 0 }, uClarao: { value: 0 }, uRacha: { value: 0 }, uEnergia: { value: new THREE.Color() }, uSalto: { value: new THREE.Vector3(0, 0, -1) }, uCaptura: { value: captura }, uPedra: { value: pedra }, uEscala: { value: 0.7 } }
  const mat = new THREE.MeshStandardMaterial({ color: 0xb4b0b6, roughness: 1, metalness: 0.05 })
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u)
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${VARIAVEIS}\n${VOO}\n${RACHA}\nattribute vec2 aUv; attribute vec2 aInfo; varying vec2 vUvT; varying vec2 vInfo; varying float vK; varying float vQ;`)
      .replace('#include <beginnormal_vertex>', `float k = encaixe(); float q = estouro(); float solta = rachado(aCentro.xy / vec2(3.2, 2.) + .5) * uRacha; mat3 R = rodopio(k, q) * gira(aSorte.yzx - .5 + 1e-3, solta * .16); vec3 objectNormal = R * normal;`)
      .replace('#include <begin_vertex>', `vec3 transformed = R * position * (1. - .75 * q * q) * (1. - .035 * solta) + voo(k, q) + vec3(0., 0., (aSorte.x - .35) * .16 * solta); vPl = position + aCentro; vNl = normal; vMl = normalMatrix * R; vUvT = aUv; vInfo = aInfo; vK = k; vQ = q;`)
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${PEDRA_FRAG}\n${RACHA}\nuniform sampler2D uCaptura; uniform float uClarao, uTempo, uMonta; uniform vec3 uEnergia, uSalto; varying vec2 vUvT; varying vec2 vInfo; varying float vK; varying float vQ;`)
      .replace('#include <color_fragment>', `lerPedra(); float acesa = vInfo.x * smoothstep(.82, 1., vK) * (1. - smoothstep(.02, .3, vQ)); diffuseColor.rgb *= smoothstep(.1, .85, pedraCor.b) * mix(1.15, .02, acesa);`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = mix(clamp(pedraCor.a, .22, 1.), .7, acesa);`)
      .replace('#include <normal_fragment_maps>', `normal = normalize(vMl * normalize(normalize(vNl) + pedraRelevo * 2.2 * (1. - acesa)));`)
      .replace('#include <opaque_fragment>', `outgoingLight -= totalEmissiveRadiance; ${TETO} outgoingLight = outgoingLight * mix(1., .06, acesa) + totalEmissiveRadiance;\n#include <opaque_fragment>`)
      .replace('#include <emissivemap_fragment>', `
        // A imagem ondula como água quando o objeto atravessa a tela
        vec2 ds = (vUvT - uSalto.xy) * vec2(1.6, 1.); float rs = length(ds), ts = uSalto.z, anel = ts < 0. ? 0. : exp(-pow((rs - ts * .85) * 9., 2.)) * exp(-ts * 1.9);
        vec3 site = texture2D(uCaptura, vUvT + normalize(ds + 1e-4) * anel * .035).rgb + vec3(.5, .12, 1.) * anel * .9;
        site *= 1. - .55 * (ts < 0. ? 0. : smoothstep(0., .5, ts)) * exp(-rs * rs * 9.);
        float inteira = smoothstep(.93, 1., uMonta) * (1. - smoothstep(0., .06, vQ));
        float junta = vInfo.x * exp(-max(0., vInfo.y) * 46.) * smoothstep(.35, .95, vK) * (1. - inteira);
        // Energia correndo dentro das rachaduras
        float ra = uRacha > 0. ? rachado(vUvT) * vInfo.x : 0., pulsa = .7 + .3 * sin(vUvT.x * 21. + vUvT.y * 17. - uTempo * 9.), vao = max(0., vInfo.y);
        site *= 1. - .3 * ra; vec3 veio = ra * pulsa * (mix(uEnergia, vec3(1.), .75) * exp(-vao * 130.) * 3.2 + uEnergia * exp(-vao * 24.) * .85);
        totalEmissiveRadiance += site * acesa * .92 + uEnergia * junta * 1.9 + veio * (1. - smoothstep(.0, .5, vQ));
        float varre = distance(vUvT, vec2(.5)) - uClarao * 1.1;
        totalEmissiveRadiance += vec3(.6, .16, 1.) * vInfo.x * (uClarao > 0. ? exp(-abs(varre) * 9.) * 5. + smoothstep(.0, -.35, varre) * 1.25 * uClarao : 0.);`)
  }
  mat.customProgramCacheKey = () => 'tela'
  const malha = new THREE.Mesh(g, mat); malha.frustumCulled = false; malha.receiveShadow = false

  /* Fios de luz que puxam cada peça */
  const gf = new THREE.BufferGeometry(); atr(gf, 'position', fp, 3); atr(gf, 'aCentro', fc, 3); atr(gf, 'aSorte', fs, 4)
  const uLuz = { value: new THREE.Vector3() }
  const fios = new THREE.LineSegments(gf, new THREE.ShaderMaterial({
    uniforms: { uMonta: u.uMonta, uQuebra: u.uQuebra, uTempo: u.uTempo, uLuz }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `${VOO} uniform vec3 uLuz; varying float vA; varying float vT;
      void main(){ float k = encaixe(); vec3 p = mix(uLuz, voo(k, 0.), position.x); vT = position.x; vA = smoothstep(0., .12, k) * (1. - smoothstep(.75, 1., k)); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    fragmentShader: `varying float vA; varying float vT; void main(){ gl_FragColor = vec4(vec3(.7,.2,1.) * vA * mix(1.6, .25, vT), 1.); }`,
  }))
  fios.frustumCulled = false

  const grupo = new THREE.Group(); grupo.add(malha, fios)
  return { grupo, u, uLuz }
}
export type Tela = ReturnType<typeof criarTela>
