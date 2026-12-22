import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { createApiHandler } from './api.mjs'

export default defineConfig(({ mode }) => {
  Object.assign(process.env, loadEnv(mode, process.cwd(), ''))
  const appointmentsApi = createApiHandler()
  return {
    plugins: [
      react(),
      tailwindcss(),
      { name: 'appointments-api', configureServer(server) { server.middlewares.use(appointmentsApi) } },
    ],
    base: process.env.VERCEL || mode === 'development' ? '/' : '/charchour/',
  }
})
