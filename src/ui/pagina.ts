import { PROJETOS, type Projeto } from '../config/projetos'
import { SITE } from '../config/site'
import { linkWhatsapp } from '../domain/mensagem'

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
const externo = (url: string, texto: string, classe: string) =>
  `<a class="${classe}" href="${esc(url)}" target="_blank" rel="noopener">${texto}</a>`
const zap = () => linkWhatsapp(SITE.whatsapp, 'Olá! Vi seus projetos e quero conversar sobre um site.')

const topo = () => `
  <a class="pular" href="#conteudo">Ir para o conteúdo</a>
  <header class="topo">
    <a class="topo__nome" href="#inicio">${esc(SITE.nome)}</a>
    <nav class="topo__menu" aria-label="Seções">
      <a href="#projetos">Projetos</a>
      <a href="#como-trabalho">Como trabalho</a>
      <a href="#sobre">Sobre</a>
    </nav>
    <button class="som" type="button" aria-pressed="true" aria-label="Som" title="Ligar ou desligar o som"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z" fill="currentColor"/><path class="som__ondas" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/><path class="som__x" d="m16 9.5 5 5m0-5-5 5"/></svg></button>
    ${externo(zap(), 'WhatsApp', 'botao botao--topo')}
  </header>`

const abertura = () => `
  <section class="abertura" id="inicio" data-parada="0">
    <div class="leque" aria-hidden="true">
      ${PROJETOS.map((p, i) => `<img class="leque__tela" style="--i:${i}" src="${p.captura}" alt="" width="1440" height="900">`).join('')}
    </div>
    <div class="abertura__texto">
      <h1 tabindex="-1">${esc(SITE.titulo)}</h1>
      <p>${esc(SITE.apresentacao)}</p>
      <div class="acoes">
        <a class="botao" href="#projetos">Ver os projetos</a>
        <a class="botao botao--linha" href="#fechamento">Quero um site</a>
      </div>
    </div>
  </section>`

const projeto = (p: Projeto, i: number) => `
  <article class="projeto" id="projeto-${p.id}" data-parada="${i + 1}" style="--fundo:${p.cores.fundo};--destaque:${p.cores.destaque};--texto:${p.cores.texto}">
    <div class="projeto__texto">
      <h3>${esc(p.nome)}</h3>
      <p class="projeto__ramo">${esc(p.ramo)}${p.conceito ? ' <span class="etiqueta">Projeto conceito</span>' : ''}</p>
      <p class="projeto__problema">${esc(p.problema)}</p>
      <p>${esc(p.solucao)}</p>
      <div class="acoes">
        <button class="botao" type="button" data-entrar="${p.id}">${p.url ? 'Entrar no site' : 'Ver prévia'}<span class="so-leitor"> ${esc(p.nome)}</span></button>
        ${p.url ? externo(p.url, `Abrir em outra aba<span class="so-leitor"> o site ${esc(p.nome)}</span>`, 'botao botao--linha') : ''}
      </div>
    </div>
    <div class="projeto__palco">
      <img class="projeto__tela" src="${p.captura}" alt="Tela inicial do site ${esc(p.nome)}" width="1440" height="900" loading="lazy">
    </div>
  </article>`

const etapas = () => `
  <section class="etapas" id="como-trabalho" data-parada="${PROJETOS.length + 1}">
    <h2>Da conversa ao site no ar</h2>
    <ol>${SITE.etapas.map((e) => `<li><h3>${esc(e.titulo)}</h3><p>${esc(e.texto)}</p></li>`).join('')}</ol>
  </section>`

const sobre = () => `
  <section class="sobre${SITE.foto ? ' sobre--foto' : ''}" id="sobre">
    ${SITE.foto ? `<img src="${esc(SITE.foto)}" alt="${esc(SITE.nome)}" loading="lazy">` : ''}
    <h2>Quem faz</h2>
    <div>${SITE.sobre.map((t) => `<p>${esc(t)}</p>`).join('')}</div>
  </section>`

const opcoes = (nome: string, pergunta: string, lista: string[]) => `
  <fieldset>
    <legend>${pergunta}</legend>
    <div class="opcoes">${lista.map((o) => `<label><input type="radio" name="${nome}" value="${esc(o)}"><span>${esc(o)}</span></label>`).join('')}</div>
  </fieldset>`

const fechamento = () => `
  <section class="fechamento" id="fechamento">
    <h2>Me conte o que você precisa</h2>
    <form novalidate>
      <div class="campos">
        <div class="campo">
          <label for="nome">Seu nome</label>
          <input id="nome" name="nome" type="text" autocomplete="name" maxlength="80">
        </div>
        ${opcoes('ramo', 'Qual é o seu ramo?', SITE.ramos)}
        ${opcoes('necessidade', 'O que você precisa?', SITE.necessidades)}
      </div>
      <div class="envio">
        <p class="envio__titulo">Sua mensagem</p>
        <p class="previa" data-previa></p>
        <button class="botao" type="submit">Abrir no WhatsApp</button>
        <p class="envio__nota">Você confere a mensagem e envia por lá. Nada fica guardado nesta página.</p>
      </div>
    </form>
  </section>
  <footer class="rodape"><p>${esc(SITE.nome)}</p><a href="#inicio">Voltar ao início</a></footer>`

const filme = () => `
  <canvas class="filme" aria-hidden="true"></canvas>
  <div class="tarja tarja--cima" aria-hidden="true"></div><div class="tarja tarja--baixo" aria-hidden="true"></div>
  <div class="escuro">
    <button class="escuro__acender" type="button" disabled><span>Preparando o filme</span></button>
    <p class="escuro__som">Esta página tem som</p>
    <button class="escuro__pular" type="button">Ver sem animação</button>
  </div>
  <p class="avancar" aria-hidden="true"><span>Role para baixo para avançar</span></p>`

const visita = () => `
  <div class="visita" role="dialog" aria-modal="true" hidden>
    <div class="visita__barra">
      <button class="botao botao--linha visita__voltar" type="button">Voltar</button>
      <p class="visita__nome"></p>
      <a class="visita__fora" target="_blank" rel="noopener">Abrir em outra aba</a>
      <a class="botao visita__quero" target="_blank" rel="noopener">Quero um assim</a>
    </div>
    <div class="visita__palco"></div>
  </div>`

export function montarPagina(raiz: HTMLElement): void {
  raiz.innerHTML = `${filme()}${topo()}<main id="conteudo">${abertura()}
    <section id="projetos" aria-labelledby="titulo-projetos"><h2 class="so-leitor" id="titulo-projetos">Projetos</h2>${PROJETOS.map(projeto).join('')}</section>
    ${etapas()}${sobre()}${fechamento()}</main>${visita()}`
}
