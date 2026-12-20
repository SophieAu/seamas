import type { FileChange, FileStore } from './fileStore';
import { type GitHubRepo, jsonOf } from './githubRepo';

const FILE_MODE = '100644';

export interface GitHubStoreOptions {
  repo: GitHubRepo;
  // The editor's draft branch, created from the production branch when missing.
  branch: string;
  author: { name: string; email: string };
}

const encodedPath = (path: string) => path.split('/').map(encodeURIComponent).join('/');

export const githubStore = ({ repo, branch, author }: GitHubStoreOptions): FileStore => {
  const { github, request, headOf, moveBranch } = repo;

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
      await moveBranch(branch, commit.sha);
    },
  };
};
