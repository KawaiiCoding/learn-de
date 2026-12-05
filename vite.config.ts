import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import basicSsl from '@vitejs/plugin-basic-ssl'

/** Writes sw.js with the list of built files, so the whole app can be saved on the device for offline use. */
function serviceWorker(): Plugin {
  return {
    name: 'angekommen-service-worker',
    apply: 'build',
    generateBundle(_, bundle) {
      const built = Object.keys(bundle).filter(f => f.startsWith('assets/'))
      const assets = ['index.html', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable.png', 'apple-touch-icon.png', 'audio/manifest.json', ...built]
      // The version changes whenever the app or the list of audio clips changes.
      const version = createHash('sha1')
        .update(built.join('|'))
        .update(readFileSync('public/audio/manifest.json'))
        .update(readFileSync('index.html'))
        .digest('hex')
        .slice(0, 10)
      const source = readFileSync('src/sw.js', 'utf8').replaceAll('__ASSETS__', JSON.stringify(assets)).replaceAll('__VERSION__', version)
      this.emitFile({ type: 'asset', fileName: 'sw.js', source })
    },
  }
}

// `npm run phone` serves over HTTPS: iPhone Safari only allows the microphone on secure pages.
export default defineConfig({ base: './', plugins: [react(), serviceWorker(), process.env.HTTPS ? basicSsl() : null] })
