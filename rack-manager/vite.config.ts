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
