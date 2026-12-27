/** px = resolução do filme. base = como estava antes de começar a baixar. */
export interface Nitidez { px: number; base?: Nitidez & { tempo: number }; parado?: boolean }

const MINIMO = 0.65, LENTO = 23

/** Baixa a resolução enquanto isso ajuda. Se nem no mínimo o filme acelera, o limite é do aparelho (economia de bateria): devolve a nitidez. */
export function ajustarNitidez(n: Nitidez, tempo: number): Nitidez {
  if (n.parado || tempo <= LENTO) return n
  const base = n.base ?? { px: n.px, tempo }
  if (n.px > MINIMO) return { px: Math.max(MINIMO, n.px * 0.85), base }
  return { px: tempo > base.tempo * 0.92 ? base.px : n.px, parado: true }
}
