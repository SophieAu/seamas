import { cmsConfig } from 'virtual:seamas/config';
import type { APIRoute } from 'astro';
import { isSignedIn, signedOutResponse } from '../../auth';
import { deleteEntry, readEntry, renameEntry, writeEntry } from '../../content';
import type { Entry } from '../../types';
import { entryErrors } from '../../validation';
import { collectionFromKey } from './collectionFromKey';
import { storeFor } from './storeFor';

type SaveRequest = Entry & { collection: string; id?: string };
type RenameRequest = { collection: string; id: string; newId: string };

export const GET: APIRoute = async ({ url, locals }) => {
  if (!isSignedIn(locals)) return signedOutResponse();

  const collection = collectionFromKey(url.searchParams.get('collection'));
  return Response.json(
    await readEntry(await storeFor(locals), collection, url.searchParams.get('id') ?? undefined),
  );
};

export const POST: APIRoute = async ({ request, locals }) => {
  if (!isSignedIn(locals)) return signedOutResponse();

  const { collection: key, id, values, body }: SaveRequest = await request.json();
  const collection = collectionFromKey(key);
  if (collection.kind === 'list' && !id && !collection.create)
    return new Response(null, { status: 405 });

  const errors = entryErrors(collection.schema, values);
  if (Object.keys(errors).length) return Response.json({ errors }, { status: 422 });

  return Response.json({
    id: await writeEntry(await storeFor(locals), collection, { values, body }, id),
  });
};

export const PATCH: APIRoute = async ({ request, locals }) => {
  if (!isSignedIn(locals)) return signedOutResponse();

  const { collection: key, id, newId }: RenameRequest = await request.json();
  const isRenamed = await renameEntry(await storeFor(locals), cmsConfig, key, id, newId);
  return new Response(null, { status: isRenamed ? 204 : 409 });
};

export const DELETE: APIRoute = async ({ url, locals }) => {
  if (!isSignedIn(locals)) return signedOutResponse();

  const collection = collectionFromKey(url.searchParams.get('collection'));
  if (collection.kind !== 'list' || !collection.delete) return new Response(null, { status: 405 });

  await deleteEntry(await storeFor(locals), collection, url.searchParams.get('id') ?? '');
  return new Response(null, { status: 204 });
};
