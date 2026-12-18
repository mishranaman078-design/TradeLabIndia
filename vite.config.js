import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Two ways to build:
//  - normal (npm run build): ONE self-contained dist/index.html you can double-click or drag onto Netlify.
//  - on Vercel (it sets VERCEL=1): a regular multi-file build, which loads faster because the browser can
//    download, cache and parse the script, styles and fonts separately.
const onVercel = !!process.env.VERCEL

export default defineConfig({
  base: './',
  plugins: onVercel ? [react()] : [react(), viteSingleFile()],
  build: onVercel ? { rollupOptions: { output: { manualChunks: { react: ['react', 'react-dom'] } } } } : { assetsInlineLimit: 100000000 },
})
