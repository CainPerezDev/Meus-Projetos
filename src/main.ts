import '@fontsource-variable/archivo/wdth.css'
import '@fontsource-variable/archivo/wdth-italic.css'
import './ui/estilos.css'
import type { ProjetoId } from './config/projetos'
import { escolherQualidade } from './domain/qualidade'
import { ligarFechamento } from './ui/fechamento'
import { montarPagina } from './ui/pagina'
import { criarVisita, projetoDoEndereco } from './ui/visita'

montarPagina(document.querySelector<HTMLElement>('#app')!)
ligarFechamento(document.querySelector('form')!)
history.scrollRestoration = 'manual'

const simples = () => document.documentElement.classList.add('simples')
const temWebgl = () => { try { const g = document.createElement('canvas').getContext('webgl2'); g?.getExtension('WEBGL_lose_context')?.loseContext(); return !!g } catch { return false } }
const qualidade = escolherQualidade({
  webgl: temWebgl(), reduzirMovimento: matchMedia('(prefers-reduced-motion: reduce)').matches,
  memoriaGb: (navigator as { deviceMemory?: number }).deviceMemory, nucleos: navigator.hardwareConcurrency, largura: innerWidth,
})

// O filme carrega em paralelo: os botões e o link direto funcionam desde o começo
let cena: { aoAbrir(id: ProjetoId): Promise<void>; aoFechar(id: ProjetoId): Promise<void> } | null = null
const carregar = async () => {
  if (qualidade === 'sem3d') return simples()
  try { const { iniciarSessao } = await import('./ui/sessao'); cena = await iniciarSessao(qualidade === 'completa', simples) } catch (e) { console.warn('Filme indisponível, mostrando a página simples.', e); document.documentElement.classList.remove('com-filme', 'apagado'); simples() }
}
const pronto = carregar()
criarVisita({
  aoAbrir: async (id) => { await pronto; if (projetoDoEndereco()?.id === id) await cena?.aoAbrir(id) },
  aoFechar: async (id) => cena?.aoFechar(id),
})
