import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/sarab-restaurant/',
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom', 'axios', 'qrcode.react'],
          motion: ['framer-motion'],
          swiper: ['swiper'],
          booking: [
            'react-hook-form',
            'zod',
            'react-day-picker',
            '@hookform/resolvers',
          ],
        },
      },
    },
  },
});