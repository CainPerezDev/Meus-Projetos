export type Ponto = [number, number]
export type Poligono = Ponto[]

/** Sorteio com semente: o filme sai igual em toda visita. */
export function sorteio(semente: number) {
  let s = semente % 2147483647 || 1
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}

export const area = (p: Poligono) => p.reduce((t, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return t + (x * b - a * y) / 2 }, 0)

/** Mantém o lado do polígono mais perto de a do que de b. */
function cortar(p: Poligono, a: Ponto, b: Ponto): Poligono {
  const nx = b[0] - a[0], ny = b[1] - a[1], c = (nx * (a[0] + b[0]) + ny * (a[1] + b[1])) / 2
  const lado = ([x, y]: Ponto) => x * nx + y * ny - c
  const saida: Poligono = []
  p.forEach((v, i) => {
    const w = p[(i + 1) % p.length], dv = lado(v), dw = lado(w)
    if (dv <= 0) saida.push(v)
    if (dv < 0 !== dw < 0 && dv !== dw) { const t = dv / (dv - dw); saida.push([v[0] + (w[0] - v[0]) * t, v[1] + (w[1] - v[1]) * t]) }
  })
  return saida
}

/** Quebra um retângulo em n estilhaços irregulares (células de Voronoi), menores perto do centro. */
export function fraturar(l: number, a: number, n: number, semente: number): Poligono[] {
  const r = sorteio(semente)
  const sementes: Ponto[] = Array.from({ length: n }, () => {
    const e = () => { const x = r() * 2 - 1; return Math.sign(x) * Math.abs(x) ** 1.25 }
    return [(e() * l) / 2, (e() * a) / 2]
  })
  const quadro: Poligono = [[-l / 2, -a / 2], [l / 2, -a / 2], [l / 2, a / 2], [-l / 2, a / 2]]
  return sementes
    .map((s, i) => sementes.reduce((p, o, j) => (i === j || !p.length ? p : cortar(p, s, o)), quadro))
    .filter((p) => p.length > 2)
}
