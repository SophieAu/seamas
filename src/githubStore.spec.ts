import { generateKeyPairSync } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { githubStore } from './githubStore';

const { privateKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  privateKeyEncoding: { type: 'pkcs1', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' },
});

type Request = { method: string; path: string; body?: unknown };

// A stand-in for GitHub's API, with a production branch `main` and no draft branch yet.
const fakeGitHub = () => {
  const requests: Request[] = [];
  const refs: Record<string, string> = { main: 'main-head' };
  const json = (body: unknown, status = 200) => Response.json(body, { status });

  const fetch = async (url: string | URL | globalThis.Request, init: RequestInit = {}) => {
    const path = new URL(String(url)).pathname;
    const method = init.method ?? 'GET';
    const body = init.body ? JSON.parse(String(init.body)) : undefined;
    requests.push({ method, path, body });

    if (path === '/repos/owner/site/installation') return json({ id: 7 });
    if (path === '/app/installations/7/access_tokens')
      return json({ token: 'repo-token', expires_at: '2099-01-01T00:00:00Z' });
    const refMatch = path.match(/^\/repos\/owner\/site\/git\/refs?\/heads\/(.+)$/);
    if (refMatch && method === 'GET') {
      const sha = refs[refMatch[1] ?? ''];
      return sha ? json({ object: { sha } }) : json({ message: 'Not Found' }, 404);
    }
    if (refMatch && method === 'PATCH') {
      refs[refMatch[1] ?? ''] = body.sha;
      return json({});
    }
    if (path === '/repos/owner/site/git/refs' && method === 'POST') {
      refs[body.ref.replace('refs/heads/', '')] = body.sha;
      return json({}, 201);
    }
    if (path === '/repos/owner/site/git/commits/main-head')
      return json({ tree: { sha: 'main-tree' } });
    if (path === '/repos/owner/site/git/blobs') return json({ sha: 'new-blob' }, 201);
    if (path === '/repos/owner/site/git/trees') return json({ sha: 'new-tree' }, 201);
    if (path === '/repos/owner/site/git/commits') return json({ sha: 'new-commit' }, 201);
    return json({ message: `Unexpected ${method} ${path}` }, 500);
  };

  return { fetch: fetch as typeof globalThis.fetch, requests, refs };
};

describe('githubStore', () => {
  it('commits all changes at once to the editor’s branch, made from production if missing', async () => {
    const github = fakeGitHub();
    const store = githubStore({
      github: { repo: 'owner/site', branch: 'main' },
      branch: 'cms/user_1',
      author: { name: 'Moira', email: 'moira@example.com' },
      clientId: 'Iv1.abc',
      privateKey,
      fetch: github.fetch,
    });

    await store.apply(
      [
        { path: 'content/posts/new.md', content: '---\ntitle: New\n---\n' },
        { path: 'content/posts/old.md', isDeleted: true },
      ],
      'Rename content/posts/old.md to new',
    );

    const bodyOf = (method: string, path: string) =>
      github.requests.find(request => request.method === method && request.path === path)?.body;
    expect(bodyOf('POST', '/repos/owner/site/git/refs')).toEqual({
      ref: 'refs/heads/cms/user_1',
      sha: 'main-head',
    });
    expect(bodyOf('POST', '/repos/owner/site/git/trees')).toEqual({
      base_tree: 'main-tree',
      tree: [
        { path: 'content/posts/new.md', mode: '100644', type: 'blob', sha: 'new-blob' },
        { path: 'content/posts/old.md', mode: '100644', type: 'blob', sha: null },
      ],
    });
    expect(bodyOf('POST', '/repos/owner/site/git/commits')).toEqual({
      message: 'Rename content/posts/old.md to new',
      tree: 'new-tree',
      parents: ['main-head'],
      author: { name: 'Moira', email: 'moira@example.com' },
    });
    expect(github.refs['cms/user_1']).toBe('new-commit');
  });
});
