import type { Evento } from '../three/Filme'

const CHAVE = 'som'
const lembrar = (v?: boolean) => { try { if (v !== undefined) localStorage.setItem(CHAVE, v ? 'sim' : 'nao'); return localStorage.getItem(CHAVE) !== 'nao' } catch { return v ?? true } }

/** Todo o som é criado na hora pelo navegador, sem arquivo de áudio: o ar da caverna, a energia da esfera e os estalos. */
export function criarSom() {
  let ligado = lembrar(), ctx: AudioContext | null = null, partes: ReturnType<typeof montar> | null = null, emCena = true

  function montar(c: AudioContext) {
    const geral = c.createGain(), limite = c.createDynamicsCompressor(); geral.gain.value = 0; geral.connect(limite).connect(c.destination)
    const chiado = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = chiado.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    // Eco de caverna
    const cauda = c.createBuffer(2, c.sampleRate * 3.2, c.sampleRate); for (let k = 0; k < 2; k++) { const x = cauda.getChannelData(k); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 3.2 }
    const eco = c.createConvolver(), ecoG = c.createGain(); eco.buffer = cauda; ecoG.gain.value = 0.5; eco.connect(ecoG).connect(geral)
    const seco = c.createGain(); seco.connect(geral); seco.connect(eco)

    const filtro = (tipo: BiquadFilterType, f: number, q = 0.7) => { const x = c.createBiquadFilter(); x.type = tipo; x.frequency.value = f; x.Q.value = q; return x }
    const ganho = (v: number) => { const g = c.createGain(); g.gain.value = v; return g }
    const onda = (tipo: OscillatorType, f: number, para: AudioNode, desafina = 0) => { const o = c.createOscillator(); o.type = tipo; o.frequency.value = f; o.detune.value = desafina; o.connect(para); o.start(); return o }
    const ruido = (para: AudioNode) => { const s = c.createBufferSource(); s.buffer = chiado; s.loop = true; s.connect(para); s.start(); return s }

    // Ambiente: acorde grave que respira, e vento
    const ar = filtro('lowpass', 260, 0.9), arG = ganho(0.16); ar.connect(arG).connect(seco)
    onda('sawtooth', 55, ar, -5); onda('sawtooth', 55, ar, 6); onda('triangle', 82.4, ar); onda('sine', 110, ar, 3)
    const respira = ganho(120); onda('sine', 0.07, respira); respira.connect(ar.frequency)
    const vento = filtro('bandpass', 420, 0.6), ventoG = ganho(0.018); ruido(vento); vento.connect(ventoG).connect(seco)

    // Energia da esfera: zumbido elétrico que muda com o movimento e o humor
    const zumbe = filtro('bandpass', 620, 2.2), zumbeG = ganho(0.02); zumbe.connect(zumbeG).connect(seco)
    const z1 = onda('sawtooth', 110, zumbe), z2 = onda('square', 165, zumbe, 8)
    const treme = ganho(0), tremeO = onda('square', 13, treme); treme.connect(zumbeG.gain)

    const varrer = (f0: number, f1: number, dura: number, vol: number, tipo: BiquadFilterType = 'bandpass', q = 1) => {
      const t = c.currentTime, s = c.createBufferSource(), f = filtro(tipo, f0, q), g = ganho(0); s.buffer = chiado; s.connect(f).connect(g).connect(seco)
      f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dura); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.12, dura * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + dura)
      s.start(t, Math.random() * 2, dura + 0.05)
    }
    const nota = (f0: number, f1: number, dura: number, vol: number, tipo: OscillatorType = 'sine', atraso = 0) => {
      const t = c.currentTime + atraso, o = c.createOscillator(), g = ganho(0); o.type = tipo; o.connect(g).connect(seco)
      o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dura); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dura); o.start(t); o.stop(t + dura + 0.05)
    }
    const estalos = (n: number, vol: number) => {
      const t = c.currentTime; let q = 0
      for (let i = 0; i < n; i++) { const s = c.createBufferSource(), f = filtro('highpass', 1800 + Math.random() * 3500), g = ganho(0); s.buffer = chiado; s.connect(f).connect(g).connect(seco); g.gain.setValueAtTime(vol * (0.4 + Math.random() * 0.6), t + q); g.gain.exponentialRampToValueAtTime(0.0001, t + q + 0.03 + Math.random() * 0.05); s.start(t + q, Math.random() * 2, 0.1); q += 0.02 + Math.random() * 0.07 }
    }
    return { geral, ventoG, vento, zumbe, zumbeG, z1, z2, treme, tremeO, varrer, nota, estalos }
  }

  const volume = () => {
    if (!ctx || !partes) return
    const toca = ligado && emCena
    if (toca) void ctx.resume()
    partes.geral.gain.cancelScheduledValues(ctx.currentTime); partes.geral.gain.setTargetAtTime(toca ? 0.45 : 0, ctx.currentTime, toca ? 0.5 : 0.08)
    if (!toca) { const c = ctx; setTimeout(() => { if (!(ligado && emCena) && c.state === 'running') void c.suspend() }, 600) }
  }

  return {
    get ligado() { return ligado },
    /** Só pode começar depois de um toque da pessoa. */
    comecar() {
      if (!ctx) { try { ctx = new AudioContext(); partes = montar(ctx) } catch { ctx = null; return } }
      volume()
      if (ligado) { partes!.nota(34, 62, 1.4, 0.7); partes!.varrer(180, 2600, 1.1, 0.3); partes!.nota(220, 880, 1.2, 0.05, 'triangle', 0.15); partes!.estalos(14, 0.22) }
    },
    alternar() { ligado = !ligado; lembrar(ligado); volume(); return ligado },
    /** Aba escondida ou site de um projeto aberto: silêncio. */
    cena(sim: boolean) { if (emCena !== sim) { emCena = sim; volume() } },
    atualizar(viagem: number, agito: number, raiva: number) {
      if (!ctx || !partes || !ligado || !emCena) return
      const t = ctx.currentTime, p = partes, vai = (a: AudioParam, v: number, s = 0.12) => a.setTargetAtTime(v, t, s)
      vai(p.ventoG.gain, 0.018 + viagem * 0.12); vai(p.vento.frequency, 380 + viagem * 700)
      vai(p.zumbeG.gain, 0.014 + agito * 0.05 + raiva * 0.05); vai(p.zumbe.frequency, 520 + agito * 900 + raiva * 1300)
      vai(p.z1.frequency, 110 + agito * 40 + raiva * 70); vai(p.z2.frequency, 165 + agito * 60 + raiva * 118); vai(p.treme.gain, raiva * 0.05); vai(p.tremeO.frequency, 13 + raiva * 14)
    },
    evento(e: Evento, forca: number) {
      if (!partes || !ligado || !emCena) return
      const p = partes
      if (e === 'raio') { p.estalos(9, 0.16 * forca); p.varrer(900, 70, 1.6, 0.16 * forca, 'lowpass') }
      if (e === 'salto') { p.nota(160, 520, 0.28, 0.16); p.varrer(500, 3800, 0.45, 0.1) }
      if (e === 'absorver') [220, 277.2, 329.6, 440].forEach((f, i) => p.nota(f, f * 1.005, 1.5, 0.045, 'triangle', i * 0.11))
      if (e === 'esticar') { p.nota(110, 440, 0.7, 0.1, 'triangle'); p.varrer(300, 2600, 0.7, 0.09) }
      if (e === 'rachar') { p.estalos(16, 0.2); p.nota(90, 45, 0.5, 0.2) }
      if (e === 'irritar') { p.nota(70, 190, 1.6, 0.18, 'sawtooth'); p.estalos(22, 0.16) }
      if (e === 'acalmar') { p.nota(330, 165, 0.9, 0.09); p.varrer(2400, 250, 0.8, 0.07) }
    },
    encerrar() { void ctx?.close(); ctx = null; partes = null },
  }
}
