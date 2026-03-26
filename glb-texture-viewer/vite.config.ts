import { defineConfig } from 'vite';
import basicSsl from '@vitejs/plugin-basic-ssl';

// --mode ssl 로 실행하면 HTTPS 활성화 (모바일 AR 테스트용)
const useSSL = process.argv.includes('--mode') && process.argv.includes('ssl');

export default defineConfig({
  base: './',
  plugins: useSSL ? [basicSsl()] : [],
  server: {
    port: 5005,
    open: true,
    host: true,
    proxy: {
      '/api': {
        target: 'http://localhost:3005',
        changeOrigin: true,
      },
    },
  },
});
