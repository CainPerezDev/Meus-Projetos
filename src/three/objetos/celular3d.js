import * as THREE from 'three';

/* ==========================================================================
   CELULARES EM 3D
   Cada aparelho é construído peça por peça, sem arquivo externo.
   As cores e o desenho da câmera vêm da lista MODELOS, no script.js.

   criarCelular(modelo) devolve:
     grupo     -> o aparelho inteiro
     pecas     -> lista de peças { id, nome, no, casa, abre, espalha, giro, ordem, mats }
     tela(op)  -> redesenha a tela. op = { modo: 'inicio' } ou { modo: 'boleto', parcelas: 12 }
   ========================================================================== */
const L = 1.5, A = 3.1, P = 0.17;            // largura, altura e profundidade do aparelho

/* ---------- Formas básicas ---------- */
function retangulo(l, a, r, Tipo = THREE.Shape) {
  const f = new Tipo(), x = l / 2, y = a / 2;
  f.moveTo(-x + r, -y);
  f.lineTo(x - r, -y); f.absarc(x - r, -y + r, r, -Math.PI / 2, 0);
  f.lineTo(x, y - r); f.absarc(x - r, y - r, r, 0, Math.PI / 2);
  f.lineTo(-x + r, y); f.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI);
  f.lineTo(-x, -y + r); f.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  return f;
}

// Placa com cantos e bordas arredondados, centralizada
function placa(l, a, r, prof, borda = prof * .3) {
  const g = new THREE.ExtrudeGeometry(retangulo(l - borda * 2, a - borda * 2, Math.max(.005, r - borda)), {
    depth: prof - borda * 2, bevelEnabled: true, bevelThickness: borda, bevelSize: borda, bevelSegments: 4, curveSegments: 18
  });
  g.translate(0, 0, -(prof - borda * 2) / 2);
  return g;
}

// Face plana com imagem encaixada de ponta a ponta
function face(l, a, r) {
  const g = new THREE.ShapeGeometry(retangulo(l, a, r), 18);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / l + .5, p.getY(i) / a + .5);
  return g;
}

function imagem(l, a, desenhar) {
  const c = document.createElement('canvas');
  c.width = l; c.height = a;
  const ctx = c.getContext('2d');
  desenhar(ctx, l, a);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return { t, ctx };
}

function malha(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  return m;
}
const cilindro = (r, h, lados = 40) => new THREE.CylinderGeometry(r, r, h, lados).rotateX(Math.PI / 2);

/* ---------- Tela ---------- */
function desenharTela(ctx, l, a, modelo, op) {
  ctx.fillStyle = '#02030a'; ctx.fillRect(0, 0, l, a);
  const cores = modelo.papel;

  if (op.modo === 'boleto') {
    ctx.fillStyle = '#060a42'; ctx.fillRect(0, 0, l, a);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
    ctx.font = '700 48px "Archivo Variable", sans-serif';
    ctx.fillText('Seu boleto em', l / 2, a * .27);
    ctx.font = 'italic 900 300px "Archivo Variable", sans-serif';
    ctx.fillStyle = '#1be1ff';
    ctx.fillText(op.parcelas + 'x', l / 2 - 8, a * .52);
    // 18 parcelas em 3 fileiras de 6
    for (let i = 0; i < 18; i++) {
      const x = l * .13 + (i % 6) * l * .127, y = a * .62 + Math.floor(i / 6) * 62;
      ctx.fillStyle = i < op.parcelas ? '#1be1ff' : '#1c2578';
      ctx.beginPath(); ctx.roundRect(x, y, l * .1, 44, 8); ctx.fill();
    }
  } else {
    // Papel de parede: camadas de luz com as cores do modelo
    const fundo = ctx.createLinearGradient(0, 0, l, a);
    fundo.addColorStop(0, cores[0]); fundo.addColorStop(1, cores[1]);
    ctx.fillStyle = fundo; ctx.fillRect(0, 0, l, a);
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.translate(l * (.1 + i * .16), a * (1.02 - i * .07));
      ctx.rotate(-.5 - i * .09);
      const g = ctx.createLinearGradient(0, -a * .5, 0, a * .3);
      g.addColorStop(0, cores[2 + i % 2] + 'ee'); g.addColorStop(1, cores[1] + '00');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(0, 0, l * .2, a * .5, 0, 0, 7); ctx.fill();
      ctx.restore();
    }
    const agora = new Date();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
    ctx.font = '600 32px "Archivo Variable", sans-serif';
    ctx.fillText(agora.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }), l / 2, a * .15);
    ctx.font = '700 168px "Archivo Variable", sans-serif';
    ctx.fillText(agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }), l / 2, a * .285);
  }

  // Câmera frontal: ilha no iPhone, furo nos Android
  ctx.fillStyle = '#000'; ctx.beginPath();
  if (modelo.camera === 'quadrada') ctx.roundRect(l / 2 - 72, 26, 144, 42, 21);
  else ctx.arc(l / 2, 44, 17, 0, 7);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.9)';
  ctx.beginPath(); ctx.roundRect(l / 2 - 90, a - 24, 180, 7, 4); ctx.fill();
}

/* ---------- Lente da câmera traseira (aponta para trás) ---------- */
function lente(r, metal, preto, vidro) {
  const g = new THREE.Group();
  g.add(malha(cilindro(r, .07), metal, 0, 0, -.03));
  g.add(malha(cilindro(r * .86, .072), preto, 0, 0, -.032));
  const anel = malha(new THREE.TorusGeometry(r * .56, r * .045, 10, 40), metal, 0, 0, -.068);
  g.add(anel);
  const cupula = malha(new THREE.SphereGeometry(r * .5, 28, 14), vidro, 0, 0, -.055);
  cupula.scale.z = .42;
  g.add(cupula);
  const tampa = malha(new THREE.CircleGeometry(r * .84, 40).rotateY(Math.PI), new THREE.MeshPhysicalMaterial({
    color: '#0a1030', transparent: true, opacity: .28, roughness: .02, clearcoat: 1
  }), 0, 0, -.088);
  g.add(tampa);
  return g;
}

/* ---------- O aparelho completo ---------- */
export function criarCelular(modelo) {
  const T = THREE, grupo = new T.Group(), pecas = [];
  const raio = modelo.raio;
  const fis = o => new T.MeshPhysicalMaterial({ roughness: .35, ...o });

  // casa = posição montado | abre = quanto a peça se afasta na vista explodida
  function peca(id, nome, casa, abre, montar) {
    const no = new T.Group();
    montar(no);
    const mats = new Set();
    no.traverse(m => {
      if (!m.isMesh) return;
      m.userData.peca = id;
      if (m.material.emissive && !m.material.emissiveMap) mats.add(m.material);
    });
    const n = pecas.length, ang = n * 2.4 + modelo.semente;          // espalha em espiral, sem amontoar
    pecas.push({
      id, nome, no, casa: new T.Vector3(...casa), abre, foco: 0, ordem: 0,
      espalha: new T.Vector3(Math.cos(ang) * (.5 + n % 3 * .45), Math.sin(ang) * (1 + n % 4 * .42), Math.sin(n * 1.7) * 1.2),
      giro: new T.Vector3(Math.sin(n * 2.1) * 2.4, Math.cos(n * 1.3) * 2.6, Math.sin(n * 3.3) * 1.8),
      mats: [...mats]
    });
    grupo.add(no);
  }

  const metal = () => fis({ color: modelo.aro, metalness: .95, roughness: .28 });
  const escuro = () => fis({ color: '#0b0d14', metalness: .4, roughness: .35 });
  const aco = () => fis({ color: '#aeb4c2', metalness: 1, roughness: .32 });

  /* ARO: a moldura de metal, com botões, conector e saídas de som */
  peca('aro', 'Carcaça', [0, 0, 0], -.1, g => {
    const m = metal(), pr = escuro(), forma = retangulo(L - .03, A - .03, raio - .015);
    forma.holes.push(retangulo(L - .11, A - .11, raio - .055, T.Path));
    const geo = new T.ExtrudeGeometry(forma, { depth: P - .03, bevelEnabled: true, bevelThickness: .015, bevelSize: .015, bevelSegments: 4, curveSegments: 24 });
    geo.translate(0, 0, -(P - .03) / 2);
    g.add(malha(geo, m));
    g.add(malha(placa(L - .1, A - .1, raio - .05, .014, .003), fis({ color: '#343a48', metalness: .8, roughness: .5 }), 0, 0, -.045));
    [[-1, .75, .16], [-1, .42, .28], [-1, .06, .28], [1, .3, .42]].forEach(([lado, y, alt]) =>
      g.add(malha(placa(.05, alt, .02, .07, .012).rotateY(Math.PI / 2), m, lado * (L / 2 + .003), y, 0)));
    g.add(malha(placa(.24, .055, .027, .03, .004).rotateX(Math.PI / 2), pr, 0, -A / 2 + .013, 0));
    for (let i = 0; i < 5; i++) [-1, 1].forEach(s =>
      g.add(malha(new T.CylinderGeometry(.017, .017, .03, 14), pr, s * (.25 + i * .062), -A / 2 + .013, 0)));
    const linha = fis({ color: '#d7dbe2', roughness: .7 });
    [1, -1].forEach(s => [1, -1].forEach(v => g.add(malha(new T.BoxGeometry(.006, .022, P * .97), linha, s * (L / 2), v * 1.14, 0))));
  });

  /* PLACA: circuito com trilhas, blindagens e chips */
  peca('placa', 'Placa', [.4, -.02, .005], 1.0, g => {
    const { t } = imagem(256, 760, (c, l, a) => {
      c.fillStyle = '#0c3d44'; c.fillRect(0, 0, l, a);
      c.strokeStyle = '#1c7f80'; c.lineWidth = 2;
      let s = 7; const ale = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 90; i++) {
        let x = ale() * l, y = ale() * a; c.beginPath(); c.moveTo(x, y);
        for (let k = 0; k < 3; k++) { ale() > .5 ? x += (ale() - .5) * 120 : y += (ale() - .5) * 160; c.lineTo(x, y); }
        c.stroke();
      }
      c.fillStyle = '#e9c46a';
      for (let i = 0; i < 170; i++) c.fillRect(ale() * l, ale() * a, 5, 5);
    });
    const base = fis({ map: t, roughness: .45, metalness: .25 });
    g.add(malha(placa(.5, 1.5, .05, .022, .004), fis({ color: '#0c3d44', roughness: .5 })));
    g.add(malha(face(.485, 1.485, .045), base, 0, 0, .0115));
    const ac = aco(), chip = escuro();
    [[-.03, .5, .36, .34], [.02, -.5, .34, .26]].forEach(([x, y, l, a]) => g.add(malha(placa(l, a, .025, .035, .006), ac, x, y, .026)));
    [[-.05, .12, .26, .26], [.15, .14, .1, .2], [-.12, -.2, .15, .15], [.1, -.18, .17, .12]].forEach(([x, y, l, a]) =>
      g.add(malha(placa(l, a, .012, .03, .004), chip, x, y, .024)));
    const nucleo = malha(face(.2, .2, .01), fis({ color: '#1a2140', metalness: .7, roughness: .3 }), -.05, .12, .0395);
    g.add(nucleo);
  });

  /* BATERIA */
  peca('bateria', 'Bateria', [-.27, .08, .005], .52, g => {
    g.add(malha(placa(.78, 2.05, .06, .075, .02), fis({ color: '#14161d', roughness: .42, metalness: .3, clearcoat: .3 })));
    const { t } = imagem(390, 1025, (c, l, a) => {
      c.fillStyle = '#171a22'; c.fillRect(0, 0, l, a);
      c.fillStyle = '#e8ecf6'; c.textAlign = 'left';
      c.font = 'italic 900 118px "Archivo Variable", sans-serif';
      c.fillText(modelo.mah + ' mAh', 34, 170);
      c.font = '500 29px "Archivo Variable", sans-serif';
      ['Bateria de íon-lítio', '3,87 V recarregável'].forEach((s, i) => c.fillText(s, 36, 226 + i * 40));
      c.lineWidth = 7; c.strokeStyle = '#e8ecf6';
      c.strokeRect(38, a - 210, 118, 62); c.fillRect(156, a - 192, 12, 26);
      c.fillStyle = '#1be1ff'; c.fillRect(48, a - 200, 74, 42);
      c.fillStyle = '#8b93a8'; c.font = '500 23px "Archivo Variable", sans-serif';
      ['Não perfurar nem aquecer', 'Descarte em ponto de coleta'].forEach((s, i) => c.fillText(s, 36, a - 96 + i * 32));
    });
    g.add(malha(face(.74, 2.0, .045), fis({ map: t, roughness: .5, clearcoat: .25 }), 0, 0, .0382));
    g.add(malha(placa(.2, .09, .01, .012, .002), fis({ color: '#b87333', metalness: .6 }), .28, 1.05, .02));
  });

  /* CÂMERA (módulo interno) */
  peca('camera', 'Câmera', [.38, 1.12, 0], .78, g => {
    const ac = aco(), pr = escuro(), vd = fis({ color: '#12205c', roughness: .05, clearcoat: 1 });
    g.add(malha(placa(.56, .52, .06, .07, .012), ac));
    [[-.13, .12], [.13, .12], [0, -.12]].forEach(([x, y]) => {
      g.add(malha(cilindro(.105, .03), pr, x, y, .04));
      g.add(malha(cilindro(.055, .034), vd, x, y, .042));
    });
  });

  /* SOM: alto-falante e motor de vibração */
  peca('som', 'Alto-falante', [.38, -1.18, .005], .4, g => {
    g.add(malha(placa(.5, .3, .05, .07, .015), escuro()));
    const ac = aco();
    g.add(malha(placa(.36, .18, .03, .012, .003), ac, 0, 0, .038));
    for (let i = 0; i < 4; i++) g.add(malha(cilindro(.022, .014, 16), ac, -.18 + i * .12, .115, .036));
  });

  /* CONECTOR DE CARGA */
  peca('conector', 'Conector de carga', [-.22, -1.24, .005], .62, g => {
    g.add(malha(placa(.62, .2, .03, .02, .004), fis({ color: '#0c3d44', roughness: .5 })));
    const ac = aco(), ou = fis({ color: '#d9a441', metalness: 1, roughness: .3 });
    g.add(malha(placa(.26, .16, .025, .07, .012), ac, .2, -.03, .02));
    for (let i = 0; i < 6; i++) g.add(malha(new T.BoxGeometry(.018, .06, .01), ou, -.24 + i * .035, .03, .015));
  });

  /* BOBINA: carga sem fio, espiras de cobre */
  peca('bobina', 'Carga sem fio', [0, -.12, -.06], -.62, g => {
    const pts = [];
    for (let i = 0; i <= 88; i++) pts.push(new T.Vector2(.24 + i / 88 * .26, .006 + Math.abs(Math.sin(i / 88 * Math.PI * 11)) * .009));
    const cobre = fis({ color: '#c8763a', metalness: 1, roughness: .28, side: T.DoubleSide });
    g.add(malha(new T.LatheGeometry(pts, 72).rotateX(Math.PI / 2), cobre));
    g.add(malha(cilindro(.53, .008, 64), fis({ color: '#1b1e28', roughness: .7 })));
  });

  /* TAMPA traseira com o conjunto de câmeras */
  peca('tampa', 'Tampa traseira', [0, 0, -P / 2 + .004], -1.2, g => {
    const vidroTras = fis({ color: modelo.cor, roughness: modelo.brilho ?? .32, metalness: .35, clearcoat: .7, clearcoatRoughness: .25 });
    g.add(malha(placa(L - .05, A - .05, raio - .025, .03, .01), vidroTras));
    const m = metal(), pr = fis({ color: '#05060b', roughness: .18, clearcoat: 1 });
    const vd = fis({ color: '#1a2a7a', roughness: .03, metalness: .3, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.7 });
    const luz = fis({ color: '#fff3d0', roughness: .4, emissive: '#6b5a2a', emissiveIntensity: .4 });
    const por = (r, x, y, z = -.015) => { const o = lente(r, m, pr, vd); o.position.set(x, y, z); g.add(o); };

    if (modelo.camera === 'quadrada') {
      g.add(malha(placa(.8, .8, .22, .06, .02), fis({ color: modelo.cor, roughness: .16, metalness: .4, clearcoat: 1 }), .29, 1.09, -.03));
      por(.165, .47, 1.28, -.055); por(.165, .47, .9, -.055); por(.165, .12, 1.09, -.055);
      g.add(malha(cilindro(.05, .02), luz, .12, 1.36, -.056));
      g.add(malha(cilindro(.05, .02), pr, .12, .82, -.056));
    } else if (modelo.camera === 'vertical') {
      por(.15, .46, 1.22); por(.15, .46, .83); por(.15, .46, .44);
      por(.08, .16, .83);
      g.add(malha(cilindro(.05, .02), luz, .16, 1.22, -.015));
    } else {
      g.add(malha(cilindro(.58, .07, 80), m, 0, .87, -.03));
      g.add(malha(cilindro(.545, .074, 80), pr, 0, .87, -.033));
      g.add(malha(new T.TorusGeometry(.5, .008, 8, 90), fis({ color: '#d8a657', metalness: 1, roughness: .25 }), 0, .87, -.071));
      [[.2, 1.07], [-.2, 1.07], [.2, .67], [-.2, .67]].forEach(([x, y]) => por(.15, x, y, -.05));
      g.add(malha(cilindro(.035, .02), luz, 0, .87, -.066));
    }
  });

  /* TELA: vidro da frente com a imagem acesa */
  let pintar;
  peca('tela', 'Tela', [0, 0, P / 2 - .012], 1.6, g => {
    g.add(malha(placa(L - .05, A - .05, raio - .025, .034, .012), fis({ color: '#05060b', roughness: .1, clearcoat: 1 })));
    const tex = imagem(620, 1300, (c, l, a) => desenharTela(c, l, a, modelo, { modo: 'inicio' }));
    pintar = op => { desenharTela(tex.ctx, 620, 1300, modelo, op); tex.t.needsUpdate = true; };
    g.add(malha(face(L - .13, A - .13, raio - .065), new T.MeshPhysicalMaterial({
      color: '#000', emissive: '#fff', emissiveMap: tex.t, emissiveIntensity: 1, roughness: .16, clearcoat: .7, clearcoatRoughness: .04, envMapIntensity: .06, toneMapped: false
    }), 0, 0, .0178));
    // Costas do painel: chapa de metal e cabo flexível
    g.add(malha(placa(L - .2, A - .24, .1, .008, .002), fis({ color: '#596074', metalness: .9, roughness: .45 }), 0, 0, -.019));
    g.add(malha(placa(.3, .4, .02, .008, .002), fis({ color: '#b87333', metalness: .5, roughness: .5 }), .2, -.9, -.026));
  });

  // Ordem de montagem: de dentro para fora, terminando na tela
  ['aro', 'bobina', 'bateria', 'placa', 'camera', 'som', 'conector', 'tampa', 'tela'].forEach((id, i, l) => {
    pecas.find(p => p.id === id).ordem = i / (l.length - 1);
  });

  return { grupo, pecas, tela: pintar, modelo };
}
