import { readdirSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { BODY_MAX, checkReport } from './worker/report.ts'

/** Identifies this build. The app compares it with /version.json, which is
 *  always fetched fresh, to know when a newer version has been deployed. */
const BUILD = { id: Date.now().toString(36), built: new Date().toISOString() }

function buildStamp(): Plugin {
  return {
    name: 'build-stamp',
    apply: 'build',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify(BUILD) })
    },
  }
}

/** Lists every file the app needs to work fully offline, with sizes, as
 *  /offline-manifest.json. "Save everything for offline use" in Settings
 *  downloads this list. Files only used outside the app are left out. */
function offlineManifest(): Plugin {
  const SKIP = /^\/(version\.json|offline-manifest\.json|sw\.js|screenshots\/|index\.html$)/
  let publicDir = ''
  return {
    name: 'offline-manifest',
    apply: 'build',
    enforce: 'post',
    configResolved(config) {
      publicDir = config.publicDir
    },
    generateBundle(_, bundle) {
      const files: { url: string; bytes: number }[] = []
      for (const item of Object.values(bundle)) {
        const bytes = item.type === 'chunk' ? Buffer.byteLength(item.code) : typeof item.source === 'string' ? Buffer.byteLength(item.source) : item.source.byteLength
        files.push({ url: `/${item.fileName}`, bytes })
      }
      const walk = (dir: string) => {
        for (const name of readdirSync(dir)) {
          const full = join(dir, name)
          if (statSync(full).isDirectory()) walk(full)
          else files.push({ url: `/${relative(publicDir, full).split(sep).join('/')}`, bytes: statSync(full).size })
        }
      }
      if (publicDir) walk(publicDir)
      const list = files.filter((f) => !SKIP.test(f.url) && !f.url.endsWith('.map'))
      // The page itself, under the key the service worker uses for it.
      list.unshift({ url: '/', bytes: 4096 })
      this.emitFile({
        type: 'asset',
        fileName: 'offline-manifest.json',
        source: JSON.stringify({ build: BUILD.id, files: list }),
      })
    },
  }
}

/** `npm run dev` has no Worker, so this stands in for POST /api/report: it
 *  applies the same checks and prints the report in the terminal. */
function devReports(): Plugin {
  return {
    name: 'dev-reports',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api/report', (req, res) => {
        let text = ''
        req.on('data', (chunk) => (text += chunk))
        req.on('end', () => {
          const send = (status: number, body: unknown) => {
            res.statusCode = status
            res.setHeader('content-type', 'application/json')
            res.end(JSON.stringify(body))
          }
          if (req.method !== 'POST') return send(405, { error: 'Use POST.' })
          if (text.length > BODY_MAX) return send(413, { error: 'Report too long.' })
          let body: unknown
          try {
            body = JSON.parse(text)
          } catch {
            return send(400, { error: 'Not valid JSON.' })
          }
          const checked = checkReport(body)
          if (!checked.ok) return send(400, { error: checked.error })
          server.config.logger.info(`\n[report] ${JSON.stringify(checked.report, null, 2)}`, { timestamp: true })
          send(201, { ok: true, id: 0 })
        })
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), buildStamp(), offlineManifest(), devReports()],
  define: { __BUILD__: JSON.stringify(BUILD) },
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
