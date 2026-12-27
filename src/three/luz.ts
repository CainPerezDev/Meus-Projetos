import * as THREE from 'three'

export const ROXO = 0xae39f8
const VERMELHO = new THREE.Color(0xff1208)

export const RUIDO_GLSL = /* glsl */ `
  float h(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
    return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }`

/** Cor e humor da esfera, divididos com o nome: a cor nova sobe por dentro como um líquido, e a raiva cobre tudo de vermelho. */
export const criarAlma = () => ({ uTempo: { value: 0 }, uRaiva: { value: 0 }, uMuda: { value: 1 }, uCorA: { value: new THREE.Color(ROXO) }, uCorB: { value: new THREE.Color(ROXO) } })
export type Alma = ReturnType<typeof criarAlma>
export const PALETA_GLSL = /* glsl */ `uniform vec3 uCorA, uCorB; uniform float uMuda;
  vec3 corViva(float altura){ float sobe = smoothstep(altura - .12, altura + .12, uMuda * 1.24 - .12 + .05 * sin(uTempo * 9. + altura * 20.)); return mix(mix(uCorA, uCorB, sobe), vec3(1., .03, .02), uRaiva); }`

/** A forma da luz. É uma malha só: esfera aberta nos dois polos, que se estica até virar um tubo em volta de um retângulo. */
const FORMA_GLSL = /* glsl */ `uniform float uTempo, uRaiva, uForma, uGrossura, uPertoF; uniform mat4 uTela; uniform vec4 uMeia; uniform vec3 uPerto;
  varying float vE, vK, vAlt, vPacote; varying vec3 vP, vN, vV; ${RUIDO_GLSL}
  // Espinhos: um por célula, cada um pulsando no seu ritmo
  float espinho(vec3 p){ p *= 3.1; vec3 i = floor(p); float m = 0.; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 c = i + vec3(x, y, z); vec3 o = vec3(h(c), h(c + 3.7), h(c + 8.1)); float d = length(c + o - p); m = max(m, pow(max(0., 1. - d * 1.35), 2.4) * (.65 + .35 * sin(uTempo * 17. + o.x * 40.))); } return m; }
  // Volta do retângulo de cantos redondos: xy = lugar, zw = para fora. uMeia = meia largura, meia altura, canto
  vec4 volta(float u){ float q = u * 4., i = min(floor(q), 3.), f = q - i; if (mod(i, 2.) > .5) f = 1. - f;
    vec2 s = vec2(i < .5 || i > 2.5 ? 1. : -1., i < 1.5 ? 1. : -1.), r = uMeia.xy - uMeia.z; float arco = 1.5708 * uMeia.z, d = f * (r.x + r.y + arco); vec4 o;
    if (d < r.y) o = vec4(uMeia.x, d, 1., 0.); else if (d < r.y + arco) { float a = (d - r.y) / uMeia.z; vec2 n = vec2(cos(a), sin(a)); o = vec4(r + uMeia.z * n, n); } else o = vec4(r.x - (d - r.y - arco), uMeia.y, 0., 1.);
    return o * s.xyxy; }
  vec4 lugarDaForma(){
    float a = uv.x * 6.28318, b = (uv.y - .5) * 6.28318, g = uTempo * .35; vec3 e = vec3(cos(b * .5) * cos(a), cos(b * .5) * sin(a), sin(b * .5));
    vec3 eg = vec3(e.x * cos(g) + e.z * sin(g), e.y, e.z * cos(g) - e.x * sin(g));
    vec4 v = volta(uv.x); vec3 nt = vec3(v.zw * cos(b), sin(b)), base = vec3(v.xy, 0.);
    float k = clamp(uForma * 1.4 - .4 * n3(vec3(e.xy * 2.2, 4.)), 0., 1.); k = k * k * (3. - 2. * k);
    float bola = n3(eg*2.2 + uTempo*.7) + .5*n3(eg*5. - uTempo*.9), fio = n3(vec3(v.xy * 4., uTempo * 1.1));
    vE = uRaiva > .001 ? uRaiva * espinho(mix(eg, base * 1.6 + nt * .2, step(.5, k))) : 0.;
    // Um pacote de energia corre pela volta; outro acompanha o ponteiro
    float corre = fract(uv.x - uTempo * .13); vPacote = max(exp(-pow((corre - .5) * 15., 2.)), uPertoF * exp(-dot(base - uPerto, base - uPerto) * 9.));
    vec3 pe = (modelMatrix * vec4(e * (.88 + .2*bola + vE * 1.5), 1.)).xyz, pc = (uTela * vec4(base + nt * uGrossura * (.55 + .9 * fio + 1.1 * vPacote + vE * 7.), 1.)).xyz;
    vec3 w = mix(pe, pc, k); w.z += sin(k * 3.1416) * .25 * (fio - .2);
    vK = k; vP = mix(eg, vec3(base.xy * 1.15, uv.y * .4), k); vAlt = mix(e.y, v.y / uMeia.y, k) * .5 + .5;
    vec4 m = viewMatrix * vec4(w, 1.); vN = mat3(viewMatrix) * mix(mat3(modelMatrix) * e / length(modelMatrix[0].xyz), mat3(uTela) * nt, k); vV = -m.xyz; return projectionMatrix * m; }`

/** A luz: um núcleo de plasma que muda de forma, o brilho em volta, a onda da ignição e a lâmpada que bate nas rochas. */
export function criarLuz(completa: boolean, alma: Alma) {
  const grupo = new THREE.Group()
  const { uTempo, uRaiva } = alma, uForca = { value: 1 }, cor = new THREE.Color(), claro = new THREE.Color(0xffffff)
  const forma = { uForma: { value: 0 }, uTela: { value: new THREE.Matrix4() }, uMeia: { value: new THREE.Vector4(1.6, 1, 0.05, 0) }, uPerto: { value: new THREE.Vector3() }, uPertoF: { value: 0 }, uVeu: { value: 0 } }
  const uGrossura = { value: 0.03 }, uAura = { value: 0.2 }
  const g = new THREE.PlaneGeometry(1, 1, completa ? 480 : 240, completa ? 64 : 32)
  const nucleo = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { ...alma, ...forma, uForca, uGrossura }, transparent: true,
    vertexShader: `${FORMA_GLSL} void main(){ gl_Position = lugarDaForma(); }`,
    fragmentShader: `uniform float uTempo, uRaiva, uForca, uVeu; varying float vE, vK, vAlt, vPacote; varying vec3 vP, vN, vV; ${RUIDO_GLSL} ${PALETA_GLSL}
      void main(){ vec3 cor = corViva(vAlt); float f = 1. - abs(dot(normalize(vN), normalize(vV)));
        float a = n3(vP*3.4 + vec3(0., uTempo*.5, uTempo*.3)); float veia = pow(1. - abs(n3(vP*4.2 + a*2.8 - uTempo*.4)*2. - 1.), 15.) + .55 * pow(1. - abs(n3(vP*11. + a*4. + uTempo*.6)*2. - 1.), 11.);
        vec3 c = mix(cor * .18, cor, a * a) * .8 + mix(cor, vec3(1.), .74 - .5 * uRaiva) * veia * 2.4 + mix(cor, vec3(1.), .1) * pow(f, 3.) * 2.6 * (1. - .6 * vK) + vec3(1., .42, .12) * smoothstep(.05, .7, vE) * 1.7;
        c = mix(c, c * .55 + cor * .55 + mix(cor, vec3(1.), .6) * (.12 + 1.1 * vPacote), vK);
        gl_FragColor = vec4(c * mix(uForca, 1., vK), mix(1., .07 + .5 * pow(f, 2.5) + .12 * min(1., veia), uVeu * (1. - vK))); }`,
  }))
  // Brilho e fios soltos em volta do contorno
  const aura = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { ...alma, ...forma, uGrossura: uAura }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `${FORMA_GLSL} void main(){ gl_Position = lugarDaForma(); }`,
    fragmentShader: `uniform float uTempo, uRaiva; varying float vK, vAlt, vPacote; varying vec3 vP, vN, vV; ${RUIDO_GLSL} ${PALETA_GLSL}
      void main(){ vec3 cor = corViva(vAlt); float d = abs(dot(normalize(vN), normalize(vV))), a = n3(vP * 5. + uTempo * .4);
        float fio = pow(1. - abs(n3(vP * vec3(7., 7., 9.) + a * 3. - uTempo * .5) * 2. - 1.), 18.);
        gl_FragColor = vec4((cor * pow(d, 3.) * (.1 + .22 * vPacote) + mix(cor, vec3(1.), .4) * fio * smoothstep(.15, .8, d) * (.55 + .7 * vPacote)) * smoothstep(.6, 1., vK), 1.); }`,
  }))
  aura.renderOrder = 1; nucleo.frustumCulled = aura.frustumCulled = false
  grupo.add(nucleo, aura)

  const brilhoTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!, g = x.createRadialGradient(128, 128, 0, 128, 128, 128)
    for (let i = 0; i <= 12; i++) { const t = i / 12; g.addColorStop(t, `rgba(255,255,255,${(1 - t) ** 4.2})`) }
    x.fillStyle = g; x.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c)
  })()
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilhoTex, color: 0x9b2bff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }))
  grupo.add(halo)

  const onda = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 } },
    vertexShader: `varying vec2 vU; void main(){ vU = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform float uT; varying vec2 vU; void main(){ float r = length(vU); float a = exp(-pow((r - .9) * 46., 2.)) * .8 + exp(-max(0., .9 - r) * 16.) * step(r, .9) * .16; gl_FragColor = vec4(vec3(.75,.25,1.) * a * uT, 1.); }`,
  }))
  onda.visible = false; grupo.add(onda)

  const ponto = new THREE.PointLight(0xb173ff, 0, 46, 1.75)
  if (completa) { ponto.castShadow = true; ponto.shadow.mapSize.set(512, 512); ponto.shadow.camera.near = 0.35; ponto.shadow.bias = -0.004; ponto.shadow.normalBias = 0.06; ponto.shadow.radius = 5 }
  grupo.add(ponto)

  return {
    grupo, ponto, cor, forma,
    /** corpo = quanto a esfera existe (0 enquanto ela é o nome); tubo = espessura do contorno. */
    atualizar(tempo: number, escala: number, forca: number, ondaT: number, camera: THREE.Camera, corpo = 1, tubo = 0.03) {
      const k = forma.uForma.value, cheia = (1 - k) * corpo * (1 - 0.8 * forma.uVeu.value)
      cor.copy(alma.uCorA.value).lerp(alma.uCorB.value, alma.uMuda.value).lerp(VERMELHO, uRaiva.value)
      halo.material.color.copy(cor); ponto.color.copy(cor).lerp(claro, 0.12)
      uTempo.value = tempo; uForca.value = Math.min(2.2, 0.2 + forca * 0.75)
      uGrossura.value = tubo; uAura.value = tubo * 7
      nucleo.scale.setScalar(Math.max(0.0001, escala)); nucleo.position.set(Math.sin(tempo * 41), Math.sin(tempo * 47 + 2), 0).multiplyScalar(uRaiva.value * escala * 0.06)
      // A lâmpada fica sempre ligada, mesmo com força zero: se sumisse, os objetos seriam preparados para a iluminação errada
      nucleo.visible = halo.visible = forca > 0.001; aura.visible = k > 0.4
      halo.scale.setScalar(escala * 6.5 + forca * 0.6); halo.material.opacity = Math.min(0.55, 0.1 + forca * 0.09) * cheia
      ponto.intensity = forca * 120
      onda.visible = ondaT > 0 && ondaT < 1
      if (onda.visible) { onda.quaternion.copy(camera.quaternion); onda.scale.setScalar(0.3 + (1 - (1 - ondaT) ** 3) * 17); (onda.material as THREE.ShaderMaterial).uniforms.uT.value = (1 - ondaT) ** 2 * 1.4 }
    },
  }
}

/** Poeira no ar: só aparece perto da luz. */
export function criarPoeira(n: number) {
  const p = new Float32Array(n * 3); for (let i = 0; i < p.length; i++) p[i] = Math.random() * 22
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3))
  const u = { uTempo: { value: 0 }, uCam: { value: new THREE.Vector3() }, uLuz: { value: new THREE.Vector3() }, uForca: { value: 0 }, uPx: { value: 1 } }
  const m = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uTempo, uForca, uPx; uniform vec3 uCam, uLuz; varying float vA;
      void main(){ vec3 q = position + vec3(sin(uTempo*.2 + position.y), uTempo*.12, cos(uTempo*.17 + position.x)) * .8;
        q = mod(q - uCam + 11., 22.) - 11. + uCam; float d = distance(q, uLuz); vec4 v = viewMatrix * vec4(q, 1.);
        vA = min(.8, uForca * 4. / (1. + d*d)) * smoothstep(.3, 1.6, -v.z); gl_Position = projectionMatrix * v; gl_PointSize = uPx * (7. + 9. * fract(position.x * 7.3)) / max(2.2, -v.z); }`,
    fragmentShader: `varying float vA; void main(){ float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(.8,.5,1.) * smoothstep(1., 0., r) * vA, 1.); }`,
  }))
  m.frustumCulled = false
  return { malha: m, u }
}
