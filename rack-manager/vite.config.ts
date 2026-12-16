import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'
import type { Plugin } from 'vite'
// @ts-expect-error -- plain JS module, shared with the production server
import { createApiHandler } from '../server/index.mjs'

// Server-side secrets for dev (STEAM_API_KEY, RACK_SVG_MODEL) come from rack-manager/.env, which is
// gitignored. Vite's own .env handling only exposes VITE_ variables to the browser bundle.
try {
  process.loadEnvFile(path.resolve(__dirname, '.env'))
} catch {
  // no .env file
}

// Dev serves the same /api routes as production (server/index.mjs), from a local data file.
function apiPlugin(): Plugin {
  const api = createApiHandler({
    dataFile: path.resolve(__dirname, 'data/rack-data.json'),
    seedFile: path.resolve(__dirname, 'src/data/initial-data.json'),
  })
  return {
    name: 'rack-manager-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        // Connect has already matched the full path, so req.url is what the handler expects.
        if (!(await api(req, res))) next()
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [tailwindcss(), react(), apiPlugin()],
  server: {
    host: true,
    watch: {
      ignored: ['**/data/rack-data.json', '**/data/rack-data.json.bak'],
    },
  },
  preview: {
    host: true,
  },
})
