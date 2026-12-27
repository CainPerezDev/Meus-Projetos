import { criarCelular } from './celular3d.js'
import { encaixar, passo, type Objeto } from './tipos'

/** O celular do site da CellExpress, que se desmonta peça por peça. */
export function criarCellexpress(): Objeto {
  const c = criarCelular({ camera: 'vertical', cor: '#2b3140', aro: '#8f9ab5', raio: 0.2, brilho: 0.3, mah: '5.000', semente: 0, papel: ['#0b1a6b', '#050a2e', '#3f7bff', '#1be1ff'] })
  return {
    grupo: encaixar(c.grupo, 0.44, [0, 0, 0]),
    atualizar(t, abre) {
      for (const p of c.pecas) { const k = passo(abre, 1 - p.ordem); p.no.position.copy(p.casa); p.no.position.z += p.abre * 1.05 * k; p.no.rotation.z = Math.sin(t * 0.9 + p.ordem * 9) * 0.03 * k }
    },
  }
}
