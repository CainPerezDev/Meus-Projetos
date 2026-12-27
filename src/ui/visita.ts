import { PROJETOS, type ProjetoId } from '../config/projetos'
import { SITE } from '../config/site'
import { linkWhatsapp } from '../domain/mensagem'

interface Cena { aoAbrir(id: ProjetoId): Promise<void>; aoFechar(id: ProjetoId): Promise<void> }

/** O projeto pedido no endereço (#projeto/chapa), se existir. */
export const projetoDoEndereco = () => PROJETOS.find((p) => `#projeto/${p.id}` === location.hash) ?? null

/** Abre cada projeto como uma página própria dentro do portfólio. O endereço manda: abrir, voltar e recarregar funcionam. */
export function criarVisita(cena: Cena): () => void {
  const caixa = document.querySelector<HTMLElement>('.visita')!, main = document.querySelector<HTMLElement>('main')!, fundo = [main, ...document.querySelectorAll<HTMLElement>('.topo, .pular')]
  const nome = caixa.querySelector<HTMLElement>('.visita__nome')!, palco = caixa.querySelector<HTMLElement>('.visita__palco')!
  const fora = caixa.querySelector<HTMLAnchorElement>('.visita__fora')!, quero = caixa.querySelector<HTMLAnchorElement>('.visita__quero')!, voltar = caixa.querySelector<HTMLButtonElement>('.visita__voltar')!
  let atual: ProjetoId | null = null, fila = Promise.resolve()

  // A página de trás não rola nem recebe foco enquanto o projeto está aberto
  const travar = (sim: boolean) => { document.documentElement.classList.toggle('travado', sim); for (const e of fundo) e.inert = sim }
  // O filme enfeita a troca, mas nunca a impede: se falhar ou demorar, ela acontece assim mesmo
  const esperar = (cena: Promise<void>, limite: number) => Promise.race([cena.catch((e) => console.warn('A transição falhou.', e)), new Promise((r) => setTimeout(r, limite))])

  const mudar = async (direto = false) => {
    const p = projetoDoEndereco()
    if ((p?.id ?? null) === atual) return
    if (atual) {
      const id = atual; atual = null
      caixa.classList.remove('visita--aberta')
      await esperar(cena.aoFechar(id), 1500)
      caixa.hidden = true; palco.replaceChildren(); travar(false)
      document.querySelector<HTMLElement>(`[data-entrar="${id}"]`)?.focus({ preventScroll: true })
    }
    if (!p) return
    atual = p.id
    travar(true)
    nome.textContent = p.nome
    if (p.conceito) { const e = document.createElement('span'); e.className = 'etiqueta'; e.textContent = 'Projeto conceito'; nome.append(' ', e) }
    caixa.setAttribute('aria-label', `Site ${p.nome}`)
    quero.href = linkWhatsapp(SITE.whatsapp, `Olá! Vi o projeto ${p.nome} e quero conversar sobre um site assim.`)
    fora.hidden = !p.url; if (p.url) fora.href = p.url
    const img = new Image(); img.src = p.captura; img.alt = p.url ? '' : `Tela inicial do site ${p.nome}`
    palco.replaceChildren(img)
    if (p.url) {
      const f = document.createElement('iframe')
      f.title = `Site ${p.nome}`; f.src = p.url
      f.addEventListener('load', () => setTimeout(() => f.classList.add('pronto'), 500))
      palco.append(f)
    } else {
      const aviso = document.createElement('p'); aviso.className = 'visita__aviso'; aviso.textContent = 'Prévia em imagem. Este site ainda não está no ar.'
      palco.append(aviso)
    }
    // Por link direto o site aparece já, e o filme se prepara atrás dele
    const mergulho = esperar(cena.aoAbrir(p.id), 3500)
    if (!direto) await mergulho
    caixa.hidden = false; void caixa.offsetWidth; caixa.classList.add('visita--aberta'); voltar.focus({ preventScroll: true })
  }
  // Uma troca de cada vez, mesmo com cliques rápidos
  const sincronizar = () => { fila = fila.then(() => mudar()) }

  const clique = (e: Event) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-entrar]')
    if (!b || atual) return
    history.pushState(null, '', `#projeto/${b.dataset.entrar}`); sincronizar()
  }
  // Não usa history.back(): os menus de dentro do site também entram no histórico, e o primeiro toque só desfaria um deles
  const sair = () => { history.replaceState(null, '', location.pathname + location.search); sincronizar() }
  const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape' && atual) sair() }
  document.addEventListener('click', clique); voltar.addEventListener('click', sair)
  addEventListener('keydown', tecla); addEventListener('popstate', sincronizar)
  if (projetoDoEndereco()) fila = mudar(true)
  return () => { document.removeEventListener('click', clique); voltar.removeEventListener('click', sair); travar(false); removeEventListener('keydown', tecla); removeEventListener('popstate', sincronizar) }
}
