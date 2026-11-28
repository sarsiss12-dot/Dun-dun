import { defineConfig } from 'vite'
export default defineConfig({
  build: {
    outDir: 'dist/client',
    rollupOptions: { output: { manualChunks: id => id.includes('/node_modules/three/') ? 'three' : undefined } },
    chunkSizeWarningLimit: 600
  },
  server: { proxy: {
    '/ws': { target: 'ws://localhost:3000', ws: true },
    '/api': 'http://localhost:3000',
    '/health': 'http://localhost:3000'
  } }
})
