import type * as THREE from 'three'
export interface PecaCelular { id: string; no: THREE.Group; casa: THREE.Vector3; abre: number; ordem: number }
export interface ModeloCelular { camera: 'vertical' | 'quadrada' | 'redonda'; cor: string; aro: string; raio: number; brilho: number; mah: string; semente: number; papel: string[] }
export function criarCelular(modelo: ModeloCelular): { grupo: THREE.Group; pecas: PecaCelular[] }
