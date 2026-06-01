import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'

// Konfigurace Vite (dev server + build).
// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(), // podpora Reactu (JSX, fast refresh)
    tailwindcss(), // Tailwind CSS v4 přes oficiální Vite plugin
  ],
  resolve: {
    alias: {
      // Díky tomuhle můžeme importovat "@/..." místo "../../..".
      // "@/types" => "src/types".
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
