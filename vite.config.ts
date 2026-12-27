import { defineConfig } from 'vite'
import { SITE } from './src/config/site'
import { metasDeCompartilhar } from './src/domain/compartilhar'

export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 900 },
  plugins: [{
    name: 'compartilhar',
    transformIndexHtml(html) {
      const titulo = html.match(/<title>(.*?)<\/title>/)![1], descricao = html.match(/name="description" content="(.*?)"/)![1]
      return html.replace('</head>', () => `  ${metasDeCompartilhar({ titulo, descricao, endereco: SITE.endereco })}\n</head>`)
    },
  }],
})
