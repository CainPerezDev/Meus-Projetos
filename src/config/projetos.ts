/* =====================================================================
   PROJETOS
   A ordem da lista é a ordem da página.
   conceito: true  -> mostra "Projeto conceito" (loja fictícia)
   url: null       -> projeto fora do ar, aparece sem botão
   ===================================================================== */
export type ProjetoId = 'chapa' | 'segenergy' | 'carga' | 'cellexpress' | 'carina' | 'contabilidade'

export interface Projeto {
  id: ProjetoId
  nome: string
  ramo: string
  problema: string
  solucao: string
  url: string | null
  conceito: boolean
  captura: string
  /** O que a esfera diz quando a pessoa para neste projeto. */
  cores: { fundo: string; destaque: string; texto: string }
}

export const PROJETOS: Projeto[] = [
  {
    id: 'chapa', nome: 'Chapa Dourada', ramo: 'Lanchonete com delivery', conceito: true,
    problema: 'Foto no cardápio não mostra o lanche sem cebola e com bacon em dobro.',
    solucao: 'O cliente monta o lanche em 3D, camada por camada, e o preço acompanha. O frete sai pelo CEP e o pedido chega pronto no WhatsApp.',
    url: 'https://cainperezdev.github.io/LP-Lanchonete/', captura: './capturas/chapa.webp',
    cores: { fundo: '#12402f', destaque: '#f5b82e', texto: '#fbfdf4' },
  },
  {
    id: 'segenergy', nome: 'SegEnergy', ramo: 'Energia solar', conceito: false,
    problema: 'Antes de falar com um vendedor, a pessoa quer saber quanto vai economizar.',
    solucao: 'Ela informa o valor da conta de luz e vê quantas placas precisa e em quanto tempo o sistema se paga. Enquanto rola, a casa em 3D atravessa um dia inteiro.',
    url: 'https://cainperezdev.github.io/LP-SegEnergy/', captura: './capturas/segenergy.webp',
    cores: { fundo: '#0b1626', destaque: '#ffc24b', texto: '#eaf1f1' },
  },
  {
    id: 'carga', nome: 'CARGA', ramo: 'Loja de suplementos', conceito: true,
    problema: 'Numa lista de produtos, todo pote de whey parece igual.',
    solucao: 'O pote vira o palco: a pessoa troca o sabor, os ingredientes voam, e o pedido sai da sacola direto para o WhatsApp.',
    url: 'https://cainperezdev.github.io/LP-Academia/', captura: './capturas/carga.webp',
    cores: { fundo: '#5c0710', destaque: '#ffd27a', texto: '#fff5f2' },
  },
  {
    id: 'cellexpress', nome: 'CellExpress', ramo: 'Celulares e assistência técnica', conceito: false,
    problema: 'Quem quer comprar no boleto ou consertar a tela prefere perguntar antes de ir até a loja.',
    solucao: 'O celular se desmonta na tela, peça por peça. O cliente escolhe as parcelas ou conta o defeito, e a mensagem já sai escrita.',
    url: 'https://cainperezdev.github.io/LP-CellExpress/', captura: './capturas/cellexpress.webp',
    cores: { fundo: '#0a1f48', destaque: '#1be1ff', texto: '#f1fbff' },
  },
  {
    id: 'carina', nome: 'Espaço Carina', ramo: 'Depilação com cera marroquina', conceito: false,
    problema: 'Quem nunca fez quer conhecer o lugar e entender o cuidado antes de marcar.',
    solucao: 'A página apresenta o espaço e a cera marroquina. Em três passos, a pessoa escolhe o cuidado, o melhor dia e envia tudo pelo WhatsApp.',
    url: 'https://cainperezdev.github.io/LP-EspacoCarina/', captura: './capturas/carina.webp',
    cores: { fundo: '#f3dccf', destaque: '#43523c', texto: '#2f3b2a' },
  },
  {
    id: 'contabilidade', nome: 'LP Contabilidade', ramo: 'Contabilidade digital', conceito: false,
    problema: 'Imposto e regime tributário assustam quem só quer tocar o próprio negócio.',
    solucao: 'Os serviços aparecem em linguagem simples, separados por tipo de cliente, com as dúvidas respondidas e o contador a um toque.',
    url: null, captura: './capturas/contabilidade.webp',
    cores: { fundo: '#0a1b30', destaque: '#dec484', texto: '#f8fafc' },
  },
]
