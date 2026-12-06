import { defineConfig } from 'vite'

export default defineConfig({
  base: '/admin/',
  server: {
    host: true,
    port: 3001,
    allowedHosts: true,
  },
})
