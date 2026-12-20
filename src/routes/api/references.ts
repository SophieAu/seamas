import { cmsConfig, siteRoot } from 'virtual:seamas/config';
import type { APIRoute } from 'astro';
import { isSignedIn, signedOutResponse } from '../../auth';
import { listReferencingSummaries } from '../../localFiles';

export const GET: APIRoute = async ({ url, locals }) => {
  if (!isSignedIn(locals)) return signedOutResponse();

  return Response.json(
    await listReferencingSummaries(
      siteRoot,
      cmsConfig,
      url.searchParams.get('collection') ?? '',
      url.searchParams.get('id') ?? '',
    ),
  );
};
