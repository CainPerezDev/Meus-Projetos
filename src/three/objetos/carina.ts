import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { desenho, encaixar, fisico, malha, pontos, type Objeto } from './tipos'

/** Pote de cera marroquina: a espátula sobe e puxa um fio de cera. */
export function criarCarina(completa: boolean): Objeto {
  const tudo = new THREE.Group(), n = completa ? 72 : 40
  const cera = fisico({ color: '#7a3413', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04, emissive: '#5a1f06', emissiveIntensity: 0.35 })
  const rotulo = desenho(1024, 256, (x, l, a) => {
    x.fillStyle = '#faeee7'; x.fillRect(0, 0, l, a); x.fillStyle = '#5f7356'; x.fillRect(0, 10, l, 5); x.fillRect(0, a - 15, l, 5); x.textAlign = 'center'
    for (const c of [l * 0.25, l * 0.75]) { x.fillStyle = '#43523c'; x.font = 'italic 700 46px Georgia, serif'; x.fillText('Espaço Carina', c, 116); x.fillStyle = '#5f7356'; x.font = '600 28px "Archivo Variable"'; x.fillText('Cera marroquina', c, 166) }
  })
  tudo.add(
    malha(new THREE.LatheGeometry(pontos([[0, 0], [0.86, 0], [0.97, 0.05], [1, 0.16], [1, 1.12], [0.96, 1.2], [0.96, 1.27], [1, 1.29], [1, 1.35], [0.93, 1.36], [0.91, 1.3], [0.91, 0.16], [0, 0.1]]), n), fisico({ color: '#a85a2c', roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity: 0.72, side: THREE.DoubleSide })),
    malha(new THREE.CylinderGeometry(0.895, 0.88, 0.94, n), cera, 0, 0.62, 0),
    malha(new THREE.CylinderGeometry(1.008, 1.008, 0.52, n, 1, true), fisico({ map: rotulo, roughness: 0.6 }), 0, 0.62, 0),
  )
  tudo.children[2].rotation.y = -Math.PI / 2 - 0.3 // o nome fica de frente para a câmera
  // Superfície da cera, com ondas em volta do fio
  const gs = new THREE.CircleGeometry(0.905, n, 0, Math.PI * 2).rotateX(-Math.PI / 2); tudo.add(malha(gs, cera, 0, 1.095, 0))
  const poca = malha(new THREE.LatheGeometry(pontos([[0.5, 0], [0.34, 0.012], [0.2, 0.05], [0.1, 0.14], [0.05, 0.28]]), 36), cera, 0, 1.095, 0); (poca.material as THREE.Material).side = THREE.DoubleSide; tudo.add(poca)

  const espatula = new THREE.Group(), veio = desenho(128, 512, (x, l, a) => { x.fillStyle = '#d9b07a'; x.fillRect(0, 0, l, a); for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(120,72,30,${0.05 + (i % 7) * 0.02})`; x.fillRect((i * 37) % l, 0, 1 + (i % 3), a) } })
  espatula.add(malha(new RoundedBoxGeometry(0.34, 2.1, 0.07, 4, 0.034), fisico({ map: veio, roughness: 0.65 }), 0, 1.05, 0))
  const banho = malha(new THREE.SphereGeometry(0.27, 36, 24), cera, 0, 0.12, 0); banho.scale.set(0.95, 1.25, 0.5); espatula.add(banho); espatula.rotation.z = -0.32; tudo.add(espatula)

  const fio = malha(new THREE.CylinderGeometry(0.045, 0.06, 1, 20, 24, true), cera), pf = fio.geometry.attributes.position, base = Float32Array.from(pf.array); tudo.add(fio)
  return {
    grupo: encaixar(tudo, 0.36, [0, 1.15, 0]),
    atualizar(t, abre) {
      const alto = 1.22 + abre * 1.15 + Math.sin(t * 0.9) * 0.05, h = Math.max(0.02, alto - 1.12); espatula.position.set(Math.sin(t * 0.5) * 0.08, alto, 0)
      fio.position.set(espatula.position.x / 2, 1.12 + h / 2, 0)
      for (let i = 0; i < pf.count; i++) { const y = base[i * 3 + 1] + 0.5, k = 0.75 + 0.7 * Math.abs(y - 0.5) ** 1.5 + Math.sin(y * 13 + t * 2.4) * 0.09; pf.setXYZ(i, base[i * 3] * k + (y - 0.5) * espatula.position.x, (y - 0.5) * h, base[i * 3 + 2] * k) }
      pf.needsUpdate = true; fio.geometry.computeVertexNormals()
    },
  }
}
