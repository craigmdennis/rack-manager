import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import fs from 'node:fs'
import path from 'node:path'
import type { Plugin } from 'vite'

const DATA_FILE = path.resolve(__dirname, 'data/rack-data.json')
const INITIAL_FILE = path.resolve(__dirname, 'src/data/initial-data.json')

async function fetchSteamRequirements(appId: number): Promise<{ minimum: string | null; recommended: string | null }> {
  try {
    const res = await fetch(`https://store.steampowered.com/api/appdetails?appids=${appId}`)
    if (!res.ok) return { minimum: null, recommended: null }
    const data = await res.json() as Record<string, { success: boolean; data?: { pc_requirements?: { minimum?: string; recommended?: string } | unknown[] } }>
    const appData = data[String(appId)]
    if (!appData?.success || !appData.data?.pc_requirements) return { minimum: null, recommended: null }
    // Steam returns an empty array when there are no PC requirements
    if (Array.isArray(appData.data.pc_requirements)) return { minimum: null, recommended: null }
    const reqs = appData.data.pc_requirements
    return {
      minimum: reqs.minimum || null,
      recommended: reqs.recommended || null,
    }
  } catch {
    return { minimum: null, recommended: null }
  }
}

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

          const requirementsHtml = await fetchSteamRequirements(appId)

          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ appId, name, coverUrl, requirementsHtml }))
        } catch {
          res.statusCode = 502
          res.end(JSON.stringify({ error: 'Steam API request failed' }))
        }
      })

      server.middlewares.use('/api/steam-backfill', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405
          res.end()
          return
        }

        let body = ''
        req.on('data', (chunk: Buffer) => { body += chunk.toString() })
        req.on('end', async () => {
          try {
            const games = JSON.parse(body) as { id: string; name: string; steamAppId: number | null }[]
            const results: { id: string; steamAppId: number; requirementsHtml: { minimum: string | null; recommended: string | null } }[] = []

            for (const game of games) {
              try {
                let appId = game.steamAppId

                if (!appId) {
                  const searchUrl = `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(game.name)}&l=english&cc=US`
                  const searchRes = await fetch(searchUrl)
                  if (!searchRes.ok) continue
                  const searchData = await searchRes.json() as { items?: { id: number }[] }
                  if (!searchData.items || searchData.items.length === 0) continue
                  appId = searchData.items[0].id
                }

                const requirementsHtml = await fetchSteamRequirements(appId)
                results.push({ id: game.id, steamAppId: appId, requirementsHtml })
              } catch {
                // Skip failed games
              }
            }

            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify(results))
          } catch {
            res.statusCode = 400
            res.end(JSON.stringify({ error: 'Invalid request body' }))
          }
        })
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
