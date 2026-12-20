import { siteRoot } from 'virtual:seamas/config';
import type { APIRoute } from 'astro';
import { isSignedIn, signedOutResponse } from '../../auth';
import { listEntries } from '../../localFiles';
import { collectionFromKey } from './collectionFromKey';

export const GET: APIRoute = async ({ url, locals }) => {
  if (!isSignedIn(locals)) return signedOutResponse();

  const key = url.searchParams.get('collection');
  return Response.json(await listEntries(siteRoot, key ?? '', collectionFromKey(key)));
};
