import type * as THREE from 'three'
import type { ProjetoId } from '../../config/projetos'
import { criarCarga } from './carga'
import { criarCarina } from './carina'
import { criarCellexpress } from './cellexpress'
import { criarChapa } from './chapa'
import { criarContabilidade } from './contabilidade'
import { criarSegenergy } from './segenergy'
import type { Objeto } from './tipos'

interface Salto {
  criar(completa: boolean, pedra: THREE.Texture): Objeto
  /** De onde sai na tela (a tela tem 3,2 x 2, com o zero no centro). */
  x: number; y: number
  escala: number
  /** Inclinação para a câmera, giro inicial e balanço (0 = gira sem parar). */
  inclina: number; giro: number; balanco: number
}

export const SALTOS: Record<ProjetoId, Salto> = {
  chapa: { criar: criarChapa, x: 0.83, y: -0.2, escala: 1.12, inclina: 0.2, giro: 0, balanco: 0 },
  segenergy: { criar: criarSegenergy, x: 0.66, y: -0.3, escala: 0.88, inclina: 0.24, giro: -0.45, balanco: 0.35 },
  carga: { criar: criarCarga, x: 0.02, y: 0.12, escala: 1.02, inclina: 0.12, giro: 0, balanco: 0.45 },
  cellexpress: { criar: criarCellexpress, x: 0.86, y: 0.02, escala: 1, inclina: 0.05, giro: -0.55, balanco: 0.4 },
  carina: { criar: criarCarina, x: 0.12, y: -0.5, escala: 0.92, inclina: 0.25, giro: 0.35, balanco: 0.35 },
  contabilidade: { criar: criarContabilidade, x: 0.8, y: -0.15, escala: 1, inclina: 0.05, giro: -0.4, balanco: 0.35 },
}
