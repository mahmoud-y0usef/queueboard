import { defineConfig } from 'vitest/config';
import solid from 'vite-plugin-solid';
export default defineConfig({
  base: './',
  plugins: [solid()],
  build: { outDir: 'docs', emptyOutDir: true },
  test: { environment: 'node', server: { deps: { inline: [/solid-js/] } } },
  resolve: { conditions: ['development', 'browser'] },
});
