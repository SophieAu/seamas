import { cmsConfig } from 'virtual:seamas/config';
import type { APIRoute } from 'astro';
import { isSignedIn, signedOutResponse } from '../../auth';
import { listUnpublishedChanges } from '../../content';
import { draftBranch } from '../../draftBranch';
import { githubStore } from '../../githubStore';
import { githubAccessFor } from './githubAccessFor';

export const GET: APIRoute = async ({ locals }) => {
  if (!isSignedIn(locals)) return signedOutResponse();
  // Local mode saves straight to the site's files, so there's no draft branch.
  if (import.meta.env.DEV) return new Response(null, { status: 404 });

  const access = await githubAccessFor(locals);
  const branch = draftBranch(access);
  const comparison = await branch.compare();
  await branch.catchUp(comparison);
  return Response.json(
    await listUnpublishedChanges(githubStore(access), cmsConfig, comparison.changedFiles),
  );
};
