/* ============ Linhas 3D douradas ============ */
/*LINES-START*/
function drawLines(ctx, W, H, t, cam) {
  ctx.clearRect(0, 0, W, H);
  var mobile = W < 760;

  var rows = mobile ? 38 : 64;
  var cols = mobile ? 65 : 130;

  var X = 28, Z = 28, D = 13;
  var dz = Z / rows;

  var f = Math.min(W, H * 1.5) * (mobile ? 1.5 : 0.9);
  var ry = -0.3 + cam.mx * 0.25 + cam.prog * 0.6;
  var rx = 1.05 + cam.my * 0.1;
  var cY = Math.cos(ry), sY = Math.sin(ry), cX = Math.cos(rx), sX = Math.sin(rx);
  var flow = cam.sy * 0.0045 + t * 0.35;

  // Configurações do afundamento com o mouse
  var hasMouse = !mobile && cam.active > 0.005;
  var radius = Math.min(W, H) * 0.22;
  var r2 = radius * radius;
  var maxDepth = 2.0;

  ctx.lineWidth = mobile ? 1.1 : 1.25;
  ctx.lineJoin = 'round';

  for (var i = 0; i < rows; i++) {
    var zr = (i * dz + flow) % Z;
    var zn = zr / Z;
    var z = zr - Z / 2;

    if (z < -D + 2.5) continue;

    var edgeFade = Math.min(1, zn * 6) * Math.min(1, (1 - zn) * 6);
    var near = (Z / 2 - z) / Z;
    var a = edgeFade * (0.24 + 0.48 * Math.max(0, Math.min(1, near)));

    if (a < 0.015) continue;

    var hi = (i % 6 === 0);
    ctx.strokeStyle = hi ? 'rgba(222,196,132,' + Math.min(1, a * 1.45) + ')'
      : 'rgba(201,164,76,' + a + ')';

    ctx.beginPath();
    for (var j = 0; j <= cols; j++) {
      var x = -X + 2 * X * j / cols;
      var wave = Math.sin(x * 0.55 + t * 1.1 + z * 0.5) * 0.9 +
        Math.sin(x * 0.23 - t * 0.8 + z * 0.9) * 0.7;
      var y = wave * 0.85;

      // 1. Projeta primeiro a posição natural do ponto na tela
      var x1 = x * cY + z * sY;
      var z1 = -x * sY + z * cY;
      var y2 = y * cX - z1 * sX;
      var z2 = y * sX + z1 * cX + D;
      if (z2 < 0.5) z2 = 0.5;

      var s = f / z2;
      var px = W / 2 + x1 * s;
      var py = H * (mobile ? 0.42 : 0.56) + y2 * s;

      // 2. Se o mouse estiver ativo na tela, calcula o afundamento 3D no ponto
      if (hasMouse) {
        var dx = px - cam.px;
        var dy = py - cam.py;
        var distSq = dx * dx + dy * dy;

        if (distSq < r2 * 6) {
          var sink = maxDepth * cam.active * Math.exp(-distSq / r2);
          y += sink;

          y2 = y * cX - z1 * sX;
          z2 = y * sX + z1 * cX + D;
          if (z2 < 0.5) z2 = 0.5;
          s = f / z2;
          px = W / 2 + x1 * s;
          py = H * (mobile ? 0.42 : 0.56) + y2 * s;
        }
      }

      if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
}
/*LINES-END*/

(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---- Canvas ---- */
  var canvas = document.getElementById('bg-lines');
  var ctx = canvas.getContext('2d');
  var W = 0, H = 0;

  var cam = { mx: 0, my: 0, prog: 0, sy: 0, px: -9999, py: -9999, active: 0 };
  var tgt = { mx: 0, my: 0, sy: window.scrollY, px: -9999, py: -9999, active: 0 };
  var darkVisible = true;

  /* ---- Referências da Coreografia do Hero ---- */
  var hero = document.getElementById('topo');
  var stageWrap = document.querySelector('.hero .stage');
  var stage = document.getElementById('stage');
  var staggerItems = document.querySelectorAll('.hero .stagger > *');
  var chips = document.querySelectorAll('.hero .chip');
  var stageOffset = { x: 0, y: 0 };
  var heroP = 0;

  /* ---- Referências da Coreografia "Para Quem É" ---- */
  var paraSec = document.getElementById('para-quem');
  var paraSticky = document.querySelector('.para-sticky');
  var paraHead = document.getElementById('para-head');
  var paraTitle = document.getElementById('para-title');
  var paraSub = document.getElementById('para-sub');
  var paraCards = document.querySelectorAll('#para-publicos li');
  var paraTitleFull = paraTitle ? paraTitle.textContent.trim() : '';
  var paraSubFull = paraSub ? paraSub.textContent.trim() : '';
  var paraP = 0;
  var paraLastChars = -1;

  /* ---- Referências da Coreografia "Como Funciona" ---- */
  var comoSec = document.getElementById('como-funciona');
  var comoSticky = document.querySelector('.como-sticky');
  var comoHead = document.getElementById('como-head');
  var comoTitle = document.getElementById('como-title');
  var comoSub = document.getElementById('como-sub');
  var comoSteps = document.querySelectorAll('#como-passos li');
  var titleFull = comoTitle ? comoTitle.textContent.trim() : '';
  var subFull = comoSub ? comoSub.textContent.trim() : '';
  var comoP = 0;
  var lastChars = -1;

  function measureStageCenter() {
    if (!stageWrap || reduce) return;
    stageWrap.style.setProperty('--stx', '0px');
    stageWrap.style.setProperty('--sty', '0px');
    stageWrap.style.setProperty('--sts', '1');
    var rect = stageWrap.getBoundingClientRect();
    var targetCX = rect.left + rect.width / 2;
    var targetCY = rect.top + rect.height / 2;
    var viewCX = window.innerWidth / 2;
    var viewCY = (window.innerHeight + 66) / 2;
    stageOffset.x = viewCX - targetCX;
    stageOffset.y = viewCY - targetCY;
  }

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    measureStageCenter();
    if (reduce) drawLines(ctx, W, H, 0, cam);
  }
  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('load', measureStageCenter);

  if (fine) {
    window.addEventListener('pointermove', function (e) {
      tgt.mx = e.clientX / W - 0.5;
      tgt.my = e.clientY / H - 0.5;
      tgt.px = e.clientX;
      tgt.py = e.clientY;
      tgt.active = 1;
    }, { passive: true });

    document.addEventListener('mouseleave', function () {
      tgt.active = 0;
    });
  }

  if ('IntersectionObserver' in window) {
    var seen = new Set();
    var dio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { en.isIntersecting ? seen.add(en.target) : seen.delete(en.target); });
      darkVisible = seen.size > 0;
    });
    document.querySelectorAll('.escuro').forEach(function (el) { dio.observe(el); });
  }

  /* ---- Loop principal de animação ---- */
  function easeOutCubic(x) {
    return 1 - Math.pow(1 - x, 3);
  }

  if (!reduce) {
    (function loop(ms) {
      var t = ms * 0.00025;
      cam.mx += (tgt.mx - cam.mx) * 0.05;
      cam.my += (tgt.my - cam.my) * 0.05;
      cam.sy += (tgt.sy - cam.sy) * 0.08;

      if (cam.px < -1000 && tgt.px > -1000) {
        cam.px = tgt.px;
        cam.py = tgt.py;
      } else {
        cam.px += (tgt.px - cam.px) * 0.14;
        cam.py += (tgt.py - cam.py) * 0.14;
      }
      cam.active += (tgt.active - cam.active) * 0.08;

      var max = Math.max(1, document.documentElement.scrollHeight - H);
      cam.prog = cam.sy / max;

      if (darkVisible && !document.hidden) drawLines(ctx, W, H, t, cam);

      // Coreografia do Hero baseada no scroll suave (cam.sy)
      if (hero && stageWrap) {
        var travel = Math.max(260, hero.offsetHeight - H);
        var rawP = Math.max(0, Math.min(1, cam.sy / travel));
        heroP += (rawP - heroP) * 0.14;

        var ep = easeOutCubic(heroP);
        var inv = 1 - ep;
        var mobile = W < 760;

        var startScale = mobile ? 1.05 : 1.24;
        var curScale = 1 + (startScale - 1) * inv;
        var curX = stageOffset.x * inv;
        var curY = stageOffset.y * inv;

        stageWrap.style.setProperty('--stx', curX.toFixed(1) + 'px');
        stageWrap.style.setProperty('--sty', curY.toFixed(1) + 'px');
        stageWrap.style.setProperty('--sts', curScale.toFixed(3));

        if (stage) {
          var scrollSpin = inv * -14;
          stage.style.setProperty('--sry', (cam.mx * 26 + scrollSpin).toFixed(2) + 'deg');
          stage.style.setProperty('--srx', (6 - cam.my * 16).toFixed(2) + 'deg');
        }

        var cueO = Math.max(0, 1 - heroP * 5.5);
        hero.style.setProperty('--cue-o', cueO.toFixed(3));

        for (var k = 0; k < staggerItems.length; k++) {
          var start = 0.18 + k * 0.09;
          var span = 0.34;
          var itemP = Math.max(0, Math.min(1, (heroP - start) / span));
          var eItem = easeOutCubic(itemP);

          var el = staggerItems[k];
          el.style.setProperty('--item-o', eItem.toFixed(3));
          el.style.setProperty('--item-y', ((1 - eItem) * 32).toFixed(1) + 'px');
          el.style.setProperty('--item-s', (0.95 + 0.05 * eItem).toFixed(3));
          el.style.setProperty('--item-b', ((1 - eItem) * 6).toFixed(1) + 'px');
        }

        hero.classList.toggle('hero-ready', heroP > 0.45);

        for (var c = 0; c < chips.length; c++) {
          var dir = (c === 1) ? -1 : 1;
          var shiftY = cam.sy * 0.06 * dir;
          chips[c].style.marginTop = shiftY.toFixed(1) + 'px';
        }
      }

      // Coreografia da seção "Para quem é" baseada no scroll suave
      if (paraSec && paraSticky) {
        var rectP = paraSec.getBoundingClientRect();
        var travelP = Math.max(300, paraSec.offsetHeight - H);
        var startLeadP = H * 0.25;
        var rawP2 = Math.max(0, Math.min(1, (startLeadP - rectP.top) / (travelP + startLeadP)));
        paraP += (rawP2 - paraP) * 0.14;

        var wipeP2 = Math.max(0, Math.min(1, paraP / 0.28));
        var eWipe2 = easeOutCubic(wipeP2);
        paraSticky.style.setProperty('--para-wipe-x', ((-1 + eWipe2) * 100).toFixed(2) + '%');

        var typeP2 = Math.max(0, Math.min(1, (paraP - 0.24) / 0.34));
        var totalChars2 = paraTitleFull.length + paraSubFull.length;
        var curChars2 = Math.round(typeP2 * totalChars2);

        if (curChars2 !== paraLastChars) {
          paraLastChars = curChars2;
          var tCount2 = Math.min(paraTitleFull.length, curChars2);
          var sCount2 = Math.max(0, curChars2 - paraTitleFull.length);
          var typingTitle2 = curChars2 > 0 && curChars2 < paraTitleFull.length;
          var typingSub2 = curChars2 >= paraTitleFull.length && curChars2 < totalChars2;

          paraTitle.innerHTML = paraTitleFull.slice(0, tCount2) +
            (typingTitle2 ? '<span class="typing-cursor"></span>' : '');
          paraSub.innerHTML = paraSubFull.slice(0, sCount2) +
            (typingSub2 ? '<span class="typing-cursor"></span>' : '');
        }

        if (paraHead) {
          var barP2 = Math.max(0, Math.min(1, (paraP - 0.26) / 0.16));
          paraHead.style.setProperty('--para-bar-w', (easeOutCubic(barP2) * 56).toFixed(1) + 'px');
        }

        for (var pIdx = 0; pIdx < paraCards.length; pIdx++) {
          var pStart = 0.54 + pIdx * 0.08;
          var pSpan = 0.12;
          var pItem = Math.max(0, Math.min(1, (paraP - pStart) / pSpan));
          var eCard = easeOutCubic(pItem);

          var pLi = paraCards[pIdx];
          pLi.style.setProperty('--card-o', eCard.toFixed(3));
          pLi.style.setProperty('--card-y', ((1 - eCard) * 26).toFixed(1) + 'px');
          pLi.style.setProperty('--card-s', (0.95 + 0.05 * eCard).toFixed(3));
        }
      }

      // Coreografia da seção "Como funciona" baseada no scroll suave
      if (comoSec && comoSticky) {
        var rectC = comoSec.getBoundingClientRect();
        var travelC = Math.max(300, comoSec.offsetHeight - H);
        var startLead = H * 0.25;
        var rawC = Math.max(0, Math.min(1, (startLead - rectC.top) / (travelC + startLead)));
        comoP += (rawC - comoP) * 0.14;

        var wipeP = Math.max(0, Math.min(1, comoP / 0.28));
        var eWipe = easeOutCubic(wipeP);
        comoSticky.style.setProperty('--wipe-x', ((-1 + eWipe) * 100).toFixed(2) + '%');

        var typeP = Math.max(0, Math.min(1, (comoP - 0.24) / 0.34));
        var totalChars = titleFull.length + subFull.length;
        var curChars = Math.round(typeP * totalChars);

        if (curChars !== lastChars) {
          lastChars = curChars;
          var tCount = Math.min(titleFull.length, curChars);
          var sCount = Math.max(0, curChars - titleFull.length);
          var typingTitle = curChars > 0 && curChars < titleFull.length;
          var typingSub = curChars >= titleFull.length && curChars < totalChars;

          comoTitle.innerHTML = titleFull.slice(0, tCount) +
            (typingTitle ? '<span class="typing-cursor"></span>' : '');
          comoSub.innerHTML = subFull.slice(0, sCount) +
            (typingSub ? '<span class="typing-cursor"></span>' : '');
        }

        if (comoHead) {
          var barP = Math.max(0, Math.min(1, (comoP - 0.26) / 0.16));
          comoHead.style.setProperty('--bar-w', (easeOutCubic(barP) * 56).toFixed(1) + 'px');
        }

        for (var sIdx = 0; sIdx < comoSteps.length; sIdx++) {
          var sStart = 0.54 + sIdx * 0.10;
          var sSpan = 0.12;
          var spItem = Math.max(0, Math.min(1, (comoP - sStart) / sSpan));
          var eStep = easeOutCubic(spItem);

          var li = comoSteps[sIdx];
          li.style.setProperty('--step-o', eStep.toFixed(3));
          li.style.setProperty('--step-y', ((1 - eStep) * 26).toFixed(1) + 'px');
          li.style.setProperty('--step-s', (0.95 + 0.05 * eStep).toFixed(3));
          li.classList.toggle('active', spItem > 0.35);

          var lineStart = sStart + 0.06;
          var lineP = Math.max(0, Math.min(1, (comoP - lineStart) / 0.10));
          li.style.setProperty('--line-p', (lineP * 100).toFixed(1) + '%');
        }
      }

      requestAnimationFrame(loop);
    })(0);
  } else if (hero) {
    hero.classList.add('hero-ready');
    staggerItems.forEach(function (el) {
      el.style.setProperty('--item-o', '1');
      el.style.setProperty('--item-y', '0px');
      el.style.setProperty('--item-s', '1');
      el.style.setProperty('--item-b', '0px');
    });
  }

  /* ---- Scroll: header + barra de progresso ---- */
  var hdr = document.querySelector('header');
  var sp = document.querySelector('.sp');
  var ticking = false;
  function onScroll() {
    tgt.sy = window.scrollY;
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var y = window.scrollY;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      hdr.classList.toggle('scrolled', y > 24);
      sp.style.setProperty('--sp', max > 0 ? (y / max).toFixed(4) : 0);
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---- Reveal ao rolar ---- */
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    var rio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); rio.unobserve(en.target); }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
    items.forEach(function (el) { rio.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---- Tilt 3D + luz dourada ---- */
  if (fine && !reduce) {
    document.querySelectorAll('[data-tilt]').forEach(function (el) {
      var max = parseFloat(el.dataset.tilt) || 7;
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width;
        var py = (e.clientY - r.top) / r.height;
        el.style.setProperty('--rx', ((0.5 - py) * max * 2).toFixed(2) + 'deg');
        el.style.setProperty('--ry', ((px - 0.5) * max * 2).toFixed(2) + 'deg');
        el.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
        el.style.setProperty('--my', (py * 100).toFixed(1) + '%');
      });
      el.addEventListener('pointerleave', function () {
        el.style.setProperty('--rx', '0deg');
        el.style.setProperty('--ry', '0deg');
      });
    });
  }

  /* ---- Cards "Para quem é" (luz dourada + expansão com descrição) ---- */
  var publicosDados = {
    mei: {
      kicker: 'Microempreendedor Individual',
      titulo: 'Não corra o risco de perder o CNPJ ou ser desenquadrado sem aviso',
      desc: 'Controlamos seu limite de faturamento anual, emitimos guias, entregamos a declaração anual (DASN) e preparamos sua transição segura para ME caso seu negócio cresça — evitando multas retroativas e bloqueios.',
      whats: 'Olá, sou MEI, vi o site e quero ajuda com a minha contabilidade.'
    },
    servicos: {
      kicker: 'Prestadores de Serviço',
      titulo: 'Pague o menor imposto possível dentro da lei com o Fator R',
      desc: 'Muitos prestadores pagam 15,5% de imposto no Simples Nacional quando poderiam pagar a partir de 6%. Analisamos sua atividade, organizamos pró-labore e notas fiscais para você lucrar mais sem dor de cabeça.',
      whats: 'Olá, sou prestador de serviço, vi o site e quero saber como economizar nos impostos.'
    },
    comercio: {
      kicker: 'Lojas e Comércio em Geral',
      titulo: 'Controle fiscal preciso para não pagar imposto duplicado na venda',
      desc: 'Produtos com substituição tributária e monofásicos exigem classificação fiscal correta. Revisamos suas notas de entrada e saída para evitar que você pague tributos que já foram recolhidos na indústria.',
      whats: 'Olá, tenho um comércio, vi o site e quero organizar minha contabilidade.'
    },
    saude: {
      kicker: 'Médicos, Dentistas e Clínicas',
      titulo: 'Saia da alíquota de 27,5% na Pessoa Física e proteja seus rendimentos',
      desc: 'Atuar apenas no CPF consome quase um terço do seu faturamento com IR e INSS. Estruturamos seu CNPJ médico/odontológico com planejamento tributário, Livro Caixa, DMED e distribuição de lucros isenta.',
      whats: 'Olá, atuo na área da saúde, vi o site e quero orientação tributária com o contador.'
    },
    abrir: {
      kicker: 'Abertura de Empresa',
      titulo: 'Comece com o CNPJ certo desde o primeiro dia, sem burocracia',
      desc: 'Escolher o CNAE ou o regime errado na abertura gera impostos desnecessários e travas para emitir nota. Fazemos todo o registro digital em Dourados e orientamos cada passo antes mesmo de você faturar.',
      whats: 'Olá, quero abrir minha empresa, vi o site e gostaria de falar com o contador.'
    }
  };

  var pubBtns = document.querySelectorAll('.mini[data-publico]');
  var pubDrawer = document.getElementById('publico-drawer');
  var pubCard = document.getElementById('publico-card');
  var pubKicker = document.getElementById('pub-kicker');
  var pubTitulo = document.getElementById('pub-titulo');
  var pubDesc = document.getElementById('pub-desc');
  var pubCta = document.getElementById('pub-cta');
  var pubFechar = document.getElementById('pub-fechar');
  var pubAtivo = null;

  function rastrearLuzDourada(el) {
    if (!fine) return;
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left).toFixed(1) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top).toFixed(1) + 'px');
    });
  }

  pubBtns.forEach(rastrearLuzDourada);
  if (pubCard) rastrearLuzDourada(pubCard);

  function fecharPublico() {
    pubAtivo = null;
    pubBtns.forEach(function (b) {
      b.classList.remove('active');
      b.setAttribute('aria-expanded', 'false');
    });
    if (pubDrawer) pubDrawer.classList.remove('open');
  }

  pubBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var chave = btn.dataset.publico;
      if (pubAtivo === chave) {
        fecharPublico();
        return;
      }
      var info = publicosDados[chave];
      if (!info || !pubDrawer) return;

      pubAtivo = chave;
      pubBtns.forEach(function (b) {
        var ativo = b === btn;
        b.classList.toggle('active', ativo);
        b.setAttribute('aria-expanded', ativo ? 'true' : 'false');
      });

      pubKicker.textContent = info.kicker;
      pubTitulo.textContent = info.titulo;
      pubDesc.textContent = info.desc;
      pubCta.href = 'https://wa.me/5567992344861?text=' + encodeURIComponent(info.whats);

      pubDrawer.classList.add('open');
    });
  });

  if (pubFechar) {
    pubFechar.addEventListener('click', fecharPublico);
  }

  /* ---- FAQ ---- */
  document.querySelectorAll('.faq-q').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var item = btn.closest('.faq-item');
      var open = !item.classList.contains('open');
      document.querySelectorAll('.faq-item.open').forEach(function (o) {
        o.classList.remove('open');
        o.querySelector('.faq-q').setAttribute('aria-expanded', 'false');
      });
      if (open) { item.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); }
    });
  });
})();