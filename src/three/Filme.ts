import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { PROJETOS, type ProjetoId } from '../config/projetos'
import { SITE } from '../config/site'
import { corDominante } from '../domain/cor'
import { abertura, FIM, quadroDoFilme, suave } from '../domain/filme'
import { calma, veuDoTexto, viver } from '../domain/humor'
import { ajustarNitidez, type Nitidez } from '../domain/nitidez'
import { Caminho, lugar } from './caminho'
import { criarCaverna } from './caverna'
import { criarEstudio, iluminar } from './estudio'
import { criarAlma, criarLuz, criarPoeira, ROXO } from './luz'
import { criarNome } from './nome'
import { SALTOS } from './objetos'
import type { Objeto } from './objetos/tipos'
import { criarRaios } from './raios'
import { texturaDePedra } from './rocha'
import { ALTURA, criarTela, LARGURA, type Tela } from './Tela'

/** Película: grão, bordas escuras e leve separação de cor nos cantos. */
const PELICULA = {
  uniforms: { tDiffuse: { value: null }, uTempo: { value: 0 }, uVel: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTempo, uVel; varying vec2 vUv;
    void main(){ vec2 c = vUv - .5; float r = dot(c, c); vec2 d = c * r * (.006 + .03 * uVel);
      vec3 k = vec3(texture2D(tDiffuse, vUv - d).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv + d).b);
      float g = fract(sin(dot(gl_FragCoord.xy + fract(uTempo) * 91.7, vec2(12.9898, 78.233))) * 43758.5453) - .5;
      k *= 1. - smoothstep(.12, .62, r) * .75; k += g * .035 * (.25 + k); gl_FragColor = vec4(k, 1.); }`,
}

const mola = (a: number, b: number, forca: number, dt: number) => a + (b - a) * (1 - Math.exp(-forca * dt))

/** O que aconteceu neste instante, para o som acompanhar. */
export type Evento = 'raio' | 'salto' | 'absorver' | 'irritar' | 'acalmar' | 'esticar' | 'rachar'

/** A cor que mais aparece na captura, viva o bastante para virar luz. */
function corDaCaptura(img: CanvasImageSource) {
  const c = document.createElement('canvas'); c.width = 48; c.height = 30
  const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(img, 0, 0, 48, 30)
  const h = corDominante(x.getImageData(0, 0, 48, 30).data)
  return h === null ? new THREE.Color(ROXO) : new THREE.Color().setHSL(h, 0.92, 0.56, THREE.SRGBColorSpace)
}

export class Filme {
  private r: THREE.WebGLRenderer
  private cena = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(45, 1, 0.1, 110)
  private composer: EffectComposer
  private bloom: UnrealBloomPass
  private pelicula: ShaderPass
  private caverna: ReturnType<typeof criarCaverna>
  private luz: ReturnType<typeof criarLuz>
  private fundo = new THREE.PointLight(0x4b1dff, 0, 40, 1.6)
  private ceu = new THREE.HemisphereLight(0x8a4dff, 0x12002a, 0)
  private poeira: ReturnType<typeof criarPoeira>
  private alma = criarAlma(); private cores: THREE.Color[] = []; private corAlvo = -1
  private raios: ReturnType<typeof criarRaios>; private nome: Awaited<ReturnType<typeof criarNome>> | null = null
  private humor = calma(); private mexeu = false; private ponteiro = new THREE.Vector2(); private seguindo = 0; private desvio = new THREE.Vector3(); private semPonteiro = 99
  /** Textos na tela agora, em pixels: em cima deles a esfera fica translúcida. */
  textos: DOMRect[] = []
  /** Botão do WhatsApp, em pixels, quando está à vista: a esfera se junta a ele. */
  botao: DOMRect | null = null
  /** Onde a esfera está na página, a forma dela (0 esfera, 1 contorno), quanto já se juntou ao botão e o humor. */
  readonly esfera = { x: 0, y: 0, raio: 0, raiva: 0, agito: 0, forma: 0, uniao: 0, cor: '#ae39f8' }
  private casa = new THREE.Vector3(); private raioDaCasa = 0.44; private forma = 0; private uniao = 0; private rachou = 0
  aoEvento: (e: Evento, forca: number) => void = () => {}
  private telas: Tela[] = []
  private saltos: { o: Objeto; x: number; v: number; abre: number; desde: number }[] = []
  private produto = new THREE.PointLight(0xfff4ea, 0, 5, 1.6)
  private giro = 0; private giroV = 0
  private pedra: THREE.DataTexture; private fim = false; private preparando = true; private compilando: Promise<unknown> = Promise.resolve()
  private caminho = new Caminho(6)
  private relogio = 0; private ultimo = 0; private quadro = 0; private ligado = false
  private p = 0; private pAlvo = 0; private mouse = new THREE.Vector2(); private mira = new THREE.Vector2()
  private ignicao = -1; private origem = new THREE.Vector3(); private pulso = 0
  private zoom = 0; private zoomAlvo = 0; private zoomId = 0; private aoChegar: (() => void) | null = null
  private larg = 0; private alt = 0; private px = 1; private nitidez: Nitidez = { px: 1 }; private soma = 0; private contagem = 0
  private raio = new THREE.Raycaster(); private v2 = new THREE.Vector2(); private readonly v2um = new THREE.Vector3(1, 1, 1)
  private v = new THREE.Vector3(); private w = new THREE.Vector3(); private posLuz = new THREE.Vector3(0, 0, 0)
  /** Chamado a cada quadro com o quanto a câmera está viajando (0 parada, 1 em plena descida). */
  aoAndar: (viagem: number, p: number) => void = () => {}

  constructor(private canvas: HTMLCanvasElement, private completa: boolean) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
    this.r.toneMapping = THREE.NeutralToneMapping
    this.r.shadowMap.enabled = completa; this.r.shadowMap.type = THREE.PCFShadowMap
    this.cena.background = new THREE.Color(0x020004); this.cena.fog = new THREE.FogExp2(0x040009, 0.034)
    const pedra = (this.pedra = texturaDePedra(completa ? 1024 : 512))
    this.caverna = criarCaverna(pedra, completa); this.luz = criarLuz(completa, this.alma); this.raios = criarRaios(completa); this.poeira = criarPoeira(completa ? 2600 : 900)
    this.cena.add(this.caverna.grupo, this.luz.grupo, this.poeira.malha, this.fundo, this.ceu, this.produto, this.raios.grupo)
    const carregador = new THREE.TextureLoader()
    PROJETOS.forEach((p, i) => {
      const t = carregador.load(p.captura, (x) => { this.r.initTexture(x); this.cores[i] = corDaCaptura(x.image as CanvasImageSource) }); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
      const tela = criarTela(t, pedra, 11 + i * 13, completa)
      tela.grupo.position.copy(lugar(i + 1)); this.telas.push(tela); this.cena.add(tela.grupo)
    })
    this.composer = new EffectComposer(this.r, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: completa ? 4 : 0 }))
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.42, 0.6, 1); this.pelicula = new ShaderPass(PELICULA)
    for (const x of [new RenderPass(this.cena, this.camera), this.bloom, new OutputPass(), this.pelicula]) this.composer.addPass(x)
    this.px = Math.min(devicePixelRatio, completa ? 1.5 : 1.25)
    this.nitidez = { px: this.px }; this.medir()
  }

  /** Compila tudo antes da luz acender, para o filme não engasgar. */
  async preparar() {
    this.nome = await criarNome(SITE.nome, this.alma, this.completa); if (this.fim) return
    this.cena.add(this.nome.malha); this.luz.atualizar(0, 1, 1, 0.5, this.camera)
    await this.compilar(this.cena); if (this.fim) return
    this.desenhar(0.016); this.ligar()
    // A luz já pode acender: os objetos ficam prontos durante a abertura, na ordem em que aparecem
    this.criarObjetos().catch((e) => console.warn('Objetos 3D indisponíveis; o filme segue sem eles.', e)).finally(() => { this.preparando = false; this.soma = this.contagem = 0 })
  }
  /** Compila com o mesmo tipo de alvo do filme: com outro, a placa de vídeo refaria tudo na primeira aparição. */
  private compilar(o: THREE.Object3D) {
    this.r.setRenderTarget(this.composer.readBuffer)
    this.compilando = this.r.compileAsync(o, this.camera, this.cena)
    this.r.setRenderTarget(null)
    return this.compilando
  }

  /** Um objeto por vez: cria, compila e desenha minúsculo, para nada travar quando ele saltar. */
  private async criarObjetos() {
    const estudio = criarEstudio(this.r), alvo = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, samples: this.composer.readBuffer.samples })
    const respiro = () => new Promise((r) => setTimeout(r, 30))
    for (const [i, p] of PROJETOS.entries()) {
      await respiro(); if (this.fim) break
      const o = SALTOS[p.id].criar(this.completa, this.pedra); iluminar(o.grupo, estudio)
      await respiro(); if (this.fim) break
      await this.compilar(o.grupo); if (this.fim) break
      o.grupo.position.copy(this.camera.position).add(this.camera.getWorldDirection(this.w).multiplyScalar(3)); o.atualizar(0, 0.6); this.cena.add(o.grupo)
      this.r.setRenderTarget(alvo); this.r.render(this.cena, this.camera); this.r.setRenderTarget(null)
      o.grupo.visible = false; this.telas[i].grupo.add(o.grupo); this.saltos.push({ o, x: 0, v: 0, abre: 0, desde: 0 })
    }
    alvo.dispose()
  }
  /** Gira o objeto que está para fora (arraste do mouse ou do dedo). */
  girar(dx: number) { this.giroV = dx * 0.55; this.giro += dx * 0.009 }

  medir() {
    const l = innerWidth, a = this.canvas.clientHeight || innerHeight
    this.larg = l; this.alt = a
    this.r.setPixelRatio(this.px); this.r.setSize(l, a, false)
    this.composer.setPixelRatio(this.px); this.composer.setSize(l, a)
    this.camera.aspect = l / a
    const tg = 2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2))
    const dist = this.retrato ? Math.max(LARGURA / 0.88 / (tg * this.camera.aspect), ALTURA / 0.4 / tg) : Math.max(LARGURA / 0.5 / (tg * this.camera.aspect), ALTURA / 0.66 / tg)
    this.caminho = new Caminho(dist)
    this.poeira.u.uPx.value = this.px * a / 500
  }
  private get retrato() { return this.larg / this.alt < 1.05 }

  irPara(p: number) { if (Math.abs(p - this.pAlvo) > 1e-4) this.mexeu = true; this.pAlvo = p }
  /** A pessoa mexeu o mouse ou o dedo: a esfera vai atrás. */
  seguir(x: number, y: number) { this.apontar(x, y); this.ponteiro.set(x, y); this.semPonteiro = 0; this.mexeu = true }
  /** Qualquer outro sinal de vida, como o teclado. */
  notar() { this.mexeu = true }
  naEsfera(x: number, y: number) { return this.aceso && this.forma < 0.3 && this.uniao < 0.3 && Math.hypot(x - this.esfera.x, y - this.esfera.y) < Math.max(34, this.esfera.raio * 1.3) }
  apontar(x: number, y: number) { this.mouse.set((x / this.larg) * 2 - 1, 1 - (y / this.alt) * 2) }
  get posicao() { return this.p }
  get aceso() { return this.ignicao >= 0 }

  acender(x: number, y: number) {
    if (this.aceso) return
    this.apontar(x, y); this.raio.setFromCamera(this.mouse, this.camera)
    this.origem.copy(this.raio.ray.origin).addScaledVector(this.raio.ray.direction, 5.5); this.ignicao = 0
  }
  pulsar() { if (this.aceso) this.pulso = 1 }

  /** Leva um ponto da página para a cena, na profundidade pedida. */
  private noMundo(x: number, y: number, z: number, alvo: THREE.Vector3) {
    this.raio.setFromCamera(this.v2.set((x / this.larg) * 2 - 1, 1 - (y / this.alt) * 2), this.camera)
    const o = this.raio.ray.origin, d = this.raio.ray.direction, k = (z - o.z) / d.z
    alvo.copy(o).addScaledVector(d, k); return k > 0
  }

  /** Projeto sob o ponteiro, se a tela dele estiver inteira. */
  projetoEm(x: number, y: number): ProjetoId | null {
    const i = Math.round(this.p); if (i < 1 || i >= FIM || Math.abs(this.p - i) > 0.2 || !this.aceso) return null
    this.apontar(x, y); this.raio.setFromCamera(this.mouse, this.camera)
    const g = this.telas[i - 1].grupo, o = g.worldToLocal(this.v.copy(this.raio.ray.origin)), d = this.w.copy(this.raio.ray.direction).transformDirection(g.matrixWorld.clone().invert())
    const t = -o.z / d.z, px = o.x + d.x * t, py = o.y + d.y * t
    return t > 0 && Math.abs(px) < LARGURA / 2 && Math.abs(py) < ALTURA / 2 ? PROJETOS[i - 1].id : null
  }

  /** A luz toma a forma da tela e a câmera mergulha nela. */
  entrar(id: ProjetoId): Promise<void> {
    this.zoomId = PROJETOS.findIndex((p) => p.id === id) + 1; this.zoomAlvo = 1
    if (!this.aceso) this.ignicao = 9
    this.pAlvo = this.p = this.zoomId; this.ligar()
    return new Promise((r) => { this.aoChegar = r })
  }
  /** Entrando num projeto: a câmera ainda não chegou na tela. */
  get mergulhando() { return !!this.aoChegar }
  sair(): Promise<void> { this.zoomAlvo = 0; this.aoChegar = null; this.ligar(); return new Promise((r) => setTimeout(r, 420)) }

  ligar() { if (this.ligado || this.fim) return; this.ligado = true; this.ultimo = performance.now(); this.quadro = requestAnimationFrame(this.rodar) }
  pausar() { this.ligado = false; cancelAnimationFrame(this.quadro) }

  private rodar = (agora: number) => {
    if (!this.ligado) return
    this.quadro = requestAnimationFrame(this.rodar)
    const bruto = agora - this.ultimo; this.ultimo = agora
    // Aparelho sofrendo: baixa a resolução aos poucos, sem mudar o filme
    if (bruto < 200 && !this.preparando) {
      this.soma += bruto
      if (++this.contagem === 60) { this.nitidez = ajustarNitidez(this.nitidez, this.soma / 60); this.soma = this.contagem = 0; if (this.nitidez.px !== this.px) { this.px = this.nitidez.px; this.medir() } }
    }
    this.desenhar(Math.min(0.05, Math.max(0.001, bruto / 1000)))
  }

  private lugarDaLuz(p: number, alvo: THREE.Vector3) {
    const i = Math.min(FIM, Math.floor(p)), f = p - i, t = this.relogio
    const canto = (n: number, v: THREE.Vector3) => {
      v.copy(lugar(n)); if (n === 0 || n === FIM) return n ? v.add(this.w.set(this.retrato ? 0.9 : 1.5, this.retrato ? 2.2 : 1.05, 0)) : v
      return v.add(this.w.set(-0.55 + Math.sin(t * 0.7) * 0.3, 1.1 + Math.sin(t * 0.9) * 0.07, -0.12 + Math.cos(t * 0.6) * 0.3))
    }
    canto(i, alvo); if (i >= FIM) return alvo
    // Mergulha no centro da tela (que explode) e segue para o fundo
    const centro = lugar(i), b = canto(i + 1, new THREE.Vector3())
    alvo.lerp(centro, suave(0.12, 0.27, f))
    const v = suave(0.25, 0.8, f); alvo.lerp(b, v)
    alvo.x += Math.sin(v * Math.PI * 2) * 1.3; alvo.y += Math.sin(v * Math.PI) * 1.2
    return alvo
  }

  private desenhar(dt: number) {
    const t = (this.relogio += dt)
    const antes = this.p; this.p = Math.abs(this.pAlvo - this.p) < 1e-4 ? this.pAlvo : mola(this.p, this.pAlvo, 4.2, dt)
    const vel = Math.min(1, Math.abs(this.p - antes) / dt / 0.9), q = quadroDoFilme(this.p), f = q.s % 1, viagem = Math.sin(Math.PI * f) ** 2
    this.mira.lerp(this.mouse, 1 - Math.exp(-3 * dt)); this.pulso = mola(this.pulso, 0, 2.6, dt)

    /* ----- Ignição: nasce, explode, encolhe e vira esfera ----- */
    let escala = 0, forca = 0, onda = 0, corpo = 1
    if (this.aceso) {
      const g = (this.ignicao += dt), ab = abertura(g, this.p); corpo = ab.esfera
      const explode = suave(0.18, 0.95, g) * (1 - suave(1.15, 2.5, g)), fica = suave(1.6, 2.6, g)
      const respira = 1 + Math.sin(t * 1.5) * 0.06 + Math.sin(t * 2.7) * 0.03
      escala = 0.05 * suave(0, 0.1, g) + 1.5 * explode + fica * (0.21 + (this.raioDaCasa - 0.21) * (1 - suave(0.2, 0.9, this.p))) * respira
      escala *= corpo
      forca = 0.25 * suave(0, 0.12, g) + 6.5 * explode + fica * 0.95 * respira
      onda = (g - 0.2) / 1.7
      this.lugarDaLuz(this.p, this.posLuz); if (g < 2.4) this.posLuz.lerpVectors(this.origem, this.posLuz.clone(), suave(1.1, 2.3, g))
    }
    const i0 = Math.round(this.p), fim = suave(FIM - 0.7, FIM, this.p)
    escala *= 1 + this.pulso * 0.9 + fim * 1.6; forca *= 1 + this.pulso * 3 + viagem * 0.7 + fim * 0.8; forca *= 1 - this.descanso * 0.6 * (1 - this.uniao); escala *= 1 - this.descanso * 0.5
    if (this.p < 0.5 && this.aceso) this.posLuz.add(this.v.set(this.mira.x * 0.5, this.mira.y * 0.35, 0).multiplyScalar(suave(6.5, 8, this.ignicao)))

    /* ----- Vida da esfera: segue, se irrita, absorve a cor do card ----- */
    const calmo = this.humor.raiva === 0, parada = Math.round(this.p), perto = 1 - viagem, livre = this.aceso && this.ignicao > 3.4 && !this.zoomAlvo && this.p < FIM - 0.4
    const antesRaiva = this.humor.raiva; this.humor = viver(this.humor, dt, this.mexeu, livre); this.mexeu = false
    if (calmo && this.humor.raiva > 0) this.aoEvento('irritar', 1)
    if (antesRaiva > 0.5 && this.humor.raiva <= 0.5) { this.aoEvento('acalmar', 1); this.pulso = 0.5 }
    this.alma.uRaiva.value = suave(0, 1, this.humor.raiva)
    this.semPonteiro += dt; this.seguindo = mola(this.seguindo, livre && corpo > 0.95 && this.semPonteiro < 3.5 && this.humor.raiva < 0.3 ? perto ** 3 : 0, 4, dt)
    // Na abertura ela descansa no espaço livre ao lado (ou acima) do título
    if (this.p < 0.5 && this.aceso && this.casa.lengthSq()) this.posLuz.lerp(this.v.copy(this.casa).add(this.w.set(Math.sin(t * 0.7) * 0.1, Math.sin(t * 0.9) * 0.08, 0)), suave(1.3, 2.4, this.ignicao) * (1 - suave(0.05, 0.4, this.p)))
    this.w.set(0, 0, 0)
    if (this.seguindo > 0.01) {
      const x = this.ponteiro.x, y = this.ponteiro.y - (this.retrato ? 60 : 0)
      if (this.noMundo(x, y, lugar(parada).z + (parada ? 1.7 : 0.4), this.w)) this.w.sub(this.posLuz).multiplyScalar(this.seguindo * (1 - this.forma)); else this.w.set(0, 0, 0)
    }
    const agito = Math.min(1, this.desvio.distanceTo(this.w) * 0.8); this.esfera.agito = mola(this.esfera.agito, agito, 6, dt)
    this.desvio.lerp(this.w, 1 - Math.exp(-(this.seguindo > 0.01 ? 5.5 : 2.5) * dt)); this.posLuz.add(this.desvio)
    escala *= (1 - 0.3 * this.seguindo) * (1 + 0.16 * this.alma.uRaiva.value); forca *= 1 + 0.35 * this.alma.uRaiva.value

    /* ----- Forma: contorno do card, ou do botão do WhatsApp no final ----- */
    const antesUniao = this.uniao; this.uniao = mola(this.uniao, this.botao ? 1 : 0, 2.6, dt); if (antesUniao < 0.6 && this.uniao >= 0.6) this.aoEvento('esticar', 1)
    if (this.botao && this.noMundo(this.botao.x + this.botao.width / 2, this.botao.y + this.botao.height / 2, this.camera.position.z - 4, this.w)) { this.posLuz.lerp(this.w, suave(0, 0.75, this.uniao)); escala *= 1 - 0.78 * suave(0, 0.75, this.uniao) }
    const antesForma = this.forma; this.forma = this.telas[i0 - 1] ? mola(this.forma, this.aceso ? q.contorno : 0, 7, dt) * (1 - suave(0.42, 0.5, Math.abs(this.p - i0))) : 0
    if (antesForma < 0.3 && this.forma >= 0.3 && this.p < i0 + 0.1) this.aoEvento('esticar', 1)
    const racha = i0 >= 1 && i0 <= PROJETOS.length ? q.racha[i0 - 1] : 0
    if (this.rachou < 0.15 && racha >= 0.15) this.aoEvento('rachar', 1); this.rachou = racha

    const corAlvo = livre && q.contorno > 0.5 && this.cores[i0 - 1] ? i0 : 0, a = this.alma
    if (this.corAlvo !== corAlvo) {
      a.uCorA.value.lerp(a.uCorB.value, a.uMuda.value); a.uCorB.value.set(corAlvo ? this.cores[corAlvo - 1] : ROXO); a.uMuda.value = 0
      if (corAlvo) { this.pulso = 0.35; this.aoEvento('absorver', 1); this.aoEvento('salto', corAlvo) } this.corAlvo = corAlvo
    }
    a.uMuda.value = Math.min(1, a.uMuda.value + dt / (corAlvo ? 1.5 : 0.7))

    /* ----- Câmera ----- */
    this.caminho.ponto(q.s, this.camera.position); this.caminho.olhar(q.s, this.v)
    const treme = (vel * 0.05 + Math.max(0, 1 - Math.abs(this.ignicao - 0.9) / 0.8) * (this.aceso ? 0.09 : 0)), m = (k: number) => Math.sin(t * 23 + k * 7) * 0.6 + Math.sin(t * 37 + k * 3) * 0.4
    this.camera.position.x += this.mira.x * 0.22 + m(1) * treme + Math.sin(t * 0.35) * 0.06; this.camera.position.y += this.mira.y * 0.22 + m(2) * treme + Math.cos(t * 0.41) * 0.05
    this.zoom = Math.abs(this.zoomAlvo - this.zoom) < 0.002 ? this.zoomAlvo : mola(this.zoom, this.zoomAlvo, this.zoomAlvo ? 2.6 : 5, dt)
    const z = this.zoom * this.zoom * (3 - 2 * this.zoom)
    if (z > 0) {
      const tg = 2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)), perto = Math.min(ALTURA / tg, LARGURA / (tg * this.camera.aspect)) * 0.96
      this.camera.position.lerp(lugar(this.zoomId).add(this.w.set(0, 0, perto)), z); this.v.lerp(this.w.set(0, 0, -1), z)
      this.posLuz.lerp(this.w.copy(lugar(this.zoomId)).add(this.origem.set(0, 0, 0.25)), Math.min(1, z * 2.2)); escala *= 1 - Math.min(1, z * 2.4)
    }
    this.w.copy(this.camera.position).add(this.v); this.camera.up.set(Math.sin(q.s * Math.PI * 2) * 0.09 * (1 - z), 1, 0); this.camera.lookAt(this.w)
    // Desloca o assunto: tela à direita no computador, em cima no celular
    const lado = (this.p < 1 ? 0.95 : 1 - suave(6.2, 7, this.p)) * (1 - z)
    this.camera.setViewOffset(this.larg, this.alt, this.retrato ? 0 : -this.larg * 0.205 * lado, this.alt * (this.retrato ? 0.19 : -0.03) * lado, this.larg, this.alt)

    /* ----- Nome em energia e raios ----- */
    if (this.nome) {
      const n = this.nome, ab = abertura(this.ignicao, this.p), ver = this.aceso ? ab.nome : 0
      n.uVer.value = ver; n.uJunta.value = ab.junta; n.malha.visible = ver > 0.001 || this.preparando; n.malha.scale.setScalar(this.retrato ? 0.9 : this.alt < 520 ? 0.68 : 0.98)
      const topo = Math.min(...this.textos.map((r) => r.top)), livre = topo - 72, m = (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * this.camera.position.z) / this.alt
      if (this.p > 0.4) { /* o nome já se foi: fica tudo onde estava */ }
      else if (this.retrato && this.textos.length) { this.noMundo(this.larg / 2, 72 + livre / 2, 0, this.casa); n.malha.position.copy(this.casa); this.raioDaCasa = Math.min(livre * 0.34, this.larg * 0.2) * m }
      else if (this.alt < 520) { this.noMundo(this.larg * 0.79, this.alt * 0.62, 0, this.casa); n.malha.position.copy(this.casa); this.raioDaCasa = this.alt * 0.15 * m } // celular deitado: abaixo do título
      else { n.malha.position.set(0.2, 0.86, 0); this.casa.set(0.35, 0, 0.3); this.raioDaCasa = 0.56 }
      n.malha.rotation.set(-this.mira.y * 0.1, this.mira.x * 0.14 - (this.retrato ? 0 : 0.12), 0)
      n.uPerto.value.copy(this.posLuz); n.malha.updateMatrixWorld(); n.malha.worldToLocal(n.uPerto.value)
    }
    this.camera.updateMatrixWorld()
    const { clarao, nasceu } = this.raios.atualizar(dt, this.aceso && this.ignicao > 3 && z < 0.02 && this.descanso < 0.5, Math.max(viagem, this.humor.raiva), this.camera); if (nasceu) this.aoEvento('raio', nasceu)

    /* ----- Luzes ----- */
    const L = this.luz, fm = L.forma, uniao = suave(0.6, 0.97, this.uniao), forma = Math.max(this.forma, uniao); let tubo = 0.017 * (1 - z)
    if (uniao > 0 && this.botao) {
      // Contorno do botão: um retângulo a 4 unidades da câmera, do tamanho exato dele na página
      const b = this.botao, m = (8 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2))) / this.alt, d = this.camera.getWorldDirection(this.v)
      this.w.copy(this.camera.position).addScaledVector(d, 4); const c = new THREE.Vector3(((b.x + b.width / 2) - this.larg / 2) * m, (this.alt / 2 - (b.y + b.height / 2)) * m, 0).applyQuaternion(this.camera.quaternion)
      fm.uTela.value.compose(this.w.add(c), this.camera.quaternion, this.v2um); const h = (b.height / 2 + 5) * m; fm.uMeia.value.set((b.width / 2 + 5) * m, h, h * 0.98, 0); tubo = 3.2 * m
    } else if (this.forma > 0) { fm.uTela.value.copy(this.telas[i0 - 1].grupo.matrixWorld); fm.uMeia.value.set(LARGURA / 2 + 0.03, ALTURA / 2 + 0.03, 0.06, 0); tubo *= (1 - 0.35 * racha) * (this.sobre ? 1.5 : 1) }
    fm.uForma.value = forma; fm.uPertoF.value = mola(fm.uPertoF.value, this.seguindo * this.forma, 6, dt)
    if (this.forma > 0.5 && this.semPonteiro < 3.5) { const g = this.telas[i0 - 1].grupo; if (this.noMundo(this.ponteiro.x, this.ponteiro.y, g.position.z, this.w)) { g.worldToLocal(this.w); this.w.x = Math.min(1.63, Math.max(-1.63, this.w.x)); this.w.y = Math.min(1.03, Math.max(-1.03, this.w.y)); if (1.63 - Math.abs(this.w.x) < 1.03 - Math.abs(this.w.y)) this.w.x = Math.sign(this.w.x) * 1.63; else this.w.y = Math.sign(this.w.y) * 1.03; this.w.z = 0; fm.uPerto.value.lerp(this.w, 1 - Math.exp(-9 * dt)) } }
    const eEsfera = this.esfera; fm.uVeu.value = mola(fm.uVeu.value, veuDoTexto(eEsfera.x, eEsfera.y, eEsfera.raio, this.textos), 7, dt)
    L.grupo.position.copy(this.posLuz); L.atualizar(t, escala, forca, onda, this.camera, corpo, tubo)
    // Esticada, a lâmpada recua para trás da tela: o card fica recortado contra a caverna iluminada
    L.ponto.position.set(0, 0, 0); if (this.forma > 0) L.ponto.position.copy(this.w.copy(lugar(i0)).add(this.v.set(0, 0.5, -1.1)).sub(this.posLuz)).multiplyScalar(this.forma)
    this.caminho.ponto(Math.min(FIM, this.p + 0.95), this.fundo.position); this.fundo.intensity = this.aceso ? 42 * suave(1.8, 4, this.ignicao) * (0.5 + viagem) + clarao * 95 : 0
    this.ceu.intensity = this.aceso ? 0.03 * suave(1, 4, this.ignicao) + Math.min(1, forca / 7) * 0.12 : 0

    // O ar ganha cor quando há luz: as rochas distantes viram silhueta
    ;(this.cena.fog as THREE.FogExp2).color.setRGB(0.0045, 0.0005, 0.013).multiplyScalar(Math.min(2.2, forca)); (this.cena.background as THREE.Color).copy((this.cena.fog as THREE.FogExp2).color)

    /* ----- Telas ----- */
    this.telas.forEach((x, k) => {
      const n = k + 1, mt = q.montagem[k], qb = q.quebra[k]
      x.grupo.visible = this.aceso && mt > 0 && qb < 1; if (!x.grupo.visible) return
      x.u.uMonta.value = mt; x.u.uQuebra.value = qb; x.u.uTempo.value = t; x.u.uClarao.value = n === this.zoomId ? z : 0
      x.u.uRacha.value = Math.max(q.racha[k], n === i0 ? this.alma.uRaiva.value * 0.42 : 0); x.u.uEnergia.value.copy(this.luz.cor)
      const solto = 1 - z
      x.grupo.rotation.set(-this.mira.y * 0.16 * solto, ((this.retrato ? 0 : -0.17) + this.mira.x * 0.17) * solto, 0)
      x.grupo.updateMatrixWorld(); x.uLuz.value.copy(this.posLuz); x.grupo.worldToLocal(x.uLuz.value)
    })
    /* ----- Objetos que saltam das telas ----- */
    this.giroV = mola(this.giroV, 0, 3, dt); this.giro += this.giroV * dt; this.produto.intensity = 0
    this.saltos.forEach((x, k) => {
      const c = SALTOS[PROJETOS[k].id], n = k + 1, fora = this.aceso && q.salto === n && Math.abs(this.p - this.pAlvo) < 0.35 && !this.zoomAlvo && z < 0.02
      if (fora && x.desde === 0) this.giro = this.giroV = 0
      x.desde = fora ? x.desde + dt : 0
      // Mola com sobra: passa do ponto e volta, como algo com peso
      for (let j = 0; j < 4; j++) { const h = dt / 4; x.v += (((fora ? 1 : 0) - x.x) * (fora ? 46 : 90) - x.v * (fora ? 7 : 17)) * h; x.x += x.v * h }
      const g = x.o.grupo; g.visible = x.x > 0.02 && this.telas[k].grupo.visible
      const u = this.telas[k].u.uSalto.value; u.set(c.x / LARGURA + 0.5, c.y / ALTURA + 0.5, fora ? x.desde : g.visible ? 9 * x.x : -1)
      if (!g.visible) return
      // Sai aberto, monta-se no ar e reabre de tempos em tempos ou com o ponteiro em cima
      const ciclo = x.desde % 8, abrir = this.sobre || x.desde < 1.5 || (x.desde > 8 && ciclo < 2.4) ? 1 : 0
      x.abre = mola(x.abre, fora ? abrir : 0.6, 2.6, dt)
      const e = Math.max(0.01, x.x), r = this.retrato ? 0.86 : 1
      g.position.set(c.x, c.y + Math.sin(t * 1.1) * 0.035, -0.95 + 1.6 * e); g.scale.setScalar(c.escala * r * (0.3 + 0.7 * e) * (1 - 0.13 * x.abre))
      g.rotation.set(c.inclina + Math.sin(t * 0.7) * 0.03, c.giro + this.giro + (1 - e) * 2.4 + (c.balanco ? Math.sin(x.desde * 0.55) * c.balanco : x.desde * 0.32), Math.sin(t * 0.8) * 0.03)
      x.o.atualizar(t, x.abre)
      this.produto.position.set(c.x - 1.1, c.y + 1.25, 2.3).applyMatrix4(this.telas[k].grupo.matrixWorld); this.produto.intensity = 9 * Math.min(1, e)
    })
    this.caverna.atualizar(t, dt, q.s, this.camera.position, this.posLuz, Math.max(vel, viagem * 0.5), Math.max(this.pulso * 0.5, this.aceso ? suave(0.2, 0.7, this.ignicao) * (1 - suave(1.2, 3, this.ignicao)) : 0))
    this.poeira.u.uTempo.value = t; this.poeira.u.uCam.value.copy(this.camera.position); this.poeira.u.uLuz.value.copy(this.posLuz); this.poeira.u.uForca.value = forca
    this.pelicula.uniforms.uTempo.value = t; this.pelicula.uniforms.uVel.value = mola(this.pelicula.uniforms.uVel.value, vel, 6, dt)
    this.composer.render(dt)
    // Lugar da esfera na página, para o toque e a translucidez
    const e = this.esfera; this.v.copy(this.posLuz).project(this.camera); e.x = (this.v.x * 0.5 + 0.5) * this.larg; e.y = (0.5 - this.v.y * 0.5) * this.alt
    e.raio = (escala * this.alt) / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * Math.max(0.5, this.camera.position.distanceTo(this.posLuz))); e.raiva = this.humor.raiva; e.forma = this.forma; e.uniao = uniao; e.cor = '#' + this.luz.cor.getHexString()
    this.aoAndar(viagem, this.p)
    if (this.aoChegar && this.zoom > 0.985) { const c = this.aoChegar; this.aoChegar = null; c(); this.pausar() }
  }
  sobre = false
  /** 0 durante o filme, 1 quando a pessoa lê o final: a esfera baixa a luz. */
  descanso = 0

  /** Solta tudo o que está na placa de vídeo. Espera o que estiver sendo compilado, senão o three procura materiais que já não existem. */
  descartar() {
    this.fim = true; this.pausar(); this.aoChegar?.(); this.aoChegar = null
    void this.compilando.catch(() => {}).then(() => this.limpar())
  }
  private limpar() { this.cena.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); if (m.material) for (const x of [m.material].flat()) x.dispose() }); this.composer.dispose(); this.r.dispose(); this.r.forceContextLoss(); this.canvas.remove() }
}
