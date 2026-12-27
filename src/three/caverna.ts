import * as THREE from 'three'
import { FIM } from '../domain/filme'
import { sorteio } from '../domain/fratura'
import { Caminho, lugar } from './caminho'
import { geometriaDeRocha, materialDePedra, ruido } from './rocha'

interface Solta { malha: THREE.InstancedMesh; i: number; casa: THREE.Vector3; pos: THREE.Vector3; eixo: THREE.Vector3; giro: number; fase: number; escala: number; vel: number }

/** Túnel de pedra que desce, com blocos presos nas paredes e rochas soltas no ar. */
export function criarCaverna(tex: THREE.Texture, completa: boolean) {
  const grupo = new THREE.Group(), r = sorteio(1234)
  const eixo = new Caminho(6)
  const c = new THREE.Vector3(), t = new THREE.Vector3(), lado = new THREE.Vector3(), cima = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0)
  const quadro = (s: number) => {
    eixo.ponto(Math.max(0, Math.min(FIM + 0.5, s)), c)
    if (s < 0) c.z += -s * 20
    if (s > FIM + 0.5) c.z -= (s - FIM - 0.5) * 20
    t.set(0, -0.265, -0.964); lado.crossVectors(t, Y).normalize(); cima.crossVectors(lado, t)
  }
  const raio = (s: number, a: number) => {
    const x = Math.cos(a), y = Math.sin(a), z = s * 20
    return 8.4 + ruido(x * 1.6 + 5, y * 1.6 + 5, z * 0.13) * 5.5 + (ruido(x * 5 + 9, y * 5 + 9, z * 0.42) - 0.5) * 2.6 + (ruido(x * 13 + 20, y * 13 + 20, z * 1.1) - 0.5) * 0.9
  }

  /* ----- Paredes ----- */
  const aneis = completa ? 420 : 220, gomos = completa ? 110 : 64, pos: number[] = [], idx: number[] = []
  for (let j = 0; j <= aneis; j++) {
    const s = -0.9 + (j / aneis) * (FIM + 2.4); quadro(s)
    for (let i = 0; i < gomos; i++) {
      const a = (i / gomos) * Math.PI * 2, R = raio(s, a)
      pos.push(c.x + (lado.x * Math.cos(a) + cima.x * Math.sin(a)) * R, c.y + (lado.y * Math.cos(a) + cima.y * Math.sin(a)) * R, c.z + (lado.z * Math.cos(a) + cima.z * Math.sin(a)) * R)
      if (j < aneis) { const p = j * gomos + i, q = j * gomos + ((i + 1) % gomos); idx.push(p, p + gomos, q, q, p + gomos, q + gomos) }
    }
  }
  const gt = new THREE.BufferGeometry()
  gt.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gt.setIndex(idx); gt.computeVertexNormals()
  // a parede precisa olhar para dentro
  { quadro(1); const n = gt.attributes.normal, p = gt.attributes.position, k = Math.round((1.9 / (FIM + 2.4)) * aneis) * gomos
    if ((c.x - p.getX(k)) * n.getX(k) + (c.y - p.getY(k)) * n.getY(k) + (c.z - p.getZ(k)) * n.getZ(k) < 0) { const x = gt.index!; for (let i = 0; i < x.count; i += 3) { const b = x.getX(i + 1); x.setX(i + 1, x.getX(i + 2)); x.setX(i + 2, b) } gt.computeVertexNormals() } }
  const mParede = materialDePedra(tex, 0.16), mRocha = materialDePedra(tex, 0.34)
  const parede = new THREE.Mesh(gt, mParede); parede.receiveShadow = true; parede.frustumCulled = false; grupo.add(parede)

  /* ----- Blocos presos: em trechos, para desenhar só o que aparece ----- */
  const formas = [1, 2, 3, 4].map((s) => geometriaDeRocha(s, completa ? 11 : 6)), o = new THREE.Object3D()
  for (let trecho = 0; trecho <= FIM; trecho++) for (const g of formas) {
    const n = completa ? 11 : 6, m = new THREE.InstancedMesh(g, mRocha, n)
    for (let i = 0; i < n; i++) {
      const s = trecho - 0.4 + r(), a = r() * Math.PI * 2, e = 0.7 + r() ** 2 * 2.3; quadro(s)
      const R = Math.max(5.2 + e, raio(s, a) - e * (0.1 + r() * 1.1))
      o.position.copy(c).addScaledVector(lado, Math.cos(a) * R).addScaledVector(cima, Math.sin(a) * R)
      o.rotation.set(r() * 6.3, r() * 6.3, r() * 6.3); o.scale.setScalar(e); o.updateMatrix(); m.setMatrixAt(i, o.matrix)
    }
    m.computeBoundingSphere(); m.castShadow = m.receiveShadow = true; grupo.add(m)
  }

  /* ----- Rochas soltas no ar ----- */
  const soltas: Solta[] = [], leves = [5, 6, 7].map((s) => geometriaDeRocha(s, completa ? 6 : 3)), trechos: { m: THREE.InstancedMesh; s: number }[] = []
  for (let trecho = 0; trecho <= FIM; trecho++) for (const g of leves) {
    const n = completa ? 22 : 11, m = new THREE.InstancedMesh(g, mRocha, n)
    m.frustumCulled = false; m.castShadow = completa; m.receiveShadow = true; grupo.add(m); trechos.push({ m, s: trecho })
    for (let i = 0; i < n; i++) {
      const s = trecho - 0.5 + r(), a = r() * Math.PI * 2, R = 2.3 + r() * 5.2, e = 0.03 + r() ** 3 * 0.55; quadro(s)
      const casa = c.clone().addScaledVector(lado, Math.cos(a) * R).addScaledVector(cima, Math.sin(a) * R)
      // Nada na frente da tela do projeto
      const l = lugar(Math.round(s)); if (Math.round(s) > 0 && casa.z > l.z - 1.5 && casa.z < l.z + 9 && Math.hypot(casa.x - l.x, casa.y - l.y) < 3.6) { const k = 3.8 + r() * 2; casa.x = l.x + Math.cos(a) * k; casa.y = l.y + Math.sin(a) * k }
      soltas.push({ malha: m, i, casa, pos: casa.clone(), eixo: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), giro: r() * 6, fase: r() * 6.3, escala: e, vel: 0.15 + r() * 0.5 })
    }
  }

  const d = new THREE.Vector3(), q = new THREE.Quaternion(), esc = new THREE.Vector3(), mat = new THREE.Matrix4(), alvo = new THREE.Vector3()
  return {
    grupo,
    /** turbulencia: 0 parado, 1 em plena descida. As rochas fogem da câmera e da explosão de luz. */
    atualizar(tempo: number, dt: number, s: number, camera: THREE.Vector3, luz: THREE.Vector3, turbulencia: number, onda: number) {
      for (const x of trechos) x.m.visible = x.s > s - 1.2 && x.s < s + 2.1
      const passo = 1 - Math.exp(-dt * 3)
      for (const x of soltas) {
        if (!x.malha.visible) continue
        x.giro += dt * x.vel * (1 + turbulencia * 7)
        alvo.copy(x.casa); alvo.y += Math.sin(tempo * x.vel + x.fase) * 0.25 + turbulencia * (0.8 + x.vel * 2); alvo.x += Math.sin(tempo * 0.4 + x.fase * 2) * turbulencia * 0.9
        d.subVectors(alvo, camera); const perto = d.length(); if (perto < 2.4) alvo.addScaledVector(d.normalize(), 2.4 - perto)
        if (onda > 0) { d.subVectors(alvo, luz); alvo.addScaledVector(d.normalize(), onda * 2.6) }
        x.pos.lerp(alvo, passo)
        mat.compose(x.pos, q.setFromAxisAngle(x.eixo, x.giro), esc.setScalar(x.escala)); x.malha.setMatrixAt(x.i, mat)
      }
      for (const x of trechos) if (x.m.visible) x.m.instanceMatrix.needsUpdate = true
    },
  }
}
