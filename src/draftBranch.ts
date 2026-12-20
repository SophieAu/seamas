import { type GitHubRepo, jsonOf } from './githubRepo';
import type { PublishOutcome } from './types';

export interface ChangedFile {
  path: string;
  isDeleted: boolean;
}

export interface Comparison {
  // Commits on the draft branch that production doesn't have, and the other way round.
  aheadBy: number;
  behindBy: number;
  changedFiles: ChangedFile[];
}

export interface DraftBranchOptions {
  repo: GitHubRepo;
  branch: string;
  author: { name: string; email: string };
}

type ComparedFile = { filename: string; status: string; previous_filename?: string };

const changedFilesOf = ({ filename, status, previous_filename }: ComparedFile): ChangedFile[] => {
  if (status === 'renamed' && previous_filename)
    return [
      { path: previous_filename, isDeleted: true },
      { path: filename, isDeleted: false },
    ];
  return [{ path: filename, isDeleted: status === 'removed' }];
};

export const draftBranch = ({ repo, branch, author }: DraftBranchOptions) => {
  const { github, request, headOf, moveBranch } = repo;

  const compare = async (): Promise<Comparison> => {
    const response = await request(`/compare/${github.branch}...${branch}`);
    if (response.status === 404) return { aheadBy: 0, behindBy: 0, changedFiles: [] };
    const comparison = await jsonOf(response);
    return {
      aheadBy: comparison.ahead_by,
      behindBy: comparison.behind_by,
      changedFiles: (comparison.files as ComparedFile[]).flatMap(changedFilesOf),
    };
  };

  // Only a branch with nothing unpublished is moved, so no saved change is ever lost.
  const catchUp = async (comparison: Comparison) => {
    if (comparison.aheadBy || !comparison.behindBy) return;
    const productionHead = await headOf(github.branch);
    if (productionHead) await moveBranch(branch, productionHead);
  };

  const publish = async (): Promise<PublishOutcome> => {
    const response = await request('/merges', {
      method: 'POST',
      body: {
        base: github.branch,
        head: branch,
        commit_message: `Publish changes by ${author.name}`,
      },
    });
    if (response.status === 204) return 'unchanged';
    if (response.status === 409) return 'conflict';
    const merge = await jsonOf(response);
    await moveBranch(branch, merge.sha);
    return 'published';
  };

  return { compare, catchUp, publish };
};
