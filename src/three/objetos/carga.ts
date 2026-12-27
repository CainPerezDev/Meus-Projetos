import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { sorteio } from '../../domain/fratura'
import { ruido } from '../rocha'
import { desenho, encaixar, fisico, malha, passo, pontos, type Objeto } from './tipos'

const R = 0.82, H = 2.05, VERMELHO = '#c20f1b', DOURADO = '#d2a94f'

/** O pote de whey do site da CARGA: a tampa sobe, o medidor sai com o pó e o chocolate voa. */
export function criarCarga(completa: boolean): Objeto {
  const tudo = new THREE.Group(), corpo = new THREE.Group(), r = sorteio(31)
  corpo.add(malha(new THREE.LatheGeometry(pontos([[0, 0], [R * 0.9, 0], [R * 0.96, 0.015], [R * 0.99, 0.05], [R, 0.1], [R, H - 0.2], [R * 0.985, H - 0.14], [R * 0.93, H - 0.07], [R * 0.9, H - 0.04], [R * 0.9, H], [R * 0.86, H], [R * 0.86, 0.1]]), 72), fisico({ color: '#0c0c0d', roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.22, side: THREE.DoubleSide }), 0, -H / 2, 0))

  const alt = H - 0.42, larg = completa ? 2048 : 1024
  const rotulo = desenho(larg, Math.round((larg * alt) / (2 * Math.PI * R)), (x, L, A) => {
    const caber = (texto: string, estilo: string, tam: number, max: number) => { x.font = `${estilo} ${tam}px "Archivo Variable"`; const l = x.measureText(texto).width; if (l > max) x.font = `${estilo} ${(tam * max) / l}px "Archivo Variable"` }
    x.fillStyle = '#0c0c0d'; x.fillRect(0, 0, L, A)
    for (const cx of [L * 0.5, L, 0]) {
      const l = L * 0.27; x.save(); x.translate(cx, 0)
      x.fillStyle = '#5a2d17'; x.beginPath(); x.moveTo(-L * 0.25, A * 0.78); x.lineTo(L * 0.25, A * 0.62); x.lineTo(L * 0.25, A); x.lineTo(-L * 0.25, A); x.fill()
      x.fillStyle = DOURADO; x.beginPath(); x.moveTo(-L * 0.25, A * 0.765); x.lineTo(L * 0.25, A * 0.605); x.lineTo(L * 0.25, A * 0.625); x.lineTo(-L * 0.25, A * 0.785); x.fill()
      x.textAlign = 'center'; caber('CARGA', 'italic 900', A * 0.12, l * 0.55); x.fillText('CARGA', 0, A * 0.19)
      x.fillStyle = '#fff'; caber('WHEY', 'italic 900', A * 0.46, l); x.fillText('WHEY', 0, A * 0.55)
      caber('Chocolate', '800', A * 0.13, l * 0.8); x.fillText('Chocolate', 0, A * 0.87); x.font = `600 ${A * 0.055}px "Archivo Variable"`; x.fillText('900 g', 0, A * 0.95)
      x.restore()
    }
  })
  const faixa = malha(new THREE.CylinderGeometry(R * 1.004, R * 1.004, alt, 72, 1, true), fisico({ map: rotulo, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.2 }), 0, -0.05, 0)
  faixa.rotation.y = Math.PI; corpo.add(faixa)

  // Tampa com frisos modelados
  const at = 0.34, tampa = new THREE.Group(), mTampa = fisico({ color: VERMELHO, roughness: 0.36, clearcoat: 0.45, clearcoatRoughness: 0.25, side: THREE.DoubleSide })
  const gf = new THREE.CylinderGeometry(1, 1, at - 0.06, 72 * (completa ? 8 : 4), 6, true), p = gf.attributes.position
  for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), v = p.getY(i) / (at - 0.06) + 0.5, m = Math.min(1, v / 0.12, (1 - v) / 0.14), q = R * (0.985 + 0.02 * Math.max(0, m) * Math.sqrt(0.5 + 0.5 * Math.sin(a * 72))); p.setX(i, Math.cos(a) * q); p.setZ(i, Math.sin(a) * q) }
  gf.computeVertexNormals()
  tampa.add(malha(gf, mTampa, 0, (at - 0.06) / 2, 0), malha(new THREE.LatheGeometry(pontos([[R * 0.985, at - 0.06], [R * 0.97, at - 0.02], [R * 0.93, at], [R * 0.82, at], [R * 0.8, at - 0.006], [R * 0.785, at - 0.022], [R * 0.76, at - 0.026], [0, at - 0.026]]), 72), mTampa))

  // Pó dentro do pote e medidor cheio
  const mPo = fisico({ color: '#7b4a2c', roughness: 1, sheen: 0.4, sheenRoughness: 0.9, sheenColor: new THREE.Color('#fff') })
  const monte = (raio: number, alto: number, n: number) => { const g = new THREE.CircleGeometry(raio, 64, 0, Math.PI * 2); g.dispose(); const c = new THREE.PlaneGeometry(2, 2, n, n), q = c.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), k = Math.max(Math.abs(x), Math.abs(y)), l = Math.hypot(x, y) || 1, X = (x / l) * k, Z = (y / l) * k; q.setXYZ(i, X * raio, alto * (1 - k * k) + (ruido(X * 6 + 9, Z * 6 + 9, 1) - 0.5) * alto * 0.5 * (1 - k ** 6) + (ruido(X * 22, Z * 22, 4) - 0.5) * alto * 0.2 * (1 - k ** 6), -Z * raio) } c.computeVertexNormals(); return c }
  const po = malha(monte(R * 0.86, 0.24, 48), mPo, 0, H * 0.28, 0); corpo.add(po)
  const medidor = new THREE.Group(), mMed = fisico({ color: '#e9eaec', roughness: 0.3, clearcoat: 0.4, side: THREE.DoubleSide })
  medidor.add(malha(new THREE.LatheGeometry(pontos([[0, 0], [0.17, 0], [0.2, 0.03], [0.23, 0.32], [0.25, 0.33]]), 36), mMed), malha(new RoundedBoxGeometry(0.62, 0.03, 0.12, 3, 0.014), mMed, 0.52, 0.315, 0), malha(monte(0.225, 0.12, 24), mPo, 0, 0.3, 0)); medidor.rotation.z = 0.25

  // Chocolate em volta
  const n = completa ? 26 : 14, choc = new THREE.InstancedMesh(new RoundedBoxGeometry(0.26, 0.09, 0.26, 3, 0.03), fisico({ color: '#4a2212', roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3 }), n)
  const voa = Array.from({ length: n }, (_, i) => ({ a: (i / n) * 6.28 + r(), d: 1.25 + r() * 0.75, y: (r() - 0.35) * 2.3, g: r() * 6, v: 0.3 + r() * 0.5, e: 0.45 + r() * 0.8, o: r() })); choc.frustumCulled = false
  const o = new THREE.Object3D()
  tudo.add(corpo, tampa, medidor, choc)
  return {
    grupo: encaixar(tudo, 0.42, [0, 0.12, 0]),
    atualizar(t, abre) {
      corpo.position.y = -0.3 * abre
      tampa.position.set(0.25 * abre, H / 2 - 0.1 + 1.15 * abre, 0); tampa.rotation.set(0.3 * abre, abre * 2.2, 0.28 * abre)
      medidor.visible = abre > 0.03; medidor.position.set(-0.1, -0.1 + 1.02 * abre, 0.1); medidor.rotation.y = 0.5 + t * 0.3
      voa.forEach((c, i) => { const k = passo(0.35 + abre * 0.65, c.o), a = c.a + t * c.v * 0.35; o.position.set(Math.cos(a) * c.d * k, c.y * k + Math.sin(t * c.v + i) * 0.08, Math.sin(a) * c.d * k); o.rotation.set(c.g + t * c.v, c.g * 2 + t * c.v * 0.7, c.g); o.scale.setScalar(c.e * k); o.updateMatrix(); choc.setMatrixAt(i, o.matrix) }); choc.instanceMatrix.needsUpdate = true
    },
  }
}
