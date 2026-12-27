import * as THREE from 'three'
import { paraDentro, separacao } from './lanche/acabamento'
import { criarPeca, definirDetalhe, type CamadaTipo } from './lanche/ingredientes'
import { encaixar, type Objeto } from './tipos'

const PILHA: CamadaTipo[] = ['paoBase', 'molho', 'alface', 'tomate', 'carne', 'queijo', 'bacon', 'cebola', 'paoTopo']

/** O lanche do site da Chapa Dourada, camada por camada. */
export function criarChapa(completa: boolean): Objeto {
  definirDetalhe(completa ? 0.8 : 0.5)
  const pilha = new THREE.Group(), pecas = PILHA.map((t) => criarPeca(t))
  let y = 0; const casas = pecas.map((p) => { const c = y; y += p.altura; pilha.add(p.grupo); return c })
  const grupo = encaixar(pilha, 0.5, [0, y / 2, 0]), meio = (pecas.length - 1) / 2
  return {
    grupo,
    atualizar(t, abre) {
      pecas.forEach((p, i) => { p.grupo.position.y = casas[i] + (i - meio) * 0.3 * abre; p.grupo.rotation.y = i * 1.1 * (i > 0 && i < 8 ? 1 : 0) + abre * (i % 2 ? 0.7 : -0.5) + Math.sin(t * 0.8 + i) * 0.05 * abre })
      separacao.value = Math.min(1, abre * 1.4); pilha.updateWorldMatrix(true, false); paraDentro.value.copy(pilha.matrixWorld).invert()
    },
  }
}
