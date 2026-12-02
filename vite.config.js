import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In local dev, /api is forwarded to the deployed Cloud Function (through Firebase Hosting).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': { target: 'https://maison-avelline.web.app', changeOrigin: true } },
  },
});
