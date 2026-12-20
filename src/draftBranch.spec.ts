import { describe, expect, it } from 'vitest';
import { draftBranch } from './draftBranch';
import { type FakeGitHubOptions, fakeGitHub } from './fakeGitHub';

const author = { name: 'Moira', email: 'moira@example.com' };

const setUp = (options: FakeGitHubOptions) => {
  const github = fakeGitHub({
    refs: { main: 'main-head', 'cms/user_1': 'draft-head' },
    ...options,
  });
  return { github, branch: draftBranch({ repo: github.repo, branch: 'cms/user_1', author }) };
};

describe('draftBranch', () => {
  it('lists the files the branch changed, a rename as the old file deleted and the new one', async () => {
    const { branch } = setUp({
      comparison: {
        ahead_by: 2,
        behind_by: 0,
        files: [
          { filename: 'content/posts/hello.md', status: 'modified' },
          {
            filename: 'content/posts/new.md',
            status: 'renamed',
            previous_filename: 'content/posts/old.md',
          },
          { filename: 'public/images/ship.jpg', status: 'removed' },
        ],
      },
    });

    expect(await branch.compare()).toEqual({
      aheadBy: 2,
      behindBy: 0,
      changedFiles: [
        { path: 'content/posts/hello.md', isDeleted: false },
        { path: 'content/posts/old.md', isDeleted: true },
        { path: 'content/posts/new.md', isDeleted: false },
        { path: 'public/images/ship.jpg', isDeleted: true },
      ],
    });
  });

  it('has nothing to compare before the editor’s first save made the branch', async () => {
    const github = fakeGitHub();
    const branch = draftBranch({ repo: github.repo, branch: 'cms/user_1', author });

    expect(await branch.compare()).toEqual({ aheadBy: 0, behindBy: 0, changedFiles: [] });
  });

  it('catches up with production when it has nothing unpublished', async () => {
    const { github, branch } = setUp({ comparison: { ahead_by: 0, behind_by: 3, files: [] } });

    await branch.catchUp(await branch.compare());

    expect(github.refs['cms/user_1']).toBe('main-head');
  });

  it('stays where it is when it has unpublished changes', async () => {
    const { github, branch } = setUp({
      comparison: { ahead_by: 1, behind_by: 3, files: [{ filename: 'a.md', status: 'modified' }] },
    });

    await branch.catchUp(await branch.compare());

    expect(github.refs['cms/user_1']).toBe('draft-head');
  });

  it('publishes by merging into production, then starts the branch afresh from there', async () => {
    const { github, branch } = setUp({
      comparison: { ahead_by: 1, behind_by: 0, files: [{ filename: 'a.md', status: 'modified' }] },
    });

    expect(await branch.publish()).toBe('published');
    expect(github.bodyOf('POST', '/repos/owner/site/merges')).toEqual({
      base: 'main',
      head: 'cms/user_1',
      commit_message: 'Publish changes by Moira',
    });
    expect(github.refs).toEqual({ main: 'merge-commit', 'cms/user_1': 'merge-commit' });
  });

  it('leaves both branches alone when the merge conflicts', async () => {
    const { github, branch } = setUp({
      comparison: { ahead_by: 1, behind_by: 2, files: [{ filename: 'a.md', status: 'modified' }] },
      doesMergeConflict: true,
    });

    expect(await branch.publish()).toBe('conflict');
    expect(github.refs).toEqual({ main: 'main-head', 'cms/user_1': 'draft-head' });
  });
});
