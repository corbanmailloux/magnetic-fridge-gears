import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';
import { generatorParametersPlugin } from './src/lib/parameters/build-plugin.ts';

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  plugins: [
    svelte(),
    generatorParametersPlugin(here('../magnet_gear_generator.scad')),
  ],
  server: {
    fs: {
      // The generator lives at the repository root, outside site/.
      allow: [here('..')],
    },
    allowedHosts: ['.corb.co'],
  },
  worker: {
    format: 'es',
  },
  build: {
    rollupOptions: {
      input: {
        main: here('index.html'),
        spike: here('spike.html'),
      },
    },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
