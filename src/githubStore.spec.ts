import { describe, expect, it } from 'vitest';
import { fakeGitHub } from './fakeGitHub';
import { githubStore } from './githubStore';

describe('githubStore', () => {
  it('commits all changes at once to the editor’s branch, made from production if missing', async () => {
    const github = fakeGitHub();
    const store = githubStore({
      repo: github.repo,
      branch: 'cms/user_1',
      author: { name: 'Moira', email: 'moira@example.com' },
    });

    await store.apply(
      [
        { path: 'content/posts/new.md', content: '---\ntitle: New\n---\n' },
        { path: 'content/posts/old.md', isDeleted: true },
      ],
      'Rename content/posts/old.md to new',
    );

    expect(github.bodyOf('POST', '/repos/owner/site/git/refs')).toEqual({
      ref: 'refs/heads/cms/user_1',
      sha: 'main-head',
    });
    expect(github.bodyOf('POST', '/repos/owner/site/git/trees')).toEqual({
      base_tree: 'main-tree',
      tree: [
        { path: 'content/posts/new.md', mode: '100644', type: 'blob', sha: 'new-blob' },
        { path: 'content/posts/old.md', mode: '100644', type: 'blob', sha: null },
      ],
    });
    expect(github.bodyOf('POST', '/repos/owner/site/git/commits')).toEqual({
      message: 'Rename content/posts/old.md to new',
      tree: 'new-tree',
      parents: ['main-head'],
      author: { name: 'Moira', email: 'moira@example.com' },
    });
    expect(github.refs['cms/user_1']).toBe('new-commit');
  });
});
