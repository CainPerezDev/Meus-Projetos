import * as THREE from 'three'

const LUZES = THREE.ShaderChunk.lights_fragment_begin.replace('getPointLightInfo( pointLight, geometryPosition, directLight );', '$& if (pointLight.distance > 20.) directLight.color = min(directLight.color * .13, vec3(.8)); /* esfera e fundo; a luz do produto alcança 5 */')

/** Prepara os materiais do objeto: reflexos do estúdio e pouca luz roxa, para as cores de cada produto ficarem verdadeiras. */
export function iluminar(objeto: THREE.Object3D, estudio: THREE.Texture) {
  const feitos = new Set<THREE.Material>()
  objeto.traverse((o) => {
    for (const m of [(o as THREE.Mesh).material ?? []].flat()) {
      if (!(m instanceof THREE.MeshStandardMaterial) || feitos.has(m)) continue
      feitos.add(m); m.envMap = estudio; m.envMapIntensity = 0.85
      const antes = m.onBeforeCompile, chave = m.customProgramCacheKey()
      m.onBeforeCompile = (s, r) => { antes.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', () => LUZES).replace('#include <opaque_fragment>', 'outgoingLight = min(outgoingLight, vec3(1.02)); // sem estouro no brilho\n#include <opaque_fragment>') }
      m.customProgramCacheKey = () => chave + '|objeto'
    }
  })
}

/** Reflexos dos objetos: caixas de luz neutras na frente, roxo atrás. Só os objetos usam, a caverna segue escura. */
export function criarEstudio(r: THREE.WebGLRenderer) {
  const cena = new THREE.Scene()
  const placa = (cor: string, forca: number, x: number, y: number, z: number, l: number, a: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(l, a), new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(forca), side: THREE.DoubleSide }))
    m.position.set(x, y, z); m.lookAt(0, 0, 0); cena.add(m)
  }
  cena.add(new THREE.Mesh(new THREE.SphereGeometry(20), new THREE.MeshBasicMaterial({ color: 0x0c0912, side: THREE.BackSide })))
  placa('#fff6ec', 7, -6, 4, 5, 4, 5); placa('#ffffff', 3.2, 6, 2, 5, 1.6, 7); placa('#ffffff', 3, 0, 8, 1, 7, 4)
  placa('#8a2bff', 9, 6, 1, -6, 4, 7); placa('#8a2bff', 7, -7, -1, -5, 3, 7); placa('#ffffff', 0.5, 0, -1, 9, 9, 5)
  const g = new THREE.PMREMGenerator(r), t = g.fromScene(cena, 0.03).texture
  g.dispose(); return t
}
