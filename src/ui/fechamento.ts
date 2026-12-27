import { SITE } from '../config/site'
import { linkWhatsapp, montarMensagem } from '../domain/mensagem'

/** Mostra a mensagem enquanto a pessoa preenche e abre o WhatsApp com o mesmo texto. Nenhum campo é obrigatório: ninguém perde a vontade de chamar por causa de um formulário. */
export function ligarFechamento(form: HTMLFormElement): void {
  const mensagem = () => {
    const d = new FormData(form), v = (c: string) => String(d.get(c) ?? '').trim()
    return montarMensagem({ nome: v('nome'), ramo: v('ramo'), necessidade: v('necessidade') })
  }
  const mostrar = () => { form.querySelector('[data-previa]')!.textContent = mensagem() }
  form.addEventListener('input', mostrar)
  form.addEventListener('submit', (e) => { e.preventDefault(); window.open(linkWhatsapp(SITE.whatsapp, mensagem()), '_blank', 'noopener') })
  mostrar()
}
