import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { desenho, encaixar, fisico, malha, type Objeto } from './tipos'

const TECLAS = ['C', '÷', '×', '%', '7', '8', '9', '-', '4', '5', '6', '+', '1', '2', '3', '=']

/** Calculadora nas cores da LP Contabilidade: as teclas afundam em onda e as moedas orbitam. */
export function criarContabilidade(completa: boolean): Objeto {
  const tudo = new THREE.Group(), ouro = fisico({ color: '#c9a44c', metalness: 1, roughness: 0.26 }), azul = fisico({ color: '#1b4370', roughness: 0.3, metalness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.15 })
  tudo.add(malha(new RoundedBoxGeometry(1.7, 2.4, 0.24, 6, 0.1), azul), malha(new RoundedBoxGeometry(1.76, 2.46, 0.1, 6, 0.05), ouro, 0, 0, -0.02))
  const visor = desenho(512, 160, (x, l, a) => { x.fillStyle = '#071425'; x.fillRect(0, 0, l, a); x.fillStyle = '#dec484'; x.textAlign = 'right'; x.font = '700 78px "Archivo Variable"'; x.fillText('EM DIA', l - 34, 108) })
  tudo.add(malha(new RoundedBoxGeometry(1.44, 0.5, 0.05, 4, 0.02), fisico({ color: '#050d18', roughness: 0.1, clearcoat: 1 }), 0, 0.82, 0.115), malha(new THREE.PlaneGeometry(1.36, 0.425), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#fff', emissiveMap: visor, emissiveIntensity: 1.1, roughness: 0.2 }), 0, 0.82, 0.1425))
  const teclas = TECLAS.map((s, i) => {
    const dourada = i % 4 === 3 || i < 1, g = new THREE.Group(); g.position.set(-0.54 + (i % 4) * 0.36, 0.3 - Math.floor(i / 4) * 0.37, 0.15)
    g.add(malha(new RoundedBoxGeometry(0.3, 0.3, 0.12, 4, 0.04), dourada ? ouro : fisico({ color: '#f8fafc', roughness: 0.35, clearcoat: 0.5 })))
    const t = desenho(96, 96, (x) => { x.fillStyle = '#0a1b30'; x.font = '700 62px "Archivo Variable"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 48, 52) })
    g.add(malha(new THREE.PlaneGeometry(0.24, 0.24), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.6 }), 0, 0, 0.0615)); tudo.add(g); return g
  })
  const n = completa ? 9 : 6, gm = new THREE.CylinderGeometry(0.2, 0.2, 0.045, 40), moedas = Array.from({ length: n }, () => { const g = new THREE.Group(); g.add(malha(gm, ouro), malha(new THREE.TorusGeometry(0.17, 0.014, 8, 40).rotateX(Math.PI / 2), ouro, 0, 0.024, 0), malha(new THREE.TorusGeometry(0.17, 0.014, 8, 40).rotateX(Math.PI / 2), ouro, 0, -0.024, 0)); tudo.add(g); return g })
  return {
    grupo: encaixar(tudo, 0.42, [0, 0, 0]),
    atualizar(t, abre) {
      teclas.forEach((k, i) => { const onda = Math.max(0, Math.sin(t * 2.2 - (i % 4) * 0.5 - Math.floor(i / 4) * 0.8)) ** 8; k.position.z = 0.15 + abre * (0.55 + 0.12 * Math.sin(t * 1.3 + i)) - onda * 0.06 * (1 - abre) })
      moedas.forEach((m, i) => { const a = (i / n) * 6.28 + t * 0.45, d = 1.25 + abre * 0.45; m.position.set(Math.cos(a) * d, Math.sin(a * 2 + i) * 0.55, Math.sin(a) * d * 0.7); m.rotation.set(t * 1.1 + i, i, t * 0.8) })
    },
  }
}
