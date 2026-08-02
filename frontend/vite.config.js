import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // Lets the frontend call relative /api/... paths in dev without CORS friction.
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
      // Same reasoning for the Socket.IO handshake/upgrade — `ws: true` so
      // the websocket upgrade request itself gets proxied too, not just the
      // initial HTTP polling request.
      '/socket.io': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        ws: true,
      },
    },
  },
});
