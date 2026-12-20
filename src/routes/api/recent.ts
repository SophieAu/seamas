import { cmsConfig, siteRoot } from 'virtual:seamas/config';
import type { APIRoute } from 'astro';
import { config } from '../../config';
import { listRecentEntries } from '../../localFiles';

export const GET: APIRoute = async () =>
  Response.json(await listRecentEntries(siteRoot, cmsConfig, config.recentEntryCount));
