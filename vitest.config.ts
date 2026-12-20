/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url';
import { svelteTesting } from '@testing-library/svelte/vite';
import { getViteConfig } from 'astro/config';

export default getViteConfig({
  plugins: [svelteTesting()],
  resolve: {
    alias: { 'virtual:seamas/config': fileURLToPath(new URL('./src/testVirtualConfig.ts', import.meta.url)) },
  },
  test: {
    environment: 'jsdom',
  },
});
