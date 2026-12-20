import { cmsConfig } from 'virtual:seamas/config';
import type { APIRoute } from 'astro';
import { isSignedIn, signedOutResponse } from '../../auth';
import { deleteMedia, listMedia, saveMedia } from '../../content';
import { storeFor } from './storeFor';

export const GET: APIRoute = async ({ locals }) => {
  if (!isSignedIn(locals)) return signedOutResponse();

  return Response.json(await listMedia(await storeFor(locals), cmsConfig));
};

export const POST: APIRoute = async ({ request, locals }) => {
  if (!isSignedIn(locals)) return signedOutResponse();

  const file = (await request.formData()).get('file');
  if (!(file instanceof File)) return new Response(null, { status: 400 });

  return Response.json({ path: await saveMedia(await storeFor(locals), cmsConfig, file) });
};

export const DELETE: APIRoute = async ({ url, locals }) => {
  if (!isSignedIn(locals)) return signedOutResponse();

  await deleteMedia(await storeFor(locals), cmsConfig, url.searchParams.get('name') ?? '');
  return new Response(null, { status: 204 });
};
