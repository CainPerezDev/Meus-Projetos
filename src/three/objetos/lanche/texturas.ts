import * as THREE from 'three'

/** Sorteio repetível: o mesmo lanche sai igual em toda visita. */
export function sorteio(semente: number) {
  let a = semente >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function pintar(l: number, a: number, desenho: (c: CanvasRenderingContext2D) => void, cor = true) {
  const tela = document.createElement('canvas')
  tela.width = l; tela.height = a
  desenho(tela.getContext('2d')!)
  const t = new THREE.CanvasTexture(tela)
  if (cor) t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

/** Grão fino usado como relevo em pães, carnes e empanados. */
export function grao(tam: number, semente: number, pontos: number, raio: number) {
  const r = sorteio(semente)
  const t = pintar(tam, tam, (c) => {
    c.fillStyle = '#808080'; c.fillRect(0, 0, tam, tam)
    for (let i = 0; i < pontos; i++) {
      const v = Math.floor(r() * 255), x = r() * tam, y = r() * tam, s = raio * (0.4 + r())
      c.fillStyle = `rgba(${v},${v},${v},.35)`
      for (const dx of [0, -tam, tam]) { c.beginPath(); c.arc(x + dx, y, s, 0, 7); c.fill() }
    }
  }, false)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

export const texTomate = () => pintar(512, 512, (c) => {
  const r = sorteio(5)
  c.fillStyle = '#c3200f'; c.fillRect(0, 0, 512, 512)
  c.translate(256, 256)
  const g = c.createRadialGradient(0, 0, 20, 0, 0, 250)
  g.addColorStop(0, '#e08a68'); g.addColorStop(0.25, '#cf3a20'); g.addColorStop(0.85, '#bf2410'); g.addColorStop(1, '#8f0f06')
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, 250, 0, 7); c.fill()
  for (let i = 0; i < 6; i++) {
    c.save(); c.rotate((i / 6) * Math.PI * 2 + r() * 0.15)
    const k = c.createRadialGradient(132, 0, 8, 132, 0, 84)
    k.addColorStop(0, '#e8762f'); k.addColorStop(0.7, '#c92f14'); k.addColorStop(1, '#a81f0d')
    c.fillStyle = k; c.beginPath(); c.ellipse(134, 0, 74, 48 + r() * 8, 0, 0, 7); c.fill()
    for (let s = 0; s < 9; s++) {
      const x = 82 + r() * 104, y = (r() - 0.5) * 68
      c.fillStyle = 'rgba(236,150,60,.55)'; c.beginPath(); c.ellipse(x, y, 13, 9, r() * 3, 0, 7); c.fill()
      c.fillStyle = '#f6dc9a'; c.beginPath(); c.ellipse(x, y, 7.5, 4.2, r() * 3, 0, 7); c.fill()
    }
    c.restore()
  }
  c.strokeStyle = 'rgba(255,190,160,.35)'; c.lineWidth = 3
  for (let i = 0; i < 40; i++) {
    const a = r() * 7; c.beginPath(); c.moveTo(Math.cos(a) * 205, Math.sin(a) * 205); c.lineTo(Math.cos(a) * 238, Math.sin(a) * 238); c.stroke()
  }
})

export const texPicles = () => pintar(256, 256, (c) => {
  const r = sorteio(9)
  c.fillStyle = '#4c6b16'; c.fillRect(0, 0, 256, 256); c.translate(128, 128)
  const g = c.createRadialGradient(0, 0, 10, 0, 0, 124)
  g.addColorStop(0, '#cfd070'); g.addColorStop(0.6, '#a9b53f'); g.addColorStop(0.88, '#8aa02f'); g.addColorStop(1, '#3f5d12')
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, 124, 0, 7); c.fill()
  for (let i = 0; i < 3; i++) for (let s = 0; s < 8; s++) {
    const a = (i / 3) * 6.283 + (r() - 0.5) * 1.3, d = 26 + r() * 46
    c.save(); c.translate(Math.cos(a) * d, Math.sin(a) * d); c.rotate(a)
    c.fillStyle = 'rgba(240,238,180,.85)'; c.beginPath(); c.ellipse(0, 0, 9, 3.6, 0, 0, 7); c.fill(); c.restore()
  }
})

export const texBacon = (semente: number) => pintar(1536, 256, (c) => {
  const r = sorteio(semente)
  c.fillStyle = '#842213'; c.fillRect(0, 0, 1536, 256)
  // fibras da carne
  for (let i = 0; i < 700; i++) { c.fillStyle = r() > 0.5 ? 'rgba(40,6,2,.3)' : 'rgba(176,58,30,.28)'; c.fillRect(r() * 1536 - 60, r() * 256, 60 + r() * 240, 1 + r() * 4) }
  // veios de gordura, com largura que muda e somem em alguns trechos
  const f = [r() * 9, r() * 9, r() * 9]
  const veios: [number, number, string][] = [[14, 40, '#d99a5f'], [92, 26, '#cf8a50'], [150, 44, '#e2ab70'], [226, 24, '#c67c42']]
  veios.forEach(([y, h, cor], n) => {
    const centro = (x: number) => y + h / 2 + Math.sin(x / 210 + f[n % 3]) * 15 + Math.sin(x / 71 + n) * 6
    const meia = (x: number) => Math.max(1.5, h / 2 * (0.75 + 0.6 * Math.sin(x / 150 + f[(n + 1) % 3] + n)))
    for (const [k, tom] of [[1.35, '#a34f27'], [1, cor], [0.5, '#efc38d']] as const) {
      c.fillStyle = tom; c.globalAlpha = k === 0.5 ? 0.55 : 0.92; c.beginPath()
      for (let x = 0; x <= 1536; x += 12) c.lineTo(x, centro(x) - meia(x) * k - r() * 2)
      for (let x = 1536; x >= 0; x -= 12) c.lineTo(x, centro(x) + meia(x) * k + r() * 2)
      c.fill()
    }
  })
  c.globalAlpha = 1
  // tostado: manchas escuras e bordas queimadas
  for (let i = 0; i < 46; i++) {
    const x = r() * 1536, y = r() * 256, s = 24 + r() * 90, g = c.createRadialGradient(x, y, 0, x, y, s)
    g.addColorStop(0, 'rgba(48,14,4,.3)'); g.addColorStop(1, 'rgba(48,14,4,0)'); c.fillStyle = g; c.fillRect(x - s, y - s, s * 2, s * 2)
  }
  for (const [de, ate] of [[0, 26], [256, 230]]) { const g = c.createLinearGradient(0, de, 0, ate); g.addColorStop(0, 'rgba(40,10,3,.6)'); g.addColorStop(1, 'rgba(40,10,3,0)'); c.fillStyle = g; c.fillRect(0, Math.min(de, ate), 1536, 26) }
})
