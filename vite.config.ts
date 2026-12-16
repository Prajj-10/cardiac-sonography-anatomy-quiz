import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // three.js is ~665 kB minified and cannot usefully be split further. It is
    // only fetched when the 3D heart screen opens, so it costs the home page
    // nothing; the limit is raised just past it so a genuinely oversized
    // *eagerly loaded* chunk would still trip the warning.
    chunkSizeWarningLimit: 700,
    rolldownOptions: {
      output: {
        // Split along what changes together and what loads together, so a
        // repeat visit only re-downloads the chunk that changed:
        //
        //  - three: three.js and its loaders, only ever imported by the lazy 3D
        //    heart screen. It must outrank `vendor`, or the catch-all below
        //    sweeps it into a chunk every page loads.
        //  - scans: the imported CAMUS views — hundreds of KB of traced
        //    outlines that almost never change.
        //  - vendor: React.
        codeSplitting: {
          groups: [
            { name: 'three', test: /node_modules[\\/]three[\\/]/, priority: 30 },
            { name: 'scans', test: /src[\\/]data[\\/]scans[\\/]/, priority: 20 },
            { name: 'vendor', test: /node_modules/, priority: 10 },
          ],
        },
      },
    },
  },
})
