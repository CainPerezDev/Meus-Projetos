import { expect, test } from 'vitest'
import { PROJETOS } from '../src/config/projetos'
import { linkWhatsapp, montarMensagem } from '../src/domain/mensagem'
import { escolherQualidade } from '../src/domain/qualidade'
import { progressoDaRolagem } from '../src/domain/roteiro'

test('a mensagem leva nome, ramo e necessidade', () => {
  expect(montarMensagem({ nome: 'Ana', ramo: 'Restaurante', necessidade: 'Site novo' }))
    .toBe('Olá! Meu nome é Ana. Tenho um negócio no ramo: Restaurante. Preciso de: Site novo.')
})

test('a mensagem fica natural com o que a pessoa preencheu', () => {
  expect(montarMensagem({ nome: 'Ana', ramo: '', necessidade: '' })).toBe('Olá! Meu nome é Ana. Quero conversar sobre um site.')
  expect(montarMensagem({ nome: '', ramo: 'Loja', necessidade: 'Site novo' })).toBe('Olá! Tenho um negócio no ramo: Loja. Preciso de: Site novo.')
})

test('acento, & e quebra de linha chegam inteiros ao WhatsApp', () => {
  const url = new URL(linkWhatsapp('5567999560079', 'Zé & Cia\nação'))
  expect(url.origin + url.pathname).toBe('https://wa.me/5567999560079')
  expect(url.searchParams.get('text')).toBe('Zé & Cia\nação')
})

test('a rolagem vira progresso entre paradas, sem passar das pontas', () => {
  expect(progressoDaRolagem(-50, [0, 100, 300])).toBe(0)
  expect(progressoDaRolagem(100, [0, 100, 300])).toBe(1)
  expect(progressoDaRolagem(200, [0, 100, 300])).toBe(1.5)
  expect(progressoDaRolagem(9999, [0, 100, 300])).toBe(2)
})

test('a qualidade respeita o aparelho e a preferência da pessoa', () => {
  expect(escolherQualidade({ webgl: false, reduzirMovimento: false, largura: 1440 })).toBe('sem3d')
  expect(escolherQualidade({ webgl: true, reduzirMovimento: true, largura: 1440 })).toBe('sem3d')
  expect(escolherQualidade({ webgl: true, reduzirMovimento: false, memoriaGb: 4, largura: 390 })).toBe('leve')
  expect(escolherQualidade({ webgl: true, reduzirMovimento: false, nucleos: 4, largura: 1440 })).toBe('leve')
  expect(escolherQualidade({ webgl: true, reduzirMovimento: false, memoriaGb: 16, nucleos: 8, largura: 1440 })).toBe('completa')
})

test('os seis projetos seguem a ordem do desenho', () => {
  expect(PROJETOS.map((p) => p.id)).toEqual(['chapa', 'segenergy', 'carga', 'cellexpress', 'carina', 'contabilidade'])
  expect(PROJETOS.filter((p) => p.conceito).map((p) => p.id)).toEqual(expect.arrayContaining(['chapa', 'carga']))
})
