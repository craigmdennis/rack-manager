import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import fs from 'node:fs'
import path from 'node:path'
import type { Plugin } from 'vite'

const DATA_FILE = path.resolve(__dirname, 'data/rack-data.json')
const INITIAL_FILE = path.resolve(__dirname, 'src/data/initial-data.json')

function apiPlugin(): Plugin {
  return {
    name: 'rack-manager-api',
    configureServer(server) {
      server.middlewares.use('/api/data', (req, res) => {
        if (req.method === 'GET') {
          let data: string
          if (fs.existsSync(DATA_FILE)) {
            data = fs.readFileSync(DATA_FILE, 'utf-8')
          } else {
            data = fs.readFileSync(INITIAL_FILE, 'utf-8')
          }
          res.setHeader('Content-Type', 'application/json')
          res.end(data)
          return
        }

        if (req.method === 'POST') {
          let body = ''
          req.on('data', (chunk: Buffer) => { body += chunk.toString() })
          req.on('end', () => {
            // Ensure data directory exists
            const dir = path.dirname(DATA_FILE)
            if (!fs.existsSync(dir)) {
              fs.mkdirSync(dir, { recursive: true })
            }
            fs.writeFileSync(DATA_FILE, body, 'utf-8')
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ ok: true }))
          })
          return
        }

        res.statusCode = 405
        res.end()
      })

      server.middlewares.use('/api/steam-search', async (req, res) => {
        if (req.method !== 'GET') {
          res.statusCode = 405
          res.end()
          return
        }

        const url = new URL(req.url || '', 'http://localhost')
        const term = url.searchParams.get('term')

        if (!term) {
          res.setHeader('Content-Type', 'application/json')
          res.end('null')
          return
        }

        try {
          const steamUrl = `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(term)}&l=english&cc=US`
          const response = await fetch(steamUrl)

          if (!response.ok) {
            res.setHeader('Content-Type', 'application/json')
            res.end('null')
            return
          }

          const data = await response.json() as { items?: { id: number; name: string }[] }

          if (!data.items || data.items.length === 0) {
            res.setHeader('Content-Type', 'application/json')
            res.end('null')
            return
          }

          const appId = data.items[0].id
          const name = data.items[0].name
          const coverUrl = `https://steamcdn-a.akamaihd.net/steam/apps/${appId}/library_600x900_2x.jpg`

          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ appId, name, coverUrl }))
        } catch {
          res.statusCode = 502
          res.end(JSON.stringify({ error: 'Steam API request failed' }))
        }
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
      ignored: ['**/data/rack-data.json'],
    },
  },
  preview: {
    host: true,
  },
})
