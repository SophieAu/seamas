import { cmsConfig, siteRoot } from 'virtual:seamas/config';
import type { APIRoute } from 'astro';
import { isSignedIn, signedOutResponse } from '../../auth';
import { config } from '../../config';
import { listRecentEntries } from '../../localFiles';

export const GET: APIRoute = async ({ locals }) => {
  if (!isSignedIn(locals)) return signedOutResponse();

  return Response.json(await listRecentEntries(siteRoot, cmsConfig, config.recentEntryCount));
};
