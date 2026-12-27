/** Converte a posição da rolagem em parada: 0 = abertura, 1 a 6 = projetos, 7 = fim. Meio do caminho vira fração. */
export function progressoDaRolagem(y: number, centros: number[]): number {
  if (y <= centros[0]) return 0
  for (let i = 1; i < centros.length; i++) {
    if (y < centros[i]) return i - 1 + (y - centros[i - 1]) / (centros[i] - centros[i - 1])
  }
  return centros.length - 1
}
