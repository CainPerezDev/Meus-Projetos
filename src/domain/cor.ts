const FATIAS = 24

/** Matiz (0 a 1) que mais aparece na imagem, ou null se ela não tem cor. Recebe os pixels em RGBA. */
export function corDominante(px: ArrayLike<number>): number | null {
  const peso = new Float64Array(FATIAS), sen = new Float64Array(FATIAS), cos = new Float64Array(FATIAS); let total = 0
  for (let i = 0; i < px.length; i += 4) {
    const r = px[i] / 255, g = px[i + 1] / 255, b = px[i + 2] / 255, max = Math.max(r, g, b), d = max - Math.min(r, g, b)
    if (max < 0.08 || d / max < 0.12) continue
    const h = ((max === r ? (g - b) / d : max === g ? 2 + (b - r) / d : 4 + (r - g) / d) / 6 + 1) % 1
    const f = Math.floor(h * FATIAS) % FATIAS, p = (d / max) * (0.35 + max), a = h * Math.PI * 2
    peso[f] += p; sen[f] += Math.sin(a) * p; cos[f] += Math.cos(a) * p; total += p
  }
  if (total < (px.length / 4) * 0.02) return null
  // Soma as fatias vizinhas: um verde que cai em duas não perde para um amarelo concentrado
  const v = (l: Float64Array, i: number) => l[(i + FATIAS - 1) % FATIAS] + l[i] + l[(i + 1) % FATIAS]
  let m = 0; for (let i = 1; i < FATIAS; i++) if (v(peso, i) > v(peso, m)) m = i
  return (Math.atan2(v(sen, m), v(cos, m)) / (Math.PI * 2) + 1) % 1
}
