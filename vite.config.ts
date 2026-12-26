import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { licences } from './build/licences.ts'
import { serviceWorker } from './build/service-worker.ts'
import { startPictures } from './build/start-pictures.ts'

export default defineConfig({
  plugins: [react(), startPictures(), licences(), serviceWorker()],
  // Small files inlined as data: would need a hole in the security policy.
  build: { target: ['es2022', 'safari16', 'chrome109'], assetsInlineLimit: 0, modulePreload: { polyfill: false } },
})
