import { defineConfig } from 'vite';
import { nodePolyfills } from 'vite-plugin-node-polyfills';
import path from 'path';

export default defineConfig({
  plugins: [
    nodePolyfills({
      include: ['buffer', 'crypto', 'stream', 'util', 'events', 'string_decoder'],
      globals: {
        Buffer: true,
        global: true,
        process: true,
      },
      protocolImports: true,
      overrides: {
        process: path.resolve('node_modules/process/browser.js'),
      },
    }),
  ],
  resolve: {
    alias: {
      process: path.resolve('node_modules/process/browser.js'),
    },
  },
  build: {
    target: 'es2020',
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: false,
      },
    },
  },
  server: {
    port: 5173,
    host: true,
  },
  define: {
    global: 'globalThis',
    'import.meta.env.VITE_RAIN_API_KEY': JSON.stringify(process.env.RAINSANDBOXKEY || ''),
  },
});
