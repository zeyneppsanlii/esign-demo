import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const API_PREFIX = '/api';
const API_TARGET = 'http://127.0.0.1:3000';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      [API_PREFIX]: {
        target: API_TARGET,
        rewrite: (path) => path.slice(API_PREFIX.length),
      },
    },
  },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.{ts,tsx}'],
  },
});
