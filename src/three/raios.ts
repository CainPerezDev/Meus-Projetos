import * as THREE from 'three'

/** Raios roxos que atravessam o fundo da caverna. Cada um nasce de um lado, corre pelo ar e some. */
export function criarRaios(completa: boolean) {
  const grupo = new THREE.Group(), PASSOS = completa ? 34 : 22, RAMOS = completa ? 5 : 3, POR = 9, N = PASSOS + RAMOS * POR
  const quad = new THREE.PlaneGeometry(1, 1)
  const raios = Array.from({ length: completa ? 4 : 2 }, () => {
    const g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.setAttribute('position', quad.attributes.position); g.instanceCount = N
    const a = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3), b = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3), i = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2)
    g.setAttribute('aDe', a); g.setAttribute('aAte', b); g.setAttribute('aInfo', i)
    const u = { uVida: { value: 1 }, uSorte: { value: 0 } }
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: `attribute vec3 aDe, aAte; attribute vec2 aInfo; varying float vX; varying vec2 vI; varying float vD;
        void main(){ vec4 a = modelViewMatrix * vec4(aDe, 1.), b = modelViewMatrix * vec4(aAte, 1.); vec3 d = b.xyz - a.xyz; vec3 lado = normalize(cross(d, vec3(0., 0., 1.)));
          vec3 p = mix(a.xyz - d * .04, b.xyz + d * .04, position.y + .5) + lado * position.x * aInfo.y; vX = position.x * 2.; vI = aInfo; vD = -p.z; gl_Position = projectionMatrix * vec4(p, 1.); }`,
      fragmentShader: `uniform float uVida, uSorte; varying float vX; varying vec2 vI; varying float vD;
        void main(){ float ponta = uVida * 2.2, corre = smoothstep(ponta, ponta - .06, vI.x) * (1. - smoothstep(.35, 1., uVida));
          float treme = .72 + .28 * sin(uVida * 46. + uSorte + vI.x * 5.);
          float nu = exp(-vX * vX * 420.), halo = exp(-vX * vX * 9.) - exp(-9.);
          gl_FragColor = vec4((vec3(1., .82, 1.) * nu * 3.2 + vec3(.5, .1, 1.) * halo * .75) * corre * treme * exp(-vD * .022), 1.); }`,
    }))
    m.frustumCulled = false; m.visible = false; grupo.add(m)
    return { m, a, b, i, u, dura: 0.8 }
  })
  const p = new THREE.Vector3(), q = new THREE.Vector3(), v = new THREE.Vector3(), eixoX = new THREE.Vector3(), eixoY = new THREE.Vector3()
  let espera = 1.5, clarao = 0

  const nascer = (x: (typeof raios)[number], camera: THREE.Camera) => {
    const longe = 9 + Math.random() * 9, abre = longe * 0.62, deita = Math.random() < 0.6, s = Math.random() < 0.5 ? -1 : 1
    eixoX.set(1, 0, 0).applyQuaternion(camera.quaternion); eixoY.set(0, 1, 0).applyQuaternion(camera.quaternion)
    v.set(0, 0, -1).applyQuaternion(camera.quaternion).multiplyScalar(longe).add(camera.position)
    const ponto = (a: number, b: number) => new THREE.Vector3().copy(v).addScaledVector(eixoX, a * abre).addScaledVector(eixoY, b * abre * 0.7)
    const de = deita ? ponto(-1.5 * s, Math.random() * 1.4 - 0.4) : ponto(Math.random() * 2 - 1, 1.6), ate = deita ? ponto(1.5 * s, Math.random() * 1.4 - 0.7) : ponto(Math.random() * 2 - 1, -1.4)
    // Quebra a linha ao meio várias vezes: é assim que um raio ganha a forma dele
    let l = [de, ate], torto = longe * 0.2
    while (l.length <= PASSOS) { const n = [l[0]]; for (let k = 1; k < l.length; k++) { n.push(l[k - 1].clone().lerp(l[k], 0.4 + Math.random() * 0.2).addScaledVector(eixoX, (Math.random() - 0.5) * torto).addScaledVector(eixoY, (Math.random() - 0.5) * torto), l[k]) } l = n; torto *= 0.55 }
    const em = (t: number) => l[Math.min(l.length - 1, Math.round(t * (l.length - 1)))], largo = longe * 0.06
    let k = 0; const por = (de: THREE.Vector3, ate: THREE.Vector3, t: number, w: number) => { x.a.setXYZ(k, de.x, de.y, de.z); x.b.setXYZ(k, ate.x, ate.y, ate.z); x.i.setXY(k, t, w); k++ }
    for (let j = 0; j < PASSOS; j++) por(em(j / PASSOS), em((j + 1) / PASSOS), j / PASSOS, largo * (1.25 - 0.5 * (j / PASSOS)))
    for (let r = 0; r < RAMOS; r++) {
      const t0 = 0.12 + Math.random() * 0.65; p.copy(em(t0)); const dx = (Math.random() - 0.5) * 2, dy = (Math.random() - 0.5) * 2
      for (let j = 0; j < POR; j++) { q.copy(p).addScaledVector(eixoX, longe * 0.03 * (dx + (Math.random() - 0.5) * 1.8)).addScaledVector(eixoY, longe * 0.03 * (dy + (Math.random() - 0.5) * 1.8)); por(p, q, t0 + j * 0.02, largo * 0.6 * (1 - j / POR)); p.copy(q) }
    }
    x.a.needsUpdate = x.b.needsUpdate = x.i.needsUpdate = true; x.dura = 0.75 + Math.random() * 0.5; x.u.uVida.value = 0; x.u.uSorte.value = Math.random() * 6; x.m.visible = true
  }

  return {
    grupo,
    /** agito de 0 a 1 aproxima um raio do outro. Devolve o clarão do momento (0 a 1) e a força do raio que nasceu agora (0 = nenhum). */
    atualizar(dt: number, ligado: boolean, agito: number, camera: THREE.Camera) {
      let nasceu = 0; clarao *= Math.exp(-5 * dt)
      for (const x of raios) if (x.m.visible && (x.u.uVida.value += dt / x.dura) >= 1) x.m.visible = false
      if (ligado && (espera -= dt * (1 + agito * 1.4)) < 0) {
        const livre = raios.find((x) => !x.m.visible)
        // Nunca mais de um clarão por segundo: conforto para quem tem sensibilidade à luz
        if (livre) { nascer(livre, camera); nasceu = 0.5 + Math.random() * 0.5; clarao = nasceu }
        espera = 1.3 + Math.random() * 2.6
      }
      return { clarao, nasceu }
    },
  }
}
