export type Qualidade = 'sem3d' | 'leve' | 'completa'

export interface Aparelho { webgl: boolean; reduzirMovimento: boolean; memoriaGb?: number; nucleos?: number; largura: number }

export function escolherQualidade(a: Aparelho): Qualidade {
  if (!a.webgl || a.reduzirMovimento) return 'sem3d'
  // O navegador pode não informar memória e núcleos: nesse caso só a largura decide.
  const fraco = a.largura < 768 || (a.memoriaGb ?? 8) <= 4 || (a.nucleos ?? 8) <= 4
  return fraco ? 'leve' : 'completa'
}
