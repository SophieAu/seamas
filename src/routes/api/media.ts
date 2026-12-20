import { cmsConfig, siteRoot } from 'virtual:seamas/config';
import type { APIRoute } from 'astro';
import { deleteMedia, listMedia, saveMedia } from '../../localFiles';

export const GET: APIRoute = async () => Response.json(await listMedia(siteRoot, cmsConfig));

export const POST: APIRoute = async ({ request }) => {
  const file = (await request.formData()).get('file');
  if (!(file instanceof File)) return new Response(null, { status: 400 });

  return Response.json({ path: await saveMedia(siteRoot, cmsConfig, file) });
};

export const DELETE: APIRoute = async ({ url }) => {
  await deleteMedia(siteRoot, cmsConfig, url.searchParams.get('name') ?? '');
  return new Response(null, { status: 204 });
};
