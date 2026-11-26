import path from 'node:path';
import { defineConfig } from 'vitest/dist/config';

export default defineConfig({
  define: {
    // Tests run as the web build; to test desktop-only UI, vi.mock('@/utils/features', ...).
    'import.meta.env.VITE_TAURI': JSON.stringify(false),
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/setupTests.ts'],
    reporters: ['default', /*'tap-flat'*/],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
});
