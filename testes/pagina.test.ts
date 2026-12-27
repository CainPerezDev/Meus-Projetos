// @vitest-environment jsdom
import { beforeEach, expect, test, vi } from 'vitest'
import { PROJETOS } from '../src/config/projetos'
import { ligarFechamento } from '../src/ui/fechamento'
import { montarPagina } from '../src/ui/pagina'

const projeto = (id: string) => document.querySelector<HTMLElement>(`#projeto-${id}`)!

beforeEach(() => {
  document.body.innerHTML = '<div id="app"></div>'
  montarPagina(document.querySelector<HTMLElement>('#app')!)
})

test('mostra os seis projetos e oito paradas em ordem', () => {
  expect(document.querySelectorAll('article')).toHaveLength(6)
  expect([...document.querySelectorAll<HTMLElement>('[data-parada]')].map((e) => e.dataset.parada)).toEqual(['0', '1', '2', '3', '4', '5', '6', '7'])
  expect(document.querySelectorAll('h1')).toHaveLength(1)
})

test('só projeto fictício leva a etiqueta de conceito', () => {
  for (const p of PROJETOS) expect(projeto(p.id).textContent!.includes('Projeto conceito')).toBe(p.conceito)
})

test('projeto sem endereço não tem botão', () => {
  for (const p of PROJETOS) expect(projeto(p.id).querySelector('a')?.getAttribute('href') ?? null).toBe(p.url)
})

test('links externos abrem em outra aba com segurança', () => {
  const externos = [...document.querySelectorAll<HTMLAnchorElement>('a[href^="https:"]')]
  expect(externos.length).toBeGreaterThan(5)
  for (const a of externos) { expect(a.target).toBe('_blank'); expect(a.rel).toContain('noopener') }
})

test('o botão leva ao WhatsApp mesmo com o formulário vazio', () => {
  const abrir = vi.spyOn(window, 'open').mockReturnValue(null)
  const form = document.querySelector('form')!
  ligarFechamento(form)
  form.dispatchEvent(new Event('submit', { cancelable: true }))
  expect(new URL(String(abrir.mock.calls[0][0])).searchParams.get('text')).toBe('Olá! Quero conversar sobre um site.')
  abrir.mockRestore()
})

test('formulário completo abre o WhatsApp com a mensagem mostrada na tela', () => {
  const abrir = vi.spyOn(window, 'open').mockReturnValue(null)
  const form = document.querySelector('form')!
  ligarFechamento(form)
  form.querySelector<HTMLInputElement>('[name=nome]')!.value = ' Zé & Cia '
  form.querySelector<HTMLInputElement>('[name=ramo][value="Loja"]')!.checked = true
  form.querySelector<HTMLInputElement>('[name=necessidade][value="Site novo"]')!.checked = true
  form.dispatchEvent(new Event('input', { bubbles: true }))
  form.dispatchEvent(new Event('submit', { cancelable: true }))
  const texto = new URL(String(abrir.mock.calls[0][0])).searchParams.get('text')
  expect(texto).toBe('Olá! Meu nome é Zé & Cia. Tenho um negócio no ramo: Loja. Preciso de: Site novo.')
  expect(form.querySelector('[data-previa]')!.textContent).toBe(texto)
  abrir.mockRestore()
})
