import * as THREE from 'three'
import { FIM } from '../domain/filme'

/** Lugar de cada parada: sempre mais fundo. 0 = abertura, 1 a 6 = telas, 7 = descanso da esfera. */
export const lugar = (i: number) => new THREE.Vector3(Math.sin(i * 1.7) * 2.6, -5.5 * i, -20 * i)

/** Caminho da câmera. Em cada parada ela fica a "dist" da tela; depois atravessa o lugar onde a tela estava. */
export class Caminho {
  private curva: THREE.CatmullRomCurve3
  private frente = new THREE.Vector3(0, 0, -1)
  private tg = new THREE.Vector3()
  constructor(readonly dist: number) {
    const pts: THREE.Vector3[] = []
    for (let i = 0; i <= FIM; i++) { const c = lugar(i); pts.push(c.clone().add(new THREE.Vector3(0, 0, dist)), c.clone().add(new THREE.Vector3(0, i ? -0.2 : -1.5, -3.5))) }
    this.curva = new THREE.CatmullRomCurve3(pts, false, 'centripetal')
  }
  private u(s: number) { return Math.min(1, Math.max(0, (s * 2) / (FIM * 2 + 1))) }
  ponto(s: number, alvo: THREE.Vector3) { return this.curva.getPoint(this.u(s), alvo) }
  /** Direção do olhar: de frente nas paradas, pelo caminho no meio da viagem. */
  olhar(s: number, alvo: THREE.Vector3) {
    this.curva.getTangent(this.u(s + 0.06), this.tg)
    return alvo.copy(this.frente).lerp(this.tg, Math.sin(Math.PI * (s % 1)) ** 2 * 0.85).normalize()
  }
}
