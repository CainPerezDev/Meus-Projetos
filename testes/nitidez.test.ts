import { expect, test } from 'vitest'
import { ajustarNitidez, type Nitidez } from '../src/domain/nitidez'

const rodar = (px: number, tempo: (px: number) => number) => {
  let n: Nitidez = { px }; const vistos = [px]
  for (let i = 0; i < 30; i++) { n = ajustarNitidez(n, tempo(n.px)); vistos.push(n.px) }
  return { px: n.px, vistos }
}

test('aparelho rápido mantém a nitidez', () => { expect(rodar(1.25, () => 16.7).vistos.every((p) => p === 1.25)).toBe(true) })

test('placa fraca baixa a nitidez e fica no ponto em que melhora', () => {
  const r = rodar(1.25, (px) => 30 * px)
  expect(r.px).toBeLessThan(0.8); expect(r.px).toBeGreaterThanOrEqual(0.65)
})

test('celular travado em 30 quadros pela economia de bateria recupera a nitidez', () => { expect(rodar(1.25, () => 33.3).px).toBe(1.25) })
