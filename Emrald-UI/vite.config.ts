/// <reference types="vitest" />
/// <reference types="vite/client" />

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import path from 'node:path';

// Tauri sets TAURI_ENV_* variables when it runs beforeDevCommand/beforeBuildCommand,
// so this is true only for desktop builds (root `npm run dev` / `npm run build`).
const isTauri = !!process.env.TAURI_ENV_PLATFORM;

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  define: {
    // Compile-time feature flag; desktop-only code is tree-shaken out of web builds.
    'import.meta.env.VITE_TAURI': JSON.stringify(isTauri),
  },
  server: {
    port: 3000,
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/setupTests.ts'],
  },
  build: {
    // Ensure sourcemaps are generated for debugging
    sourcemap: true,
    outDir: 'dist', // Adjust the output directory if needed
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
});
