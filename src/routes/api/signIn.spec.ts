import type { APIContext, APIRoute } from 'astro';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as entries from './entries';
import * as entry from './entry';
import * as media from './media';
import * as publish from './publish';
import * as recent from './recent';
import * as references from './references';
import * as unpublished from './unpublished';

const routes = { entries, entry, media, publish, recent, references, unpublished };

const handlers = Object.entries(routes).flatMap(([name, route]) =>
  Object.entries(route as Record<string, APIRoute>).map(([method, handler]) => ({
    label: `${method} ${name}`,
    handler,
  })),
);

const signedOutContext = {
  url: new URL('https://example.com/admin/api/x'),
  request: new Request('https://example.com/admin/api/x'),
  locals: { auth: () => ({ isAuthenticated: false }) },
} as unknown as APIContext;

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('Seamas API on the built site', () => {
  it.each(handlers)('$label refuses a signed-out request', async ({ handler }) => {
    vi.stubEnv('DEV', false);

    const response = await handler(signedOutContext);

    expect(response.status).toBe(401);
  });
});
