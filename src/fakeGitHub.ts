import { generateKeyPairSync } from 'node:crypto';
import { githubRepo } from './githubRepo';

const { privateKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  privateKeyEncoding: { type: 'pkcs1', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' },
});

type Request = { method: string; path: string; body?: unknown };

export interface FakeGitHubOptions {
  refs?: Record<string, string>;
  // What GitHub's compare endpoint answers for the draft branch against production.
  comparison?: {
    ahead_by: number;
    behind_by: number;
    files: { filename: string; status: string; previous_filename?: string }[];
  };
  doesMergeConflict?: boolean;
}

// A stand-in for GitHub's API for the repo `owner/site`, with a production branch `main`.
export const fakeGitHub = ({
  refs = { main: 'main-head' },
  comparison = { ahead_by: 0, behind_by: 0, files: [] },
  doesMergeConflict = false,
}: FakeGitHubOptions = {}) => {
  const requests: Request[] = [];
  const json = (body: unknown, status = 200) => Response.json(body, { status });
  const notFound = () => json({ message: 'Not Found' }, 404);

  const fetch = async (url: string | URL | globalThis.Request, init: RequestInit = {}) => {
    const path = decodeURIComponent(new URL(String(url)).pathname);
    const method = init.method ?? 'GET';
    const body = init.body ? JSON.parse(String(init.body)) : undefined;
    requests.push({ method, path, body });

    if (path === '/repos/owner/site/installation') return json({ id: 7 });
    if (path === '/app/installations/7/access_tokens')
      return json({ token: 'repo-token', expires_at: '2099-01-01T00:00:00Z' });
    const refMatch = path.match(/^\/repos\/owner\/site\/git\/refs?\/heads\/(.+)$/);
    if (refMatch && method === 'GET') {
      const sha = refs[refMatch[1] ?? ''];
      return sha ? json({ object: { sha } }) : notFound();
    }
    if (refMatch && method === 'PATCH') {
      if (!refs[refMatch[1] ?? '']) return notFound();
      refs[refMatch[1] ?? ''] = body.sha;
      return json({});
    }
    if (path === '/repos/owner/site/git/refs' && method === 'POST') {
      refs[body.ref.replace('refs/heads/', '')] = body.sha;
      return json({}, 201);
    }
    const compareMatch = path.match(/^\/repos\/owner\/site\/compare\/(.+)\.\.\.(.+)$/);
    if (compareMatch) {
      if (!refs[compareMatch[1] ?? ''] || !refs[compareMatch[2] ?? '']) return notFound();
      return json(comparison);
    }
    if (path === '/repos/owner/site/merges' && method === 'POST') {
      if (!refs[body.base] || !refs[body.head]) return notFound();
      if (doesMergeConflict) return json({ message: 'Merge conflict' }, 409);
      if (!comparison.ahead_by) return new Response(null, { status: 204 });
      refs[body.base] = 'merge-commit';
      return json({ sha: 'merge-commit' }, 201);
    }
    if (path === '/repos/owner/site/git/commits/main-head')
      return json({ tree: { sha: 'main-tree' } });
    if (path === '/repos/owner/site/git/blobs') return json({ sha: 'new-blob' }, 201);
    if (path === '/repos/owner/site/git/trees') return json({ sha: 'new-tree' }, 201);
    if (path === '/repos/owner/site/git/commits') return json({ sha: 'new-commit' }, 201);
    return json({ message: `Unexpected ${method} ${path}` }, 500);
  };

  const repo = githubRepo({
    github: { repo: 'owner/site', branch: 'main' },
    clientId: 'Iv1.abc',
    privateKey,
    fetch: fetch as typeof globalThis.fetch,
  });
  const bodyOf = (method: string, path: string) =>
    requests.find(request => request.method === method && request.path === path)?.body;

  return { repo, requests, refs, bodyOf };
};
