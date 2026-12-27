import type { ProjetoId } from '../config/projetos'
import { FIM, suave } from '../domain/filme'
import { progressoDaRolagem } from '../domain/roteiro'
import { criarSom } from './som'
import { projetoDoEndereco } from './visita'

const raiz = document.documentElement

/** Liga o filme à página: rolagem, toque, legendas e tarjas de cinema. Devolve null se não der para rodar em 3D. */
export async function iniciarSessao(completa: boolean, aoFalhar: () => void) {
  const { Filme } = await import('../three/Filme')
  const canvas = document.querySelector<HTMLCanvasElement>('.filme')!, escuro = document.querySelector<HTMLElement>('.escuro')!, acender = escuro.querySelector<HTMLButtonElement>('.escuro__acender')!
  const paradas = [...document.querySelectorAll<HTMLElement>('[data-parada]')]
  raiz.classList.add('com-filme')
  // No escuro, só os botões da abertura recebem o foco do teclado
  const main = document.querySelector<HTMLElement>('main')!, pular = document.querySelector<HTMLElement>('.pular')!
  const apagar = () => { raiz.classList.add('apagado'); main.inert = pular.inert = true }
  const revelar = () => { raiz.classList.remove('apagado', 'acendendo'); if (!raiz.classList.contains('travado')) main.inert = pular.inert = false }
  if (!projetoDoEndereco()) apagar()
  const filme = new Filme(canvas, completa)
  const fim = new AbortController(), op = { signal: fim.signal }

  const som = criarSom(), botaoSom = document.querySelector<HTMLButtonElement>('.som')!
  const mostrarSom = () => botaoSom.setAttribute('aria-pressed', String(som.ligado))
  mostrarSom(); botaoSom.addEventListener('click', () => { som.alternar(); som.comecar(); mostrarSom() }, op)
  filme.aoEvento = som.evento

  // Textos em cena: a esfera fica translúcida em cima deles. No final, ela se junta ao botão do WhatsApp
  const blocos = paradas.map((e, i) => i < FIM ? [...(e.querySelector('.abertura__texto, .projeto__texto')?.children ?? [])] : [...document.querySelectorAll('.etapas h2, .etapas li, .sobre h2, .sobre p, .fechamento h2, .campos > *, .envio > *')])
  const zap = document.querySelector<HTMLElement>('.fechamento button[type=submit]')!
  let mudou = true
  const olhar = (p: number) => {
    mudou = false; filme.textos = blocos[Math.min(FIM, Math.round(p))].map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.bottom > 0 && r.top < innerHeight)
    const b = zap.getBoundingClientRect(); filme.botao = filme.descanso > 0.5 && b.top > 64 && b.bottom < innerHeight + 8 ? b : null
  }

  let ultimaParada = -1
  let centros: number[] = []
  const medir = () => { centros = paradas.map((e) => { const r = e.getBoundingClientRect(), y = r.top + scrollY; return e.matches('article') ? y + (r.height - innerHeight) / 2 : y }) }
  const rolar = () => { mudou = true; filme.irPara(progressoDaRolagem(scrollY, centros)); filme.descanso = Math.min(1, Math.max(0, (scrollY - centros[FIM] + innerHeight * 0.7) / (innerHeight * 0.7))); raiz.style.setProperty('--depois', String(filme.descanso)) }
  medir(); rolar()
  addEventListener('scroll', rolar, { passive: true, ...op })
  // No celular a barra do navegador some e aparece: só a largura ou uma mudança grande refaz a cena
  let l = innerWidth, a = innerHeight
  addEventListener('resize', () => { if (innerWidth === l && Math.abs(innerHeight - a) < 130) return; l = innerWidth; a = innerHeight; filme.medir(); medir(); rolar() }, op)

  filme.aoAndar = (viagem, p) => {
    const e = filme.esfera; raiz.style.setProperty('--viagem', viagem.toFixed(3)); if (raiz.dataset.cor !== e.cor) { raiz.dataset.cor = e.cor; raiz.style.setProperty('--esfera', e.cor) }
    if (mudou || Math.round(p) !== ultimaParada) { ultimaParada = Math.round(p); olhar(p) }
    raiz.style.setProperty('--uniao', e.uniao.toFixed(3))
    som.atualizar(viagem, e.agito, e.raiva)
    paradas.forEach((e, i) => { const f = 1 - suave(i ? 0.14 : 0.06, i ? 0.32 : 0.3, Math.abs(p - i)); if (i < FIM) { e.style.setProperty('--foco', f.toFixed(3)); e.classList.toggle('em-cena', f > 0.5) } })
  }
  // Arrastar em cima da tela gira o objeto; um toque curto entra no projeto
  let pega: { x: number; id: number } | null = null, arrastou = false
  addEventListener('pointerdown', (e) => { arrastou = false; pega = livre(e) && filme.projetoEm(e.clientX, e.clientY) ? { x: e.clientX, id: e.pointerId } : null }, op)
  for (const t of ['pointerup', 'pointercancel'] as const) addEventListener(t, () => { pega = null }, op)
  addEventListener('pointermove', (e) => {
    if (pega?.id === e.pointerId) { const dx = e.clientX - pega.x; if (arrastou || Math.abs(dx) > 6) { arrastou = true; filme.girar(dx); pega.x = e.clientX } }
    filme.seguir(e.clientX, e.clientY); if (e.pointerType === 'mouse') { filme.sobre = livre(e) && !!filme.projetoEm(e.clientX, e.clientY); raiz.classList.toggle('sobre-tela', filme.sobre) }
  }, { passive: true, ...op })
  const livre = (e: Event) => !(e.target as Element).closest?.('a, button, input, label, form, .visita, .topo')
  // No celular o navegador assume o dedo ao rolar; o toque ainda conta para a esfera
  addEventListener('touchmove', (e) => { const d = e.touches[0]; filme.seguir(d.clientX, d.clientY) }, { passive: true, ...op })
  addEventListener('touchstart', (e) => { const d = e.touches[0]; filme.seguir(d.clientX, d.clientY) }, { passive: true, ...op })
  for (const t of ['keydown', 'wheel'] as const) addEventListener(t, () => filme.notar(), { passive: true, ...op })
  addEventListener('click', (e) => {
    if (!filme.aceso || !livre(e) || arrastou) return
    if (filme.naEsfera(e.clientX, e.clientY)) { filme.pulsar(); som.evento('acalmar', 1); return }
    const id = filme.projetoEm(e.clientX, e.clientY)
    if (id) document.querySelector<HTMLElement>(`[data-entrar="${id}"]`)!.click(); else filme.pulsar()
  }, op)
  acender.addEventListener('click', (e) => {
    const teclado = e.detail === 0
    filme.acender(teclado ? innerWidth / 2 : e.clientX, teclado ? innerHeight / 2 : e.clientY); raiz.classList.add('acendendo'); som.comecar()
    setTimeout(() => { if (fim.signal.aborted) return; revelar(); raiz.classList.add('aceso'); medir(); rolar(); if (teclado) document.querySelector('h1')!.focus({ preventScroll: true }) }, 2300)
  }, op)
  document.addEventListener('visibilitychange', () => { som.cena(!document.hidden && !raiz.classList.contains('em-visita')); if (document.hidden) filme.pausar(); else if (!raiz.classList.contains('em-visita') || filme.mergulhando) filme.ligar() }, op)
  const encerrar = () => { fim.abort(); filme.descartar(); som.encerrar(); revelar(); raiz.classList.remove('com-filme', 'aceso', 'em-visita', 'sobre-tela') }
  // Vira página simples sem tirar a pessoa da seção em que estava
  const cair = () => {
    const onde = [...paradas, ...document.querySelectorAll<HTMLElement>('.sobre, .fechamento')].filter((e) => e.getBoundingClientRect().top <= innerHeight / 2).at(-1)
    encerrar(); aoFalhar(); if (onde && scrollY > 0) onde.scrollIntoView({ behavior: 'instant' })
  }
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cair() }, op)
  escuro.querySelector('.escuro__pular')!.addEventListener('click', cair, op)

  // "Ver os projetos" para na primeira tela já montada, não no meio da viagem
  document.addEventListener('click', (e) => {
    if (!(e.target as Element).closest?.('a[href="#projetos"]')) return
    e.preventDefault(); scrollTo({ top: centros[1], behavior: 'smooth' })
    if (e.detail === 0) paradas[1].querySelector('button')!.focus({ preventScroll: true })
  }, op)
  // Navegando pelo teclado, a câmera vai até o projeto que recebeu o foco
  addEventListener('focusin', (e) => {
    const i = paradas.indexOf((e.target as Element).closest<HTMLElement>('article')!)
    if (i > 0 && (e.target as Element).matches(':focus-visible') && !raiz.classList.contains('travado')) scrollTo({ top: centros[i], behavior: 'smooth' })
  }, op)

  // Veias de energia para o nome no topo, desenhadas uma vez
  const veias = document.createElement('canvas'); veias.width = veias.height = 192
  const vx = veias.getContext('2d')!, vi = vx.createImageData(192, 192)
  for (let y = 0; y < 192; y++) for (let x = 0; x < 192; x++) {
    const k = (Math.PI * 2) / 192, a = Math.sin(x * k * 2 + Math.sin(y * k * 3) * 1.6) + Math.sin(y * k * 4 + Math.sin(x * k * 3 + 1) * 1.8), v = Math.max(0, 1 - Math.abs(a) * 1.5) ** 2
    vi.data.set([255, 255, 255, 70 + 185 * v], (y * 192 + x) * 4)
  }
  vx.putImageData(vi, 0, 0); raiz.style.setProperty('--veias', `url(${veias.toDataURL()})`)

  try { await filme.preparar() } catch (e) { encerrar(); throw e }
  if (!fim.signal.aborted && !projetoDoEndereco()) apagar()
  acender.disabled = false; acender.querySelector('span')!.textContent = 'Toque na tela para acender a luz'
  if (import.meta.env.DEV) (window as unknown as { filme: unknown }).filme = filme

  return {
    async aoAbrir(id: ProjetoId) {
      if (fim.signal.aborted) return
      raiz.classList.remove('apagado'); raiz.classList.add('em-visita', 'aceso'); som.cena(false); medir()
      scrollTo({ top: centros[paradas.findIndex((e) => e.id === `projeto-${id}`)], behavior: 'instant' }); await filme.entrar(id)
    },
    async aoFechar() { if (fim.signal.aborted) return; raiz.classList.remove('em-visita'); som.cena(true); await filme.sair() },
  }
}
