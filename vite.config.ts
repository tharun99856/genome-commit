import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: '/genome-commit/',  // GitHub Pages base path
  test: {
    globals: true,
    environment: 'node',
  },
});
