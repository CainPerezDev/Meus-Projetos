import { expect, test } from 'vitest'
import { metasDeCompartilhar } from '../src/domain/compartilhar'

const dados = { titulo: 'Cain "Perez" & Cia', descricao: 'Sites', endereco: null as string | null }

test('sem endereço publicado, a página leva título e descrição, mas não promete imagem', () => {
  const h = metasDeCompartilhar(dados)
  expect(h).toContain('property="og:title" content="Cain &quot;Perez&quot; &amp; Cia"')
  expect(h).not.toContain('og:image')
})

test('com endereço, a imagem vai com o caminho completo que o WhatsApp exige', () => {
  for (const endereco of ['https://site.com/perez', 'https://site.com/perez/'])
    expect(metasDeCompartilhar({ ...dados, endereco })).toContain('property="og:image" content="https://site.com/perez/compartilhar.jpg"')
})
