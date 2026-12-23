import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));

export default defineConfig(({ command }) => ({
  // Local developer settings must never be compiled into the distributable app.
  envDir: command === 'build' ? false : __dirname,
  envPrefix: command === 'build' ? [] : ['VITE_SUPPORT_TEAM_NAME', 'VITE_SUPPORT_ESCALATION_TIMEZONE'],
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': resolve(__dirname, './'),
    },
  },
  server: {
    hmr: false,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    reportCompressedSize: false,
  }
}));
