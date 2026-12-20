import { siteRoot } from 'virtual:seamas/config';
import type { APIRoute } from 'astro';
import { listEntries } from '../../localFiles';
import { collectionFromKey } from './collectionFromKey';

export const GET: APIRoute = async ({ url }) => {
  const key = url.searchParams.get('collection');
  return Response.json(await listEntries(siteRoot, key ?? '', collectionFromKey(key)));
};
