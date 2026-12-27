/** parado = segundos sem a pessoa mexer em nada. raiva = 0 calma, 1 vermelha e espinhuda. */
export interface Humor { parado: number; raiva: number }

const ESPERA = 14, IRRITAR = 2.5, ACALMAR = 0.8

export const calma = (): Humor => ({ parado: 0, raiva: 0 })

export function viver(h: Humor, dt: number, mexeu: boolean, podeIrritar: boolean): Humor {
  const parado = mexeu ? 0 : h.parado + dt, brava = podeIrritar && parado > ESPERA
  return { parado, raiva: Math.min(1, Math.max(0, h.raiva + (brava ? dt / IRRITAR : -dt / ACALMAR))) }
}

interface Caixa { left: number; top: number; right: number; bottom: number }

/** Quanto a esfera deve ficar translúcida para não atrapalhar a leitura: 1 em cima de um texto, 0 longe de todos. */
export function veuDoTexto(x: number, y: number, raio: number, textos: Caixa[]): number {
  let v = 0
  for (const t of textos) {
    const d = Math.hypot(Math.max(t.left - x, 0, x - t.right), Math.max(t.top - y, 0, y - t.bottom))
    v = Math.max(v, 1 - d / (raio * 1.5))
  }
  return v
}
