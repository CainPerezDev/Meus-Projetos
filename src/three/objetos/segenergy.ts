import * as THREE from 'three'
import { sorteio } from '../../domain/fratura'
import { geometriaDeRocha, materialDePedra } from '../rocha'
import { desenho, encaixar, fisico, malha, passo, type Objeto } from './tipos'

const L = 13, P = 4.5, HP = 3.05, ANG = (24 * Math.PI) / 180, CUME = HP + P * Math.tan(ANG), BE = 0.6, COMP = (P + BE) / Math.cos(ANG), LT = L + 1.2

/** A casa do site da SegEnergy, sobre uma ilha de pedra: as placas pousam no telhado e as janelas acendem. */
export function criarSegenergy(completa: boolean, pedra: THREE.Texture): Objeto {
  const tudo = new THREE.Group(), r = sorteio(7), mat = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.9, ...o })
  const caixa = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, pai: THREE.Object3D = tudo) => { const o = malha(new THREE.BoxGeometry(w, h, d), m, x, y, z); pai.add(o); return o }

  /* Ilha */
  const grama = desenho(256, 256, (g) => { g.fillStyle = '#4c6b33'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 5000; i++) { g.fillStyle = `hsl(${88 + r() * 24},${32 + r() * 18}%,${20 + r() * 20}%)`; g.fillRect(r() * 256, r() * 256, 1.4, 4) } }); grama.wrapS = grama.wrapT = THREE.RepeatWrapping; grama.repeat.set(4, 4)
  const ilha = malha(geometriaDeRocha(9, completa ? 14 : 8), materialDePedra(pedra, 0.12), 0, -3.4, 0.6); ilha.scale.set(11.5, 5.2, 10.5); tudo.add(ilha)
  const chao = malha(new THREE.CylinderGeometry(9.6, 9.2, 0.5, 56), mat({ map: grama }), 0, -0.24, 0.8); tudo.add(chao)
  caixa(4.2, 0.06, 4.4, mat({ color: '#b9b4aa' }), 1.95, 0.05, 6.4)

  /* Paredes */
  const f = new THREE.Shape(); f.moveTo(-P, 0); f.lineTo(P, 0); f.lineTo(P, HP); f.lineTo(0, CUME); f.lineTo(-P, HP); f.closePath()
  tudo.add(malha(new THREE.ExtrudeGeometry(f, { depth: L, bevelEnabled: false }).translate(0, 0, -L / 2).rotateY(-Math.PI / 2), mat({ color: '#f1ede4' })))
  caixa(L + 0.06, 0.34, P * 2 + 0.06, mat({ color: '#77726a' }), 0, 0.2, 0); caixa(2.3, HP - 0.05, 0.12, mat({ color: '#77726a' }), 1.95, HP / 2, P + 0.03)
  const mEscuro = mat({ color: '#26292b', roughness: 0.42, metalness: 0.65 })
  caixa(1.12, 2.35, 0.09, mat({ color: '#7a4e2c', roughness: 0.6 }), 1.95, 1.25, P + 0.11)

  const sala = desenho(512, 320, (g, w, h) => {
    const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, '#ffdc9c'); d.addColorStop(0.55, '#f6b566'); d.addColorStop(1, '#a8652c'); g.fillStyle = d; g.fillRect(0, 0, w, h)
    g.fillStyle = 'rgba(60,32,18,.8)'; g.beginPath(); g.roundRect(w * 0.27, h * 0.68, w * 0.36, h * 0.34, 14); g.fill(); g.fillRect(w * 0.7, h * 0.4, 5, h * 0.6)
    for (const [a, b] of [[0, 0.2], [0.82, 1]]) for (let x = a * w; x < b * w; x += 11) { g.fillStyle = `rgba(255,236,205,${0.55 + r() * 0.25})`; g.fillRect(x, 0, 7, h); g.fillStyle = 'rgba(120,72,34,.35)'; g.fillRect(x + 7, 0, 4, h) }
  })
  const mVidro = fisico({ color: '#10181d', roughness: 0.06, emissive: '#fff', emissiveMap: sala, emissiveIntensity: 0 })
  const janela = (w: number, h: number, x: number, y: number, z: number, n: number, giro = 0) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = giro; tudo.add(g); g.add(malha(new THREE.PlaneGeometry(w, h), mVidro, 0, 0, 0.03))
    for (const s of [1, -1]) caixa(w + 0.14, 0.07, 0.16, mEscuro, 0, s * (h / 2 + 0.035), 0.04, g)
    for (let i = 0; i <= n; i++) caixa(0.07, h, 0.12, mEscuro, -w / 2 + (w * i) / n, 0, 0.04, g)
  }
  janela(4.3, 2.3, -3.7, 1.42, P, 4); janela(2.3, 1.25, 4.75, 1.75, P, 2); janela(1.5, 1, L / 2, 1.95, -2.7, 2, Math.PI / 2); janela(1.5, 1, -L / 2, 1.95, 1.2, 2, -Math.PI / 2)

  /* Telhado com telhas onduladas */
  const agua = new THREE.Group(), tras = new THREE.Group(); agua.position.set(0, CUME + 0.1, 0); agua.rotation.x = ANG; tras.position.copy(agua.position); tras.rotation.set(ANG, Math.PI, 0, 'YXZ'); tudo.add(agua, tras)
  for (const g of [agua, tras]) { caixa(LT, 0.12, COMP, mat({ color: '#8d4c36' }), 0, -0.05, COMP / 2, g); caixa(LT + 0.02, 0.2, 0.05, mat({ color: '#e9e4d9' }), 0, -0.05, COMP + 0.02, g) }
  const w = completa ? 0.25 : 0.4, gt = new THREE.PlaneGeometry(w, 0.42, completa ? 7 : 4, 1).rotateX(-Math.PI / 2), pt = gt.attributes.position
  for (let i = 0; i < pt.count; i++) pt.setY(i, 0.062 * Math.max(0, Math.cos((pt.getX(i) / w) * Math.PI)) ** 1.3 + (pt.getZ(i) > 0 ? 0.035 : 0.004)); gt.computeVertexNormals()
  const cols = Math.ceil(LT / w), fil = Math.floor((COMP - 0.1) / 0.36), mTelha = mat({ color: '#fff', side: THREE.DoubleSide, roughness: 0.84 }), m4 = new THREE.Matrix4(), cor = new THREE.Color()
  for (const g of [agua, tras]) { const im = new THREE.InstancedMesh(gt, mTelha, cols * fil); let k = 0; for (let a = 0; a < fil; a++) for (let q = 0; q < cols; q++) { im.setMatrixAt(k, m4.makeTranslation(-LT / 2 + w * (q + 0.5), 0.03 + r() * 0.006, 0.2 + a * 0.36)); im.setColorAt(k++, cor.setHSL(0.036 + r() * 0.014, 0.42 + r() * 0.12, 0.27 + r() * 0.12)) } g.add(im) }

  /* Placas solares */
  const celulas = desenho(384, 768, (g, W, H) => { g.fillStyle = '#0b0f16'; g.fillRect(0, 0, W, H); const cw = (W - 16) / 6, ch = (H - 20) / 24; for (let a = 0; a < 24; a++) for (let c = 0; c < 6; c++) { const v = r() * 9; g.fillStyle = `rgb(${15 + v},${30 + v},${64 + v})`; g.fillRect(8 + c * cw + 1, 10 + a * ch + 1, cw - 2, ch - 2); g.fillStyle = 'rgba(176,192,210,.45)'; for (let b = 1; b < 9; b += 2) g.fillRect(8 + c * cw + (cw * b) / 9, 10 + a * ch + 1, 1, ch - 2) } })
  const N = 22, vidro = new THREE.InstancedMesh(new THREE.BoxGeometry(1.08, 0.03, 2.22), fisico({ map: celulas, roughness: 0.25, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05 }), N), moldura = new THREE.InstancedMesh(new THREE.BoxGeometry(1.134, 0.022, 2.279), mat({ color: '#aeb4ba', roughness: 0.3, metalness: 0.95 }), N)
  vidro.frustumCulled = moldura.frustumCulled = false; agua.add(vidro, moldura)
  const o = new THREE.Object3D()

  /* Arbustos */
  const gb = geometriaDeRocha(4, 5), mb = mat({ color: '#3f6a2c' }); for (const [x, z, e] of [[-6.6, 5.6, 0.9], [-5.2, 5.9, 0.6], [6.7, 5.4, 0.8], [-7.6, 2, 1.1], [7.8, -1, 1]] as const) { const b = malha(gb, mb, x, e * 0.45, z); b.scale.setScalar(e); tudo.add(b) }

  return {
    grupo: encaixar(tudo, 0.092, [0, 1.2, 0.6]),
    atualizar(t, abre) {
      for (let i = 0; i < N; i++) { const c = i % 11, l = Math.floor(i / 11), k = passo(abre, 1 - Math.abs(c - 5) / 5); o.position.set((c - 5) * 1.165 * (1 + k * 0.25), 0.24 + k * (3 + Math.sin(t + i) * 0.25), 1.62 + l * 2.32); o.rotation.set(-k * 0.5, 0, Math.sin(t * 0.8 + i) * 0.12 * k); o.updateMatrix(); vidro.setMatrixAt(i, o.matrix); o.position.y -= 0.01; o.updateMatrix(); moldura.setMatrixAt(i, o.matrix) }
      vidro.instanceMatrix.needsUpdate = moldura.instanceMatrix.needsUpdate = true
      mVidro.emissiveIntensity = 1.25 * passo(1 - abre, 0.8)
    },
  }
}
