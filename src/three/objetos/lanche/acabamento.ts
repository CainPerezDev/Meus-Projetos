import * as THREE from 'three'

/** Compartilhado por todas as peças: 0 = lanche montado (miolo escuro), 1 = peças separadas. */
export const separacao = { value: 0 }
/** Leva do mundo para dentro do lanche: a sombra do miolo acompanha o lanche aonde ele for. */
export const paraDentro = { value: new THREE.Matrix4() }
const sol = { value: new THREE.Vector3(-3, 6.5, 4.5).normalize() }

export interface Acabamento {
  /** Tamanho do grão: maior = mais fino. */
  escala: number
  /** Altura do relevo, em unidades do lanche. */
  relevo: number
  /** Variação de cor (0 a 1). */
  manchas?: number
  /** Variação de brilho: gordura e umidade em poças irregulares. */
  brilho?: number
  /** Luz que atravessa a peça: folha, tomate, queijo. */
  luz?: number
  /** Escurece quando está no meio da pilha. */
  oclusao?: boolean
}

/** Detalhe calculado por pixel em 3D: não estica nas laterais, como uma textura esticaria. */
export function detalhar<M extends THREE.MeshPhysicalMaterial>(m: M, a: Acabamento): M {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      uSep: separacao, uDentro: paraDentro, uSol: sol, uEsc: { value: a.escala }, uRel: { value: a.relevo }, uMan: { value: a.manchas ?? 0 },
      uBri: { value: a.brilho ?? 0 }, uLuz: { value: a.luz ?? 0 }, uOcl: { value: a.oclusao === false ? 0 : 1 },
    })
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj; varying vec3 vMundo; uniform mat4 uDentro;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vObj = position; vec4 mundo = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          mundo = instanceMatrix * mundo; vObj = mundo.xyz;
        #endif
        vMundo = (uDentro * modelMatrix * mundo).xyz;`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vObj; varying vec3 vMundo;
        #ifndef USE_NORMALMAP_OBJECTSPACE
          uniform mat3 normalMatrix;
        #endif
        uniform float uSep, uEsc, uRel, uMan, uBri, uLuz, uOcl; uniform vec3 uSol;
        float hs(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        // Ruído com inclinação exata (valor, dx, dy, dz): o relevo sai liso, sem blocos de pixel.
        vec4 vn(vec3 x){ vec3 i = floor(x), w = fract(x), u = w*w*w*(w*(w*6.-15.)+10.), du = 30.*w*w*(w*(w-2.)+1.);
          float a = hs(i), b = hs(i+vec3(1,0,0)), c = hs(i+vec3(0,1,0)), d = hs(i+vec3(1,1,0)), e = hs(i+vec3(0,0,1)), f = hs(i+vec3(1,0,1)), g = hs(i+vec3(0,1,1)), h = hs(i+vec3(1,1,1));
          float k1 = b-a, k2 = c-a, k3 = e-a, k4 = a-b-c+d, k5 = a-c-e+g, k6 = a-b-e+f, k7 = -a+b+c-d+e-f-g+h;
          return vec4(a-.5 + k1*u.x + k2*u.y + k3*u.z + k4*u.x*u.y + k5*u.y*u.z + k6*u.z*u.x + k7*u.x*u.y*u.z,
            du * vec3(k1 + k4*u.y + k6*u.z + k7*u.y*u.z, k2 + k5*u.z + k4*u.x + k7*u.z*u.x, k3 + k6*u.x + k5*u.y + k7*u.x*u.y)); }
        // Cada camada de grão some antes de ficar menor que um pixel, senão a imagem chuvisca.
        vec4 grao(vec3 p){ float w = length(fwidth(p)); vec4 a = vn(p), b = vn(p*2.3+7.), c = vn(p*5.1+3.);
          b.yzw *= 2.3; c.yzw *= 5.1;
          return vec4(.5,0,0,0) + a*.55*smoothstep(.9,.3,w) + b*.3*smoothstep(.9,.3,w*2.3) + c*.15*smoothstep(.9,.3,w*5.1); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec4 gGrao = grao(vObj * uEsc); float gFino = gGrao.x, gLargo = vn(vObj * uEsc * .22 + 11.).x + .5;
        diffuseColor.rgb *= 1. + uMan * ((gLargo - .5) * 1.5 + (gFino - .5) * .9);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + uBri * (gLargo - .5) * 1.6, .06, 1.);`)
      .replace('#include <clearcoat_normal_fragment_maps>', `#include <clearcoat_normal_fragment_maps>
        vec3 rampa = normalMatrix * gGrao.yzw * uRel * uEsc;
        normal = normalize(normal - (rampa - dot(rampa, normal) * normal));
        #ifdef USE_CLEARCOAT
          clearcoatNormal = normalize(mix(clearcoatNormal, normal, .55));
        #endif`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        vec3 paraSol = normalize((viewMatrix * vec4(uSol, 0.)).xyz);
        float atravessa = pow(saturate(.55 - .45 * dot(normal, paraSol)), 1.4) + .35 * pow(1. - saturate(dot(normal, normalize(vViewPosition))), 3.);
        totalEmissiveRadiance += diffuseColor.rgb * uLuz * atravessa;`)
      .replace('#include <opaque_fragment>', `float dentro = smoothstep(.55, 1.04, length(vMundo.xz));
        outgoingLight *= mix(1., mix(.2, 1., dentro), uOcl * (1. - uSep));
        #include <opaque_fragment>`)
  }
  return m
}
