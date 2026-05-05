import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

const devApiHost = process.env.TCP_ERP_ADMIN_DEV_API_HOST ?? 'http://host.docker.internal';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api/core': `${devApiHost}:8081`,
      '/api/quote': `${devApiHost}:8082`,
      '/api/production': `${devApiHost}:8083`,
      '/api/delivery-finance': `${devApiHost}:8084`,
      '/api/platform': `${devApiHost}:8085`,
      '/api/files': `${devApiHost}:8085`
    }
  },
  test: {
    environment: 'jsdom'
  }
});
