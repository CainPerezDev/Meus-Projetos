# Portfólio DEV PEREZ

Página que mostra os projetos como um filme 3D: um toque acende a luz roxa e a rolagem avança a história.

## Abrir no computador

```
npm install
npm run dev
```

Outros comandos: `npm test` roda os testes, `npm run build` gera a versão para publicar na pasta `dist`.

## Onde mexer

| Quero mudar | Arquivo |
|---|---|
| WhatsApp, foto, textos, etapas, endereço do site | `src/config/site.ts` |
| Projetos: nome, texto, link, cores, ordem | `src/config/projetos.ts` |
| Imagem de cada tela | `public/capturas/` (mesmo nome do projeto, `.webp`) |
| Tamanho, posição e giro dos objetos 3D | `src/three/objetos/index.ts` |
| Cores, letras e espaços da página | `src/ui/estilos.css` |
| Cor e brilho da esfera | `src/three/luz.ts` |
| Tempo do nome na abertura; quando a luz vira contorno e racha | `src/domain/filme.ts` |
| Tempo até a esfera se irritar | `src/domain/humor.ts` |
| Volume e sons | `src/ui/som.ts` (volume geral: 0.45) |
| Raios do fundo | `src/three/raios.ts` |
| Ritmo do filme: quando monta, quebra e salta | `src/domain/filme.ts` |
| Imagem que aparece ao enviar o link | `public/compartilhar.jpg` (1200 x 630) |

## Colocar um projeto novo

1. Salve a captura em `public/capturas/nome.webp`, na proporção 16 por 10.
2. Em `src/config/projetos.ts`, acrescente o nome em `ProjetoId` e copie um bloco da lista.
3. Em `src/three/objetos/index.ts`, acrescente o objeto 3D dele. O computador avisa se faltar.
4. O filme se estica sozinho para o novo projeto. Os testes contam seis: ajuste os números em `testes/filme.test.ts`.

## Quando o filme não aparece

Quem usa movimento reduzido no aparelho, não tem 3D no navegador ou toca em "Ver sem animação" recebe a mesma página, com os mesmos textos e links, sem o filme.
