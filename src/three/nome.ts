import * as THREE from 'three'
import { type Alma, PALETA_GLSL, RUIDO_GLSL } from './luz'

/** O nome em energia: as letras são feitas da mesma matéria da esfera, com a mesma cor e o mesmo humor. */
export async function criarNome(texto: string, alma: Alma, completa: boolean) {
  await Promise.race([document.fonts.load('italic 850 200px "Archivo Variable"', texto), new Promise((r) => setTimeout(r, 2500))]).catch(() => {})
  const l = completa ? 2048 : 1024, a = l / 4, c = document.createElement('canvas'); c.width = l; c.height = a
  const x = c.getContext('2d')!; x.fillStyle = '#000'; x.fillRect(0, 0, l, a)
  x.textAlign = 'center'; x.textBaseline = 'middle'; (x as unknown as { fontStretch: string }).fontStretch = 'expanded'
  const fonte = (t: number) => { x.font = `italic 850 ${t}px "Archivo Variable", sans-serif` }
  fonte(a * 0.5); fonte((a * 0.5 * l * 0.84) / x.measureText(texto).width)
  // Vermelho = letra; verde = distância até ela, para as bordas e as faíscas
  x.globalCompositeOperation = 'lighter'; x.fillStyle = '#f00'; x.fillText(texto, l / 2, a / 2)
  x.shadowColor = '#0f0'; x.shadowBlur = a * 0.13; x.shadowOffsetX = l * 2; x.fillStyle = '#000'
  for (let i = 0; i < 2; i++) { x.fillStyle = '#0f0'; x.fillText(texto, l / 2 - l * 2, a / 2) }
  const mapa = new THREE.CanvasTexture(c); mapa.anisotropy = 4
  const uVer = { value: 0 }, uJunta = { value: 0 }, uPerto = { value: new THREE.Vector3() }
  const malha = new THREE.Mesh(new THREE.PlaneGeometry(4, 1, 200, 50), new THREE.ShaderMaterial({
    uniforms: { ...alma, uMapa: { value: mapa }, uVer, uJunta, uPerto }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    // Juntando, as letras escorrem em espiral para dentro da esfera: o que está mais perto vai primeiro
    vertexShader: `uniform float uJunta, uTempo; uniform vec3 uPerto; varying vec2 vU; varying vec3 vL; varying float vJ; ${RUIDO_GLSL}
      void main(){ vU = uv; vL = position; vec3 r = position - uPerto; float atraso = .5 * min(1., length(r.xy) / 2.4) + .3 * n3(vec3(position.xy * 4., 7.));
        float k = clamp(uJunta * 1.8 - atraso, 0., 1.); k *= k * (3. - 2. * k); vJ = k; float a = k * 2.6, c = cos(a), s = sin(a); r.xy = mat2(c, s, -s, c) * r.xy;
        vec3 p = uPerto + r * (1. - k); p.z += sin(k * 3.1416) * .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    fragmentShader: `uniform sampler2D uMapa; uniform float uTempo, uVer, uRaiva; uniform vec3 uPerto; varying vec2 vU; varying vec3 vL; varying float vJ; ${RUIDO_GLSL} ${PALETA_GLSL}
      void main(){
        vec3 q = vec3(vL.xy * 2.6, uTempo * .22);
        vec2 ferve = vec2(n3(q * 2.4 + uTempo * .5), n3(q * 2.4 + 9. - uTempo * .5)) - .5; ferve += uRaiva * 1.6 * (vec2(n3(q * 7. + uTempo * 4.), n3(q * 7. + 5. - uTempo * 4.)) - .5);
        vec2 m = texture2D(uMapa, vU + ferve * vec2(.0045, .018) * (1. + 2. * uRaiva)).rg; float s = smoothstep(.35, .65, m.r), g = m.g;
        vec3 cor = corViva(vL.y + .5);
        float a = n3(q * 1.7), veia = pow(1. - abs(n3(q * 2.1 + a * 2.8 - uTempo * .4) * 2. - 1.), 15.) + .55 * pow(1. - abs(n3(q * 5.5 + a * 4. + uTempo * .6) * 2. - 1.), 11.);
        float borda = s * (1. - smoothstep(.55, .98, g)), faisca = pow(1. - abs(n3(q * vec3(3.4, 3.4, 9.) + a * 3.) * 2. - 1.), 16.) * g * (1. - s);
        vec3 k = s * (mix(cor, vec3(1.), .5) * (.62 + .3 * a) + vec3(1.) * veia * .8 + mix(cor, vec3(1.), .5) * borda * .9) + mix(cor, vec3(1.), .3) * faisca * 1.1 + cor * g * g * (1. - s) * .22;
        k *= (1. + 1.2 * vJ) * (1. - smoothstep(.8, .97, vJ));
        gl_FragColor = vec4(k * smoothstep(0., .25, uVer * 1.25 - n3(vec3(vL.xy * 5., 3.))), 1.);
      }`,
  }))
  malha.renderOrder = 2
  return { malha, uVer, uJunta, uPerto }
}
