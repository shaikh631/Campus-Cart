import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const apiUrl = new URL(
    env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1',
    'http://localhost:5000'
  );

  return {
    plugins: [react(), tailwindcss()],
    server: {
      proxy: {
        '/api/v1': {
          target: apiUrl.origin,
          changeOrigin: true,
          secure: apiUrl.protocol === 'https:'
        },
        '/socket.io': {
          target: apiUrl.origin,
          changeOrigin: true,
          secure: apiUrl.protocol === 'https:',
          ws: true
        }
      }
    }
  };
})
