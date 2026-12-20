import { satteri } from '@astrojs/markdown-satteri';
import type { MarkdownRenderer } from 'astro/markdown';

// The integration and the API routes run in the same dev server process but load separate
// module copies, so the renderer the integration builds is handed over on globalThis.
const RENDERER_KEY = Symbol.for('seamas.markdownRenderer');

type GlobalWithRenderer = typeof globalThis & { [RENDERER_KEY]?: MarkdownRenderer };

let defaultRenderer: Promise<MarkdownRenderer> | undefined;

export const storeMarkdownRenderer = (renderer: MarkdownRenderer) => {
  (globalThis as GlobalWithRenderer)[RENDERER_KEY] = renderer;
};

// Online, the integration doesn't run inside the function, so there's no site renderer to hand
// over: Astro's default one is made here instead, which ignores the site's markdown settings.
const markdownRenderer = () => {
  if (!import.meta.env.DEV) {
    defaultRenderer ??= satteri().createRenderer({});
    return defaultRenderer;
  }
  const renderer = (globalThis as GlobalWithRenderer)[RENDERER_KEY];
  if (!renderer) throw new Error('Seamas has no markdown renderer. Is the integration set up?');
  return renderer;
};

export const renderMarkdown = async (body: string) =>
  (await (await markdownRenderer()).render(body)).code;
