import * as THREE from 'three'

export interface Objeto {
  /** Centrado na origem, com cerca de 1 unidade de largura ou altura. */
  grupo: THREE.Group
  /** abre: 0 = montado, 1 = aberto. t em segundos. */
  atualizar(t: number, abre: number): void
}

export const malha = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o }
export const fisico = (o: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial({ roughness: 0.4, ...o })
export const pontos = (l: [number, number][]) => l.map(([x, y]) => new THREE.Vector2(x, y))

export function desenho(l: number, a: number, f: (c: CanvasRenderingContext2D, l: number, a: number) => void) {
  const c = document.createElement('canvas'); c.width = l; c.height = a; f(c.getContext('2d')!, l, a)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return t
}

/** Encaixa um modelo de qualquer tamanho em volta da origem. */
export function encaixar(conteudo: THREE.Object3D, escala: number, centro: [number, number, number]) {
  const g = new THREE.Group(), miolo = new THREE.Group()
  conteudo.position.set(-centro[0], -centro[1], -centro[2]); miolo.add(conteudo); miolo.scale.setScalar(escala); g.add(miolo)
  return g
}

/** Entrada escalonada: a peça de ordem o (0 a 1) termina depois das anteriores. */
export const passo = (k: number, o: number) => { const x = Math.min(1, Math.max(0, k * 1.6 - o * 0.6)); return x * x * (3 - 2 * x) }
