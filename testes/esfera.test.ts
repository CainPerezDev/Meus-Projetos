import { expect, test } from 'vitest'
import { corDominante } from '../src/domain/cor'
import { abertura } from '../src/domain/filme'
import { calma, veuDoTexto, viver } from '../src/domain/humor'

const passar = (s: number, mexe = false, pode = true, h = calma()) => { for (let i = 0; i < s * 60; i++) h = viver(h, 1 / 60, mexe, pode); return h }

test('a esfera só se irrita depois de um bom tempo parada, e acalma rápido quando a pessoa volta', () => {
  expect(passar(12).raiva).toBe(0)
  const brava = passar(20); expect(brava.raiva).toBe(1)
  expect(passar(1.5, true, true, brava).raiva).toBe(0)
  expect(passar(60, true).raiva).toBe(0)
})
test('não se irrita com quem está lendo o final ou preenchendo o formulário', () => { expect(passar(60, false, false).raiva).toBe(0) })

test('em cima de texto a esfera fica translúcida; longe dele, cheia', () => {
  const textos = [{ left: 60, top: 200, right: 500, bottom: 600 }, { left: 60, top: 640, right: 300, bottom: 700 }]
  expect(veuDoTexto(280, 400, 50, textos)).toBe(1)
  expect(veuDoTexto(200, 670, 50, textos)).toBe(1)
  expect(veuDoTexto(900, 400, 50, textos)).toBe(0)
  const beira = veuDoTexto(530, 400, 50, textos); expect(beira).toBeGreaterThan(0); expect(beira).toBeLessThan(1)
  expect(veuDoTexto(280, 400, 50, [])).toBe(0)
})

const pintar = (partes: [number, number, number, number][]) => new Uint8ClampedArray(partes.flatMap(([r, g, b, n]) => Array.from({ length: n }, () => [r, g, b, 255]).flat()))
test('absorve a cor que mais aparece no card, ignorando cinza, preto e branco', () => {
  expect(corDominante(pintar([[5, 60, 45, 70], [245, 180, 40, 15], [255, 255, 255, 15]]))!).toBeCloseTo(0.455, 1)
  expect(corDominante(pintar([[10, 27, 60, 80], [220, 190, 130, 20]]))!).toBeCloseTo(0.61, 1)
  expect(corDominante(pintar([[200, 10, 20, 30], [8, 8, 8, 70]]))! % 1).toSatisfy((h: number) => h > 0.95 || h < 0.04)
  expect(corDominante(pintar([[128, 128, 128, 50], [0, 0, 0, 50]]))).toBeNull()
})

test('na abertura o nome se forma, espera uns 2 segundos inteiro e se junta na esfera', () => {
  expect(abertura(0.5, 0).nome).toBe(0)
  for (const g of [3.7, 4.5, 5.5]) expect(abertura(g, 0)).toEqual({ nome: 1, junta: 0, esfera: 0 })
  expect(abertura(7.5, 0)).toEqual({ nome: 0, junta: 1, esfera: 1 })
})
test('quem rola antes da hora já encontra a esfera pronta para descer', () => { expect(abertura(4.5, 0.25)).toEqual({ nome: 0, junta: 1, esfera: 1 }) })
