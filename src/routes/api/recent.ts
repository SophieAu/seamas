import { cmsConfig } from 'virtual:seamas/config';
import type { APIRoute } from 'astro';
import { isSignedIn, signedOutResponse } from '../../auth';
import { config } from '../../config';
import { listRecentEntries } from '../../content';
import { storeFor } from './storeFor';

export const GET: APIRoute = async ({ locals }) => {
  if (!isSignedIn(locals)) return signedOutResponse();

  return Response.json(
    await listRecentEntries(await storeFor(locals), cmsConfig, config.recentEntryCount),
  );
};
