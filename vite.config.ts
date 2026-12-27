import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Two real HTML pages instead of a client router: the library never loads three.js,
// and both URLs work on any static host with no rewrite rules.
export default defineConfig({
  base: './',
  appType: 'mpa',
  plugins: [react()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: { rollupOptions: { input: ['index.html', 'library.html'] } },
})
