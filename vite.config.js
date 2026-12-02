import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://localhost:4000', changeOrigin: false },
      '/media': { target: 'http://localhost:4000', changeOrigin: false },
    },
  },
  // `vite preview` of a build talks to the local backend the same way
  preview: {
    proxy: {
      '/api': { target: 'http://localhost:4000', changeOrigin: false },
      '/media': { target: 'http://localhost:4000', changeOrigin: false },
    },
  },
  test: {
    environment: './src/test/jsdomEnvironment.js',
    globals: true,
    setupFiles: './src/test/setup.js',
    css: false,
  },
});
