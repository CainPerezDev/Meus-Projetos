(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))t(e);new MutationObserver(e=>{for(let n of e)if(n.type===`childList`)for(let e of n.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&t(e)}).observe(document,{childList:!0,subtree:!0});function t(e){var t;if(e.ep)return;e.ep=!0;let n=(t={},e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t);fetch(e.href,n).catch(()=>{})}})();var e={nome:`DEV PEREZ`,whatsapp:`5567999560079`,endereco:`https://cainperezdev.github.io/Meus-Projetos/`,foto:null,titulo:`Sites que convertem visitas em clientes para você!`,apresentacao:`Crio cada página com estratégia de conversão, para sua empresa aproveitar todo o potencial das campanhas de anúncios. Do visual aos formulários, tudo é pensado para o seu negócio.`,sobre:[`Sou o DEV PEREZ, desenvolvedor front-end. Crio o visual, o 3D e a parte que transforma visita em conversa no WhatsApp.`,`Também cuido de anúncios, então penso na página inteira: de onde a pessoa vem, o que ela precisa entender e onde ela toca para falar com você.`],etapas:[{titulo:`Conversa`,texto:`Você me conta o que vende, para quem, e o que mais perguntam antes de comprar.`},{titulo:`Desenho`,texto:`Mostro como a página vai ficar e o que o visitante vai poder fazer nela. Você aprova antes de eu construir.`},{titulo:`Construção`,texto:`Monto a página e o 3D. Você acompanha pelo celular e pede ajustes no caminho.`},{titulo:`No ar`,texto:`Publico, testo os botões com você e entrego o link pronto para divulgar.`}],ramos:[`Restaurante ou delivery`,`Loja`,`Beleza e estética`,`Serviços`,`Energia solar`,`Outro`],necessidades:[`Site novo`,`Refazer meu site`,`Página para anúncio`,`Ajuda para decidir`]},t=(e,t)=>`https://wa.me/${e}?text=${encodeURIComponent(t)}`,n=[{id:`chapa`,nome:`Chapa Dourada`,ramo:`Lanchonete com delivery`,conceito:!0,problema:`Foto no cardápio não mostra o lanche sem cebola e com bacon em dobro.`,solucao:`O cliente monta o lanche em 3D, camada por camada, e o preço acompanha. O frete sai pelo CEP e o pedido chega pronto no WhatsApp.`,url:`https://cainperezdev.github.io/LP-Lanchonete/`,captura:`./capturas/chapa.webp`,cores:{fundo:`#12402f`,destaque:`#f5b82e`,texto:`#fbfdf4`}},{id:`segenergy`,nome:`SegEnergy`,ramo:`Energia solar`,conceito:!1,problema:`Antes de falar com um vendedor, a pessoa quer saber quanto vai economizar.`,solucao:`Ela informa o valor da conta de luz e vê quantas placas precisa e em quanto tempo o sistema se paga. Enquanto rola, a casa em 3D atravessa um dia inteiro.`,url:`https://cainperezdev.github.io/LP-SegEnergy/`,captura:`./capturas/segenergy.webp`,cores:{fundo:`#0b1626`,destaque:`#ffc24b`,texto:`#eaf1f1`}},{id:`carga`,nome:`CARGA`,ramo:`Loja de suplementos`,conceito:!0,problema:`Numa lista de produtos, todo pote de whey parece igual.`,solucao:`O pote vira o palco: a pessoa troca o sabor, os ingredientes voam, e o pedido sai da sacola direto para o WhatsApp.`,url:`https://cainperezdev.github.io/LP-Academia/`,captura:`./capturas/carga.webp`,cores:{fundo:`#5c0710`,destaque:`#ffd27a`,texto:`#fff5f2`}},{id:`cellexpress`,nome:`CellExpress`,ramo:`Celulares e assistência técnica`,conceito:!1,problema:`Quem quer comprar no boleto ou consertar a tela prefere perguntar antes de ir até a loja.`,solucao:`O celular se desmonta na tela, peça por peça. O cliente escolhe as parcelas ou conta o defeito, e a mensagem já sai escrita.`,url:`https://cainperezdev.github.io/LP-CellExpress/`,captura:`./capturas/cellexpress.webp`,cores:{fundo:`#0a1f48`,destaque:`#1be1ff`,texto:`#f1fbff`}},{id:`carina`,nome:`Espaço Carina`,ramo:`Depilação com cera marroquina`,conceito:!1,problema:`Quem nunca fez quer conhecer o lugar e entender o cuidado antes de marcar.`,solucao:`A página apresenta o espaço e a cera marroquina. Em três passos, a pessoa escolhe o cuidado, o melhor dia e envia tudo pelo WhatsApp.`,url:`https://cainperezdev.github.io/LP-EspacoCarina/`,captura:`./capturas/carina.webp`,cores:{fundo:`#f3dccf`,destaque:`#43523c`,texto:`#2f3b2a`}},{id:`contabilidade`,nome:`LP Contabilidade`,ramo:`Contabilidade digital`,conceito:!1,problema:`Imposto e regime tributário assustam quem só quer tocar o próprio negócio.`,solucao:`Os serviços aparecem em linguagem simples, separados por tipo de cliente, com as dúvidas respondidas e o contador a um toque.`,url:null,captura:`./capturas/contabilidade.webp`,cores:{fundo:`#0a1b30`,destaque:`#dec484`,texto:`#f8fafc`}}],r=e=>e.replace(/[&<>"]/g,e=>({"&":`&amp;`,"<":`&lt;`,">":`&gt;`,'"':`&quot;`})[e]),i=(e,t,n)=>`<a class="${n}" href="${r(e)}" target="_blank" rel="noopener">${t}</a>`,a=(e,t)=>`
  <article class="projeto" id="projeto-${e.id}" data-parada="${t+1}" style="--fundo:${e.cores.fundo};--destaque:${e.cores.destaque};--texto:${e.cores.texto}">
    <div class="projeto__texto">
      <h3>${r(e.nome)}</h3>
      <p class="projeto__ramo">${r(e.ramo)}${e.conceito?` <span class="etiqueta">Projeto conceito</span>`:``}</p>
      <p class="projeto__problema">${r(e.problema)}</p>
      <p>${r(e.solucao)}</p>
      <div class="acoes">
        <button class="botao" type="button" data-entrar="${e.id}">${e.url?`Entrar no site`:`Ver prévia`}<span class="so-leitor"> ${r(e.nome)}</span></button>
        ${e.url?i(e.url,`Abrir em outra aba<span class="so-leitor"> o site ${r(e.nome)}</span>`,`botao botao--linha`):``}
      </div>
    </div>
    <div class="projeto__palco">
      <img class="projeto__tela" src="${e.captura}" alt="Tela inicial do site ${r(e.nome)}" width="1440" height="900" loading="lazy">
    </div>
  </article>`,o=(e,t,n)=>`
  <fieldset>
    <legend>${t}</legend>
    <div class="opcoes">${n.map(t=>`<label><input type="radio" name="${e}" value="${r(t)}"><span>${r(t)}</span></label>`).join(``)}</div>
  </fieldset>`,s=()=>n.find(e=>`#projeto/${e.id}`===location.hash)??null,c=`modulepreload`,l={},u={},d=function(e,t,n){if(t in e)return e[t];let r=n();if(!r){e[t]=void 0;return}let i=r.then(()=>{e[t]=void 0},n=>{throw delete e[t],n});return e[t]=i,i},f=function(e,t,n){let r=Promise.resolve();if(t&&t.length>0){let e,i=document.querySelector(`meta[property=csp-nonce]`),a=i?.nonce||i?.getAttribute(`nonce`);r=function(e){return Promise.all(e.map(e=>Promise.resolve(e).then(e=>({status:`fulfilled`,value:e}),e=>({status:`rejected`,reason:e}))))}(t.map(t=>{var r;t=function(e,t){return new URL(e,t).href}(t,n);let i=(r=t,import.meta.resolve?new URL(import.meta.resolve(r)):new URL(r,import.meta.url)),o=i.pathname.endsWith(`.css`);return d(l,i.href,()=>{if(e===void 0){e={all:new Set,styles:new Set};let t=document.getElementsByTagName(`link`);for(let n=t.length-1;n>=0;n--){let r=t[n];e.all.add(r.href),r.rel===`stylesheet`&&e.styles.add(r.href)}}let t=o?e.styles:e.all,n=o?u[i.href]:void 0;if(!n&&t.has(i.href))return;let r=document.createElement(`link`);if(r.rel=o?`stylesheet`:c,o||(r.as=`script`),r.crossOrigin=``,r.href=i.href,a&&r.setAttribute(`nonce`,a),n&&delete u[i.href],n?.isConnected?n.replaceWith(r):document.head.appendChild(r),o)return new Promise((e,t)=>{let n=a=>{r.removeEventListener(`load`,n),r.removeEventListener(`error`,n),a.type===`error`?(u[i.href]=r,t(Error(`Unable to preload CSS for ${i}`))):e(a)};r.addEventListener(`load`,n),r.addEventListener(`error`,n)})})}).filter(e=>e!==void 0))}function i(e){let t=new Event(`vite:preloadError`,{cancelable:!0});if(t.payload=e,window.dispatchEvent(t),!t.defaultPrevented)throw e}return r.then(t=>{for(let e of t||[])e.status===`rejected`&&i(e.reason);return e().catch(i)})};(function(s){s.innerHTML=`
  <canvas class="filme" aria-hidden="true"></canvas>
  <div class="tarja tarja--cima" aria-hidden="true"></div><div class="tarja tarja--baixo" aria-hidden="true"></div>
  <div class="escuro">
    <button class="escuro__acender" type="button" disabled><span>Preparando o filme</span></button>
    <p class="escuro__som">Esta página tem som</p>
    <button class="escuro__pular" type="button">Ver sem animação</button>
  </div>
  <p class="avancar" aria-hidden="true"><span>Role para baixo para avançar</span></p>
  <a class="pular" href="#conteudo">Ir para o conteúdo</a>
  <header class="topo">
    <a class="topo__nome" href="#inicio">${r(e.nome)}</a>
    <nav class="topo__menu" aria-label="Seções">
      <a href="#projetos">Projetos</a>
      <a href="#como-trabalho">Como trabalho</a>
      <a href="#sobre">Sobre</a>
    </nav>
    <button class="som" type="button" aria-pressed="true" aria-label="Som" title="Ligar ou desligar o som"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z" fill="currentColor"/><path class="som__ondas" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/><path class="som__x" d="m16 9.5 5 5m0-5-5 5"/></svg></button>
    ${i(t(e.whatsapp,`Olá! Vi seus projetos e quero conversar sobre um site.`),`WhatsApp`,`botao botao--topo`)}
  </header><main id="conteudo">
  <section class="abertura" id="inicio" data-parada="0">
    <div class="leque" aria-hidden="true">
      ${n.map((e,t)=>`<img class="leque__tela" style="--i:${t}" src="${e.captura}" alt="" width="1440" height="900">`).join(``)}
    </div>
    <div class="abertura__texto">
      <h1 tabindex="-1">${r(e.titulo)}</h1>
      <p>${r(e.apresentacao)}</p>
      <div class="acoes">
        <a class="botao" href="#projetos">Ver os projetos</a>
        <a class="botao botao--linha" href="#fechamento">Quero um site</a>
      </div>
    </div>
  </section>
    <section id="projetos" aria-labelledby="titulo-projetos"><h2 class="so-leitor" id="titulo-projetos">Projetos</h2>${n.map(a).join(``)}</section>
    
  <section class="etapas" id="como-trabalho" data-parada="${n.length+1}">
    <h2>Da conversa ao site no ar</h2>
    <ol>${e.etapas.map(e=>`<li><h3>${r(e.titulo)}</h3><p>${r(e.texto)}</p></li>`).join(``)}</ol>
  </section>
  <section class="sobre${e.foto?` sobre--foto`:``}" id="sobre">
    ${e.foto?`<img src="${r(e.foto)}" alt="${r(e.nome)}" loading="lazy">`:``}
    <h2>Quem faz</h2>
    <div>${e.sobre.map(e=>`<p>${r(e)}</p>`).join(``)}</div>
  </section>
  <section class="fechamento" id="fechamento">
    <h2>Me conte o que você precisa</h2>
    <form novalidate>
      <div class="campos">
        <div class="campo">
          <label for="nome">Seu nome</label>
          <input id="nome" name="nome" type="text" autocomplete="name" maxlength="80">
        </div>
        ${o(`ramo`,`Qual é o seu ramo?`,e.ramos)}
        ${o(`necessidade`,`O que você precisa?`,e.necessidades)}
      </div>
      <div class="envio">
        <p class="envio__titulo">Sua mensagem</p>
        <p class="previa" data-previa></p>
        <button class="botao" type="submit">Abrir no WhatsApp</button>
        <p class="envio__nota">Você confere a mensagem e envia por lá. Nada fica guardado nesta página.</p>
      </div>
    </form>
  </section>
  <footer class="rodape"><p>${r(e.nome)}</p><a href="#inicio">Voltar ao início</a></footer></main>
  <div class="visita" role="dialog" aria-modal="true" hidden>
    <div class="visita__barra">
      <button class="botao botao--linha visita__voltar" type="button">Voltar</button>
      <p class="visita__nome"></p>
      <a class="visita__fora" target="_blank" rel="noopener">Abrir em outra aba</a>
      <a class="botao visita__quero" target="_blank" rel="noopener">Quero um assim</a>
    </div>
    <div class="visita__palco"></div>
  </div>`})(document.querySelector(`#app`)),function(n){let r=()=>{let e=new FormData(n),t=t=>String(e.get(t)??``).trim();return(e=>[`Olá!`,e.nome&&`Meu nome é ${e.nome}.`,e.ramo&&`Tenho um negócio no ramo: ${e.ramo}.`,e.necessidade?`Preciso de: ${e.necessidade}.`:`Quero conversar sobre um site.`].filter(Boolean).join(` `))({nome:t(`nome`),ramo:t(`ramo`),necessidade:t(`necessidade`)})},i=()=>{n.querySelector(`[data-previa]`).textContent=r()};n.addEventListener(`input`,i),n.addEventListener(`submit`,n=>{n.preventDefault(),window.open(t(e.whatsapp,r()),`_blank`,`noopener`)}),i()}(document.querySelector(`form`)),history.scrollRestoration=`manual`;var p=()=>document.documentElement.classList.add(`simples`),m=function(e){return!e.webgl||e.reduzirMovimento?`sem3d`:e.largura<768||(e.memoriaGb??8)<=4||(e.nucleos??8)<=4?`leve`:`completa`}({webgl:(()=>{try{let e=document.createElement(`canvas`).getContext(`webgl2`);return e?.getExtension(`WEBGL_lose_context`)?.loseContext(),!!e}catch{return!1}})(),reduzirMovimento:matchMedia(`(prefers-reduced-motion: reduce)`).matches,memoriaGb:navigator.deviceMemory,nucleos:navigator.hardwareConcurrency,largura:innerWidth}),h=null,g=(async()=>{if(m===`sem3d`)return p();try{let{iniciarSessao:e}=await f(async()=>{let{iniciarSessao:e}=await import(`./sessao-B_FPKGyw.js`);return{iniciarSessao:e}},[],import.meta.url);h=await e(m===`completa`,p)}catch(e){console.warn(`Filme indisponível, mostrando a página simples.`,e),document.documentElement.classList.remove(`com-filme`,`apagado`),p()}})();{let n={aoAbrir:async e=>{await g,s()?.id===e&&await h?.aoAbrir(e)},aoFechar:async e=>h?.aoFechar(e)},r=document.querySelector(`.visita`),i=[document.querySelector(`main`),...document.querySelectorAll(`.topo, .pular`)],a=r.querySelector(`.visita__nome`),o=r.querySelector(`.visita__palco`),c=r.querySelector(`.visita__fora`),l=r.querySelector(`.visita__quero`),u=r.querySelector(`.visita__voltar`),d=null,f=Promise.resolve(),p=e=>{document.documentElement.classList.toggle(`travado`,e);for(let t of i)t.inert=e},m=(e,t)=>Promise.race([e.catch(e=>console.warn(`A transição falhou.`,e)),new Promise(e=>setTimeout(e,t))]),_=async(i=!1)=>{let f=s();if((f?.id??null)===d)return;if(d){let e=d;d=null,r.classList.remove(`visita--aberta`),await m(n.aoFechar(e),1500),r.hidden=!0,o.replaceChildren(),p(!1),document.querySelector(`[data-entrar="${e}"]`)?.focus({preventScroll:!0})}if(!f)return;if(d=f.id,p(!0),a.textContent=f.nome,f.conceito){let e=document.createElement(`span`);e.className=`etiqueta`,e.textContent=`Projeto conceito`,a.append(` `,e)}r.setAttribute(`aria-label`,`Site ${f.nome}`),l.href=t(e.whatsapp,`Olá! Vi o projeto ${f.nome} e quero conversar sobre um site assim.`),c.hidden=!f.url,f.url&&(c.href=f.url);let h=new Image;if(h.src=f.captura,h.alt=f.url?``:`Tela inicial do site ${f.nome}`,o.replaceChildren(h),f.url){let e=document.createElement(`iframe`);e.title=`Site ${f.nome}`,e.src=f.url,e.addEventListener(`load`,()=>setTimeout(()=>e.classList.add(`pronto`),500)),o.append(e)}else{let e=document.createElement(`p`);e.className=`visita__aviso`,e.textContent=`Prévia em imagem. Este site ainda não está no ar.`,o.append(e)}let g=m(n.aoAbrir(f.id),3500);i||await g,r.hidden=!1,r.offsetWidth,r.classList.add(`visita--aberta`),u.focus({preventScroll:!0})},v=()=>{f=f.then(()=>_())},y=e=>{let t=e.target.closest(`[data-entrar]`);t&&!d&&(history.pushState(null,``,`#projeto/${t.dataset.entrar}`),v())},b=()=>{history.replaceState(null,``,location.pathname+location.search),v()};document.addEventListener(`click`,y),u.addEventListener(`click`,b),addEventListener(`keydown`,e=>{e.key===`Escape`&&d&&b()}),addEventListener(`popstate`,v),s()&&(f=_(!0))}export{e as i,s as n,n as r,f as t};