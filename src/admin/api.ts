import { config } from '../config';
import type { Entry, EntrySummary, MediaFile, PublishOutcome, UnpublishedChange } from '../types';

type SaveResponse = { id: string } | { errors: Record<string, string> };

const queryFor = (collection: string, id?: string) =>
  new URLSearchParams(id ? { collection, id } : { collection }).toString();

const jsonFrom = async <T>(response: Promise<Response>) => (await response).json() as Promise<T>;

export const fetchEntries = (collection: string) =>
  jsonFrom<EntrySummary[]>(fetch(`${config.apiPaths.entries}?${queryFor(collection)}`));

export const fetchRecentEntries = () => jsonFrom<EntrySummary[]>(fetch(config.apiPaths.recent));

export const fetchUnpublishedChanges = () =>
  jsonFrom<UnpublishedChange[]>(fetch(config.apiPaths.unpublished));

export const publish = () =>
  jsonFrom<{ outcome: PublishOutcome; branch: string }>(
    fetch(config.apiPaths.publish, { method: 'POST' }),
  );

export const fetchEntry = (collection: string, id?: string) =>
  jsonFrom<Entry>(fetch(`${config.apiPaths.entry}?${queryFor(collection, id)}`));

export const saveEntry = (collection: string, entry: Entry, id?: string) =>
  jsonFrom<SaveResponse>(
    fetch(config.apiPaths.entry, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ collection, id, ...entry }),
    }),
  );

export const fetchReferencingEntries = (collection: string, id: string) =>
  jsonFrom<EntrySummary[]>(fetch(`${config.apiPaths.references}?${queryFor(collection, id)}`));

export const renameEntry = async (collection: string, id: string, newId: string) => {
  const response = await fetch(config.apiPaths.entry, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ collection, id, newId }),
  });
  return response.ok;
};

export const deleteEntry = async (collection: string, id: string) => {
  await fetch(`${config.apiPaths.entry}?${queryFor(collection, id)}`, { method: 'DELETE' });
};

export const fetchPreview = async (collection: string, entry: Entry) => {
  const response = await fetch(config.apiPaths.preview, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ collection, ...entry }),
  });
  return response.ok ? response.text() : undefined;
};

export const fetchMedia = () => jsonFrom<MediaFile[]>(fetch(config.apiPaths.media));

export const deleteMedia = async (name: string) => {
  await fetch(`${config.apiPaths.media}?${new URLSearchParams({ name })}`, { method: 'DELETE' });
};

export const uploadMedia = async (file: File) => {
  const form = new FormData();
  form.append('file', file);
  const { path } = await jsonFrom<{ path: string }>(
    fetch(config.apiPaths.media, { method: 'POST', body: form }),
  );
  return path;
};
