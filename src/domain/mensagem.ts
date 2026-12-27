export interface Pedido { nome: string; ramo: string; necessidade: string }

/** Usa só o que a pessoa preencheu. */
export const montarMensagem = (p: Pedido) => ['Olá!', p.nome && `Meu nome é ${p.nome}.`, p.ramo && `Tenho um negócio no ramo: ${p.ramo}.`, p.necessidade ? `Preciso de: ${p.necessidade}.` : 'Quero conversar sobre um site.'].filter(Boolean).join(' ')

export const linkWhatsapp = (numero: string, mensagem: string) =>
  `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`
