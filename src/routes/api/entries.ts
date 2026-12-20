import type { APIRoute } from 'astro';
import { isSignedIn, signedOutResponse } from '../../auth';
import { listEntries } from '../../content';
import { collectionFromKey } from './collectionFromKey';
import { storeFor } from './storeFor';

export const GET: APIRoute = async ({ url, locals }) => {
  if (!isSignedIn(locals)) return signedOutResponse();

  const key = url.searchParams.get('collection');
  return Response.json(
    await listEntries(await storeFor(locals), key ?? '', collectionFromKey(key)),
  );
};
