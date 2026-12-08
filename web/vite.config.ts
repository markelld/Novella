import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/graphql': 'http://localhost:3000',
      // Recipe photos, served by Active Storage.
      '/rails': 'http://localhost:3000',
    },
  },
})
