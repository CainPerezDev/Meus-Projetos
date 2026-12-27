import { expect, test } from 'vitest'
import { quadroDoFilme } from '../src/domain/filme'
import { area, fraturar } from '../src/domain/fratura'

test('parado num projeto, só a tela dele está inteira', () => {
  for (let i = 1; i <= 6; i++) {
    const q = quadroDoFilme(i)
    expect(q.s).toBeCloseTo(i)
    expect(q.montagem).toEqual([1, 2, 3, 4, 5, 6].map((n) => (n <= i ? 1 : 0)))
    expect(q.quebra).toEqual([1, 2, 3, 4, 5, 6].map((n) => (n < i ? 1 : 0)))
  }
})

test('na abertura e no fim nenhuma tela está inteira', () => {
  expect(quadroDoFilme(0).montagem.every((m) => m === 0)).toBe(true)
  expect(quadroDoFilme(7).quebra.every((q) => q === 1)).toBe(true)
})

test('uma tela ainda se quebra quando a próxima começa a se montar', () => {
  const q = quadroDoFilme(1.55)
  expect(q.quebra[0]).toBeGreaterThan(0); expect(q.quebra[0]).toBeLessThan(1)
  expect(q.montagem[1]).toBeGreaterThan(0); expect(q.montagem[1]).toBeLessThan(1)
})

test('a câmera nunca volta e não sai do filme', () => {
  let antes = -1
  for (let p = -1; p <= 9; p += 0.01) {
    const { s } = quadroDoFilme(p)
    expect(s).toBeGreaterThanOrEqual(antes); expect(s).toBeGreaterThanOrEqual(0); expect(s).toBeLessThanOrEqual(7)
    antes = s
  }
})

test('os estilhaços cobrem a tela inteira, sem buraco nem sobra', () => {
  const pecas = fraturar(3.2, 2, 60, 7)
  expect(pecas.length).toBeGreaterThan(50)
  expect(pecas.reduce((t, p) => t + Math.abs(area(p)), 0)).toBeCloseTo(6.4, 4)
  for (const p of pecas) for (const [x, y] of p) { expect(Math.abs(x)).toBeLessThanOrEqual(1.6001); expect(Math.abs(y)).toBeLessThanOrEqual(1.0001) }
})

test('o objeto só salta com a tela inteira, e recolhe antes de ela quebrar', () => {
  for (let i = 1; i <= 6; i++) expect(quadroDoFilme(i).salto).toBe(i)
  for (let p = 0; p <= 7; p += 0.01) {
    const q = quadroDoFilme(p)
    if (q.salto) { expect(q.montagem[q.salto - 1]).toBe(1); expect(q.quebra[q.salto - 1]).toBe(0) }
  }
  expect(quadroDoFilme(1.5).salto).toBe(0)
})

test('no card a esfera vira contorno, e volta a ser esfera antes do próximo', () => {
  for (let i = 1; i <= 6; i++) {
    expect(quadroDoFilme(i).contorno).toBe(1); expect(quadroDoFilme(i).racha[i - 1]).toBe(0)
    expect(quadroDoFilme(i + 0.45).contorno).toBe(0)
  }
  expect(quadroDoFilme(0).contorno).toBe(0); expect(quadroDoFilme(7).contorno).toBe(0)
  for (let p = 0; p <= 7; p += 0.01) { const q = quadroDoFilme(p), n = Math.round(p); if (q.contorno && p < n) expect(q.montagem[n - 1]).toBe(1) }
})

test('o card racha antes de quebrar', () => {
  for (let i = 1; i <= 6; i++) {
    const q = quadroDoFilme(i + 0.2); expect(q.racha[i - 1]).toBeGreaterThan(0.4); expect(q.quebra[i - 1]).toBe(0)
    expect(quadroDoFilme(i + 0.27).racha[i - 1]).toBe(1)
  }
})
