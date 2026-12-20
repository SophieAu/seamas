import { cmsConfig, siteRoot } from 'virtual:seamas/config';
import type { APIRoute } from 'astro';
import { listReferencingSummaries } from '../../localFiles';

export const GET: APIRoute = async ({ url }) =>
  Response.json(
    await listReferencingSummaries(
      siteRoot,
      cmsConfig,
      url.searchParams.get('collection') ?? '',
      url.searchParams.get('id') ?? '',
    ),
  );
