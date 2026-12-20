import type { FileChange, FileStore } from './fileStore';
import { appJwt } from './githubAuth';
import { thirdPartyConfig } from './thirdPartyConfig';
import type { GitHubConfig } from './types';

const FILE_MODE = '100644';
// Renew repo tokens a few minutes before GitHub's hour runs out.
const TOKEN_MARGIN_MS = 5 * 60 * 1000;

export interface GitHubStoreOptions {
  github: GitHubConfig;
  // The editor's draft branch, created from the production branch when missing.
  branch: string;
  author: { name: string; email: string };
  clientId: string;
  privateKey: string;
  fetch?: typeof fetch;
}

type RepoToken = { token: string; expiresAt: number };

// Kept across requests while a function stays warm, so each request doesn't fetch a new one.
const repoTokens = new Map<string, RepoToken>();

const encodedPath = (path: string) => path.split('/').map(encodeURIComponent).join('/');

const jsonOf = async (response: Response) => {
  if (!response.ok) throw new Error(`GitHub answered ${response.status}: ${await response.text()}`);
  return response.json();
};

export const githubStore = ({
  github,
  branch,
  author,
  clientId,
  privateKey,
  fetch = globalThis.fetch,
}: GitHubStoreOptions): FileStore => {
  const send = (
    path: string,
    authorization: string,
    init: { method?: string; body?: unknown } = {},
  ) =>
    fetch(`${thirdPartyConfig.githubApiUrl}${path}`, {
      method: init.method ?? 'GET',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${authorization}`,
        'X-GitHub-Api-Version': thirdPartyConfig.githubApiVersion,
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });

  const repoToken = async () => {
    const cached = repoTokens.get(github.repo);
    if (cached && cached.expiresAt - TOKEN_MARGIN_MS > Date.now()) return cached.token;

    const jwt = appJwt(clientId, privateKey);
    const installation = await jsonOf(await send(`/repos/${github.repo}/installation`, jwt));
    const issued = await jsonOf(
      await send(`/app/installations/${installation.id}/access_tokens`, jwt, {
        method: 'POST',
        body: { repositories: [github.repo.split('/')[1]], permissions: { contents: 'write' } },
      }),
    );
    repoTokens.set(github.repo, { token: issued.token, expiresAt: Date.parse(issued.expires_at) });
    return issued.token as string;
  };

  const request = async (path: string, init?: { method?: string; body?: unknown }) =>
    send(`/repos/${github.repo}${path}`, await repoToken(), init);

  const headOf = async (branchName: string) => {
    const response = await request(`/git/ref/heads/${branchName}`);
    if (response.status === 404) return undefined;
    return (await jsonOf(response)).object.sha as string;
  };

  let branchReady: Promise<void> | undefined;
  const ensureBranch = () => {
    branchReady ??= (async () => {
      if (await headOf(branch)) return;
      const productionHead = await headOf(github.branch);
      if (!productionHead) throw new Error(`The branch "${github.branch}" doesn't exist.`);
      await jsonOf(
        await request('/git/refs', {
          method: 'POST',
          body: { ref: `refs/heads/${branch}`, sha: productionHead },
        }),
      );
    })();
    return branchReady;
  };

  const treeEntry = async (change: FileChange) => {
    if ('isDeleted' in change)
      return { path: change.path, mode: FILE_MODE, type: 'blob', sha: null };
    const blob = await jsonOf(
      await request('/git/blobs', {
        method: 'POST',
        body: { content: Buffer.from(change.content).toString('base64'), encoding: 'base64' },
      }),
    );
    return { path: change.path, mode: FILE_MODE, type: 'blob', sha: blob.sha };
  };

  return {
    readText: async path => {
      await ensureBranch();
      const file = await jsonOf(await request(`/contents/${encodedPath(path)}?ref=${branch}`));
      return Buffer.from(file.content, 'base64').toString('utf8');
    },
    listNames: async folder => {
      await ensureBranch();
      const response = await request(`/contents/${encodedPath(folder)}?ref=${branch}`);
      if (response.status === 404) return [];
      const items: { name: string; type: string }[] = await jsonOf(response);
      return items.filter(item => item.type === 'file').map(item => item.name);
    },
    modified: async path => {
      await ensureBranch();
      const commits = await jsonOf(
        await request(`/commits?path=${encodeURIComponent(path)}&sha=${branch}&per_page=1`),
      );
      return commits[0] ? Date.parse(commits[0].commit.committer.date) : 0;
    },
    apply: async (changes, message) => {
      await ensureBranch();
      const head = await headOf(branch);
      const headCommit = await jsonOf(await request(`/git/commits/${head}`));
      const tree = await jsonOf(
        await request('/git/trees', {
          method: 'POST',
          body: { base_tree: headCommit.tree.sha, tree: await Promise.all(changes.map(treeEntry)) },
        }),
      );
      const commit = await jsonOf(
        await request('/git/commits', {
          method: 'POST',
          body: { message, tree: tree.sha, parents: [head], author },
        }),
      );
      await jsonOf(
        await request(`/git/refs/heads/${branch}`, { method: 'PATCH', body: { sha: commit.sha } }),
      );
    },
  };
};
