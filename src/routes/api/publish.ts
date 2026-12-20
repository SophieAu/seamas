import type { APIRoute } from 'astro';
import { isSignedIn, signedOutResponse } from '../../auth';
import { draftBranch } from '../../draftBranch';
import { githubAccessFor } from './githubAccessFor';

export const POST: APIRoute = async ({ locals }) => {
  if (!isSignedIn(locals)) return signedOutResponse();
  // Local mode saves straight to the site's files, so there's no draft branch.
  if (import.meta.env.DEV) return new Response(null, { status: 404 });

  const access = await githubAccessFor(locals);
  const outcome = await draftBranch(access).publish();
  return Response.json({ outcome, branch: access.branch });
};
