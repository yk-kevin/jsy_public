import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api/core': 'http://host.docker.internal:8081',
      '/api/quote': 'http://host.docker.internal:8082',
      '/api/production': 'http://host.docker.internal:8083',
      '/api/platform': 'http://host.docker.internal:8085'
    }
  },
  test: {
    environment: 'jsdom'
  }
});
