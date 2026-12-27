interface Dados { titulo: string; descricao: string; endereco: string | null }

const texto = (t: string) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const meta = (nome: string, valor: string) => `<meta property="${nome}" content="${texto(valor)}" />`

/** O que o WhatsApp e as redes mostram quando alguém envia o link. A imagem só funciona com endereço completo. */
export function metasDeCompartilhar({ titulo, descricao, endereco }: Dados) {
  const l = [meta('og:type', 'website'), meta('og:locale', 'pt_BR'), meta('og:title', titulo), meta('og:description', descricao)]
  if (endereco) {
    const base = endereco.replace(/\/*$/, '/')
    l.push(meta('og:url', base), meta('og:image', base + 'compartilhar.jpg'), meta('og:image:width', '1200'), meta('og:image:height', '630'),
      meta('og:image:alt', 'Lanche em 3D saindo de dentro da tela de um site'), '<meta name="twitter:card" content="summary_large_image" />', `<link rel="canonical" href="${texto(base)}" />`)
  }
  return l.join('\n  ')
}
