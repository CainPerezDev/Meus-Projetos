import { PROJETOS } from '../config/projetos'

export interface QuadroDoFilme {
  /** Posição da câmera no caminho: inteiro = parada num projeto. */
  s: number
  /** Por projeto: 0 = estilhaços soltos, 1 = tela inteira. */
  montagem: number[]
  /** Por projeto: 0 = inteira, 1 = explodida. */
  quebra: number[]
  /** Por projeto: 0 = sem marcas, 1 = rachaduras até o centro. */
  racha: number[]
  /** 0 = esfera, 1 = esticada em volta da tela mais próxima. */
  contorno: number
  /** Projeto cujo objeto 3D está para fora da tela; 0 = nenhum. */
  salto: number
}

export const PARADAS = PROJETOS.length
export const FIM = PARADAS + 1

export const limitar = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const faixa = (a: number, b: number, x: number) => limitar((x - a) / (b - a))
export const suave = (a: number, b: number, x: number) => { const t = faixa(a, b, x); return t * t * (3 - 2 * t) }

export function quadroDoFilme(progresso: number): QuadroDoFilme {
  const p = limitar(progresso, 0, FIM)
  // A câmera quase para em volta de cada projeto e acelera no caminho
  const base = Math.floor(p), f = p - base
  const s = base + suave(0.2, 0.92, f)
  const perto = Math.round(p)
  const ids = Array.from({ length: PARADAS }, (_, i) => i + 1)
  return {
    s,
    montagem: ids.map((i) => faixa(i - 0.62, i - 0.12, p)),
    quebra: ids.map((i) => faixa(i + 0.24, i + 0.78, p)),
    racha: ids.map((i) => faixa(i + 0.08, i + 0.26, p)),
    contorno: perto >= 1 && perto <= PARADAS ? suave(perto - 0.12, perto - 0.02, p) * (1 - suave(perto + 0.24, perto + 0.42, p)) : 0,
    salto: perto >= 1 && perto <= PARADAS && p > perto - 0.11 && p < perto + 0.17 ? perto : 0,
  }
}

/** Abertura: a luz se abre em letras, o nome fica 2 segundos inteiro e escorre para dentro da esfera. g = segundos desde o toque. */
export function abertura(g: number, p: number) {
  const pressa = suave(0.02, 0.2, p) // quem rola não espera
  const junta = Math.max(g < 4.5 ? 1 - suave(1.9, 3.5, g) : suave(5.6, 7.2, g), pressa)
  const esfera = Math.max(g < 4.5 ? 1 - suave(1.9, 3.1, g) : suave(5.9, 7.3, g), pressa)
  return { nome: suave(1.9, 3.4, g) * (junta < 1 ? 1 : 0), junta, esfera }
}
