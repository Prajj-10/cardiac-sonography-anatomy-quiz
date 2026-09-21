import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        // One JS file crossed the 500 kB advisory threshold once the machine
        // consoles were added — not a bug, but splitting real vendor code
        // (React) away from app code means a repeat visit only needs to
        // redownload the chunk that actually changed, and the two pieces are
        // small enough that the warning stops firing on its own.
        codeSplitting: {
          groups: [{ name: 'vendor', test: /node_modules/ }],
        },
      },
    },
  },
})