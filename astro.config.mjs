// @ts-check

import svelte from '@astrojs/svelte';
import { defineConfig } from 'astro/config';

// Only for the tests and the typecheck. Sites set up Seamas in their own config.
export default defineConfig({
  integrations: [svelte()],
});
