import { cmsConfig } from 'virtual:seamas/config';
import type { APIRoute } from 'astro';
import { isSignedIn, signedOutResponse } from '../../auth';
import { listReferencingSummaries } from '../../content';
import { storeFor } from './storeFor';

export const GET: APIRoute = async ({ url, locals }) => {
  if (!isSignedIn(locals)) return signedOutResponse();

  return Response.json(
    await listReferencingSummaries(
      await storeFor(locals),
      cmsConfig,
      url.searchParams.get('collection') ?? '',
      url.searchParams.get('id') ?? '',
    ),
  );
};
