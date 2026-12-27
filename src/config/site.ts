/* =====================================================================
   SEUS DADOS
   Nome, contato e textos gerais da página. Mude, salve, recarregue.
   ===================================================================== */
export interface Etapa { titulo: string; texto: string }

export const SITE = {
  nome: 'DEV PEREZ',

  // Só números: 55 + DDD + número
  whatsapp: '5567999560079',

  // Endereço da página depois de publicada, por exemplo 'https://seunome.github.io/portfolio/'.
  // Sem ele, o link enviado no WhatsApp aparece sem imagem.
  endereco: 'https://cainperezdev.github.io/Meus-Projetos/' as string | null,

  // Coloque a foto em public/ e escreva o caminho, por exemplo './foto.webp'. Sem foto, a seção mostra só o texto.
  foto: null as string | null,

  titulo: 'Sites que convertem visitas em clientes para você!',
  apresentacao: 'Crio cada página com estratégia de conversão, para sua empresa aproveitar todo o potencial das campanhas de anúncios. Do visual aos formulários, tudo é pensado para o seu negócio.',

  sobre: [
    'Sou o DEV PEREZ, desenvolvedor front-end. Crio o visual, o 3D e a parte que transforma visita em conversa no WhatsApp.',
    'Também cuido de anúncios, então penso na página inteira: de onde a pessoa vem, o que ela precisa entender e onde ela toca para falar com você.',
  ],

  // A ordem importa: é o caminho do cliente
  etapas: [
    { titulo: 'Conversa', texto: 'Você me conta o que vende, para quem, e o que mais perguntam antes de comprar.' },
    { titulo: 'Desenho', texto: 'Mostro como a página vai ficar e o que o visitante vai poder fazer nela. Você aprova antes de eu construir.' },
    { titulo: 'Construção', texto: 'Monto a página e o 3D. Você acompanha pelo celular e pede ajustes no caminho.' },
    { titulo: 'No ar', texto: 'Publico, testo os botões com você e entrego o link pronto para divulgar.' },
  ] as Etapa[],

  ramos: ['Restaurante ou delivery', 'Loja', 'Beleza e estética', 'Serviços', 'Energia solar', 'Outro'],
  necessidades: ['Site novo', 'Refazer meu site', 'Página para anúncio', 'Ajuda para decidir'],
}
