import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { buildSource } from './build-source';

export default defineConfig({
  plugins: [buildSource(__dirname)],
  resolve: {
    alias: {
      '@shared': resolve(__dirname, 'src/shared'),
      '@sim': resolve(__dirname, 'src/sim'),
      '@view': resolve(__dirname, 'src/view'),
      '@ui': resolve(__dirname, 'src/ui'),
      '@app': resolve(__dirname, 'src/app'),
    },
  },
  build: {
    target: 'es2022',
    sourcemap: true,
  },
  optimizeDeps: {
    exclude: ['@dimforge/rapier3d-compat'],
  },
  server: {
    port: 5173,
    strictPort: false,
    // Keep Vite's default exclusions and the private art workspace out of HTTP.
    fs: {
      deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.stride-01.local/**'],
    },
  },
});
