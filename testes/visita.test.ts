// @vitest-environment jsdom
import { beforeEach, expect, test, vi } from 'vitest'
import { PROJETOS } from '../src/config/projetos'
import { montarPagina } from '../src/ui/pagina'
import { criarVisita } from '../src/ui/visita'

const dialogo = () => document.querySelector<HTMLElement>('[role=dialog]')!
const entrar = (id: string) => document.querySelector<HTMLButtonElement>(`[data-entrar="${id}"]`)!
let desligar: () => void

beforeEach(() => {
  desligar?.()
  history.replaceState(null, '', '/')
  document.body.innerHTML = '<div id="app"></div>'
  montarPagina(document.querySelector<HTMLElement>('#app')!)
  desligar = criarVisita({ aoAbrir: async () => {}, aoFechar: async () => {} })
})

test('entrar num projeto abre o site dele, com endereço próprio', async () => {
  entrar('segenergy').click()
  await vi.waitFor(() => expect(dialogo().hidden).toBe(false))
  expect(dialogo().querySelector('iframe')!.src).toBe(PROJETOS[1].url)
  expect(location.hash).toBe('#projeto/segenergy')
  expect(document.querySelector('main')!.inert).toBe(true)
})

test('o botão Voltar do navegador fecha o projeto', async () => {
  entrar('chapa').click()
  await vi.waitFor(() => expect(dialogo().hidden).toBe(false))
  history.back()
  await vi.waitFor(() => expect(dialogo().hidden).toBe(true))
  expect(dialogo().querySelector('iframe')).toBeNull()
  expect(document.querySelector('main')!.inert).toBe(false)
})

test('projeto fora do ar mostra a imagem, sem site quebrado', async () => {
  entrar('contabilidade').click()
  await vi.waitFor(() => expect(dialogo().hidden).toBe(false))
  expect(dialogo().querySelector('iframe')).toBeNull()
  expect(dialogo().querySelector('img')!.getAttribute('src')).toBe('./capturas/contabilidade.webp')
  expect(dialogo().textContent).toContain('Prévia em imagem')
})

test('endereço de projeto que não existe é ignorado', async () => {
  location.hash = '#projeto/nada'
  await new Promise((r) => setTimeout(r, 30))
  expect(dialogo().hidden).toBe(true)
})

test('se o mergulho nunca termina (aba trocada no meio), o site abre mesmo assim', async () => {
  desligar(); vi.useFakeTimers()
  desligar = criarVisita({ aoAbrir: () => new Promise(() => {}), aoFechar: async () => {} })
  entrar('chapa').click(); await vi.advanceTimersByTimeAsync(4000); vi.useRealTimers()
  expect(dialogo().hidden).toBe(false)
})

test('um erro no filme não trava as próximas aberturas', async () => {
  desligar(); desligar = criarVisita({ aoAbrir: async () => { throw new Error('caiu') }, aoFechar: async () => { throw new Error('caiu') } })
  for (const id of ['chapa', 'carina']) {
    entrar(id).click(); await vi.waitFor(() => expect(dialogo().hidden).toBe(false))
    document.querySelector<HTMLButtonElement>('.visita__voltar')!.click(); await vi.waitFor(() => expect(dialogo().hidden).toBe(true))
  }
})

test('Voltar fecha de primeira, mesmo depois de usar o menu dentro do site', async () => {
  entrar('carina').click()
  await vi.waitFor(() => expect(dialogo().hidden).toBe(false))
  history.pushState(null, '', location.hash) // o menu do iframe acrescenta uma entrada como esta
  document.querySelector<HTMLButtonElement>('.visita__voltar')!.click()
  await vi.waitFor(() => expect(dialogo().hidden).toBe(true))
  expect(location.hash).toBe('')
})

test('com o projeto aberto, a página de trás não rola nem recebe foco', async () => {
  entrar('chapa').click()
  await vi.waitFor(() => expect(dialogo().hidden).toBe(false))
  expect(document.documentElement.classList.contains('travado')).toBe(true)
  expect(document.querySelector<HTMLElement>('.pular')!.inert).toBe(true)
  document.querySelector<HTMLButtonElement>('.visita__voltar')!.click()
  await vi.waitFor(() => expect(dialogo().hidden).toBe(true))
  expect(document.documentElement.classList.contains('travado')).toBe(false)
  expect(document.querySelector<HTMLElement>('.pular')!.inert).toBe(false)
})

test('o link direto abre o projeto sem esperar o filme carregar', async () => {
  desligar(); history.replaceState(null, '', '#projeto/chapa')
  desligar = criarVisita({ aoAbrir: () => new Promise(() => {}), aoFechar: async () => {} })
  await vi.waitFor(() => expect(dialogo().hidden).toBe(false), { timeout: 500 })
})

test('loja fictícia continua marcada como conceito dentro da visita', async () => {
  for (const [id, tem] of [['chapa', true], ['segenergy', false]] as const) {
    entrar(id).click(); await vi.waitFor(() => expect(dialogo().hidden).toBe(false))
    expect(dialogo().querySelector('.visita__nome')!.textContent!.includes('Projeto conceito')).toBe(tem)
    document.querySelector<HTMLButtonElement>('.visita__voltar')!.click(); await vi.waitFor(() => expect(dialogo().hidden).toBe(true))
  }
})

test('projeto sem site no ar promete prévia, não site', () => {
  expect(entrar('contabilidade').textContent).toContain('Ver prévia')
  expect(entrar('chapa').textContent).toContain('Entrar no site')
})
