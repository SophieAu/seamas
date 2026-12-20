import type { MarkdownRenderer } from 'astro/markdown';

// The integration and the API routes run in the same dev server process but load separate
// module copies, so the renderer the integration builds is handed over on globalThis.
const RENDERER_KEY = Symbol.for('seamas.markdownRenderer');

type GlobalWithRenderer = typeof globalThis & { [RENDERER_KEY]?: MarkdownRenderer };

export const storeMarkdownRenderer = (renderer: MarkdownRenderer) => {
  (globalThis as GlobalWithRenderer)[RENDERER_KEY] = renderer;
};

export const renderMarkdown = async (body: string) => {
  const renderer = (globalThis as GlobalWithRenderer)[RENDERER_KEY];
  if (!renderer) throw new Error('Seamas has no markdown renderer. Is the integration set up?');
  return (await renderer.render(body)).code;
};
