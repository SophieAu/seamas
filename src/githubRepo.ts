import { appJwt } from './githubAuth';
import { thirdPartyConfig } from './thirdPartyConfig';
import type { GitHubConfig } from './types';

// Renew repo tokens a few minutes before GitHub's hour runs out.
const TOKEN_MARGIN_MS = 5 * 60 * 1000;

export interface GitHubRepoOptions {
  github: GitHubConfig;
  clientId: string;
  privateKey: string;
  fetch?: typeof fetch;
}

export type GitHubRepo = ReturnType<typeof githubRepo>;

type RepoToken = { token: string; expiresAt: number };

// Kept across requests while a function stays warm, so each request doesn't fetch a new one.
const repoTokens = new Map<string, RepoToken>();

export const jsonOf = async (response: Response) => {
  if (!response.ok) throw new Error(`GitHub answered ${response.status}: ${await response.text()}`);
  return response.json();
};

export const githubRepo = ({
  github,
  clientId,
  privateKey,
  fetch = globalThis.fetch,
}: GitHubRepoOptions) => {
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

  const moveBranch = async (branchName: string, sha: string) => {
    await jsonOf(
      await request(`/git/refs/heads/${branchName}`, { method: 'PATCH', body: { sha } }),
    );
  };

  return { github, request, headOf, moveBranch };
};
