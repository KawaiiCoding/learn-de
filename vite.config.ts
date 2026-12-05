import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import basicSsl from '@vitejs/plugin-basic-ssl'

// `npm run phone` serves over HTTPS: iPhone Safari only allows the microphone on secure pages.
export default defineConfig({ base: './', plugins: [react(), process.env.HTTPS ? basicSsl() : null] })
