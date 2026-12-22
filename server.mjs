import { createServer } from 'node:http'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { extname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createApiHandler } from './api.mjs'

const root = fileURLToPath(new URL('.', import.meta.url))
const dist = join(root, 'dist')
if (existsSync(join(root, '.env'))) process.loadEnvFile(join(root, '.env'))
const appointmentApi = createApiHandler()
const mimeTypes = {
  '.css': 'text/css; charset=utf-8', '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2',
}

createServer((req, res) => {
  if ((req.url || '').startsWith('/api/')) return appointmentApi(req, res)
  try {
    const requestedPath = decodeURIComponent(new URL(req.url || '/', 'http://localhost').pathname)
      .replace(/^\/charchour(?=\/|$)/, '')
    const safePath = resolve(dist, `.${requestedPath}`)
    const target = safePath.startsWith(`${resolve(dist)}${sep}`) && existsSync(safePath) && statSync(safePath).isFile()
      ? safePath
      : join(dist, 'index.html')
    res.writeHead(200, { 'content-type': mimeTypes[extname(target)] || 'application/octet-stream' })
    res.end(readFileSync(target))
  } catch {
    res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' })
    res.end('Unable to serve this page.')
  }
}).listen(Number(process.env.PORT) || 3000, () => {
  console.log(`Mohammed Charchour site listening on port ${Number(process.env.PORT) || 3000}`)
})
