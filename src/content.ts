import { basename, extname } from 'node:path';
import { config } from './config';
import type { ChangedFile } from './draftBranch';
import { fieldsFromSchema } from './fields';
import { freeName, idFromSlugTemplate, idFromTime, slugify } from './fileNames';
import type { FileChange, FileStore } from './fileStore';
import { entryFromMarkdown, markdownFromEntry } from './markdownFile';
import { entriesUsing } from './mediaUsage';
import { doesReference, withReferenceRenamed } from './references';
import type {
  Collection,
  Entry,
  EntryFile,
  EntrySummary,
  MediaFile,
  SeamasConfig,
  UnpublishedChange,
} from './types';

const MARKDOWN_EXTENSION = '.md';
const ID_REGEX = /^[\w-]+$/;

const entryPath = (collection: Collection, id?: string) => {
  if (collection.kind === 'singleton') return collection.file;
  if (!id || !ID_REGEX.test(id)) throw new Error(`"${id}" is not a valid entry id.`);
  return `${collection.folder}/${id}${MARKDOWN_EXTENSION}`;
};

const titleOf = (entry: Entry, fallback: string) =>
  typeof entry.values.title === 'string' && entry.values.title ? entry.values.title : fallback;

const readEntryFile = async (
  store: FileStore,
  collectionKey: string,
  collection: Collection,
  id = '',
): Promise<EntryFile> => {
  const path = entryPath(collection, id || undefined);
  const markdown = await store.readText(path);
  const entry = entryFromMarkdown(markdown);
  const summary: EntrySummary = {
    collection: collectionKey,
    id,
    title: titleOf(entry, id || collection.label),
    modified: await store.modified(path),
    isDraft: entry.values[config.publishedKey] === false,
  };
  return { summary, markdown };
};

const listIds = async (store: FileStore, folder: string) =>
  (await store.listNames(folder))
    .filter(name => extname(name) === MARKDOWN_EXTENSION)
    .map(name => name.slice(0, -MARKDOWN_EXTENSION.length));

const listCollectionFiles = async (
  store: FileStore,
  collectionKey: string,
  collection: Collection,
) => {
  if (collection.kind === 'singleton')
    return [await readEntryFile(store, collectionKey, collection)];

  const ids = await listIds(store, collection.folder);
  return Promise.all(ids.map(id => readEntryFile(store, collectionKey, collection, id)));
};

const listAllEntryFiles = async (store: FileStore, seamasConfig: SeamasConfig) =>
  (
    await Promise.all(
      Object.entries(seamasConfig.collections).map(([key, collection]) =>
        listCollectionFiles(store, key, collection),
      ),
    )
  ).flat();

const byNewest = (first: EntrySummary, second: EntrySummary) => second.modified - first.modified;

export const listEntries = async (
  store: FileStore,
  collectionKey: string,
  collection: Collection,
) =>
  (await listCollectionFiles(store, collectionKey, collection))
    .map(entryFile => entryFile.summary)
    .sort(byNewest);

export const listRecentEntries = async (
  store: FileStore,
  seamasConfig: SeamasConfig,
  count: number,
) =>
  (await listAllEntryFiles(store, seamasConfig))
    .map(entryFile => entryFile.summary)
    .sort(byNewest)
    .slice(0, count);

export const readEntry = async (store: FileStore, collection: Collection, id?: string) =>
  entryFromMarkdown(await store.readText(entryPath(collection, id)));

const newEntryId = async (store: FileStore, collection: Collection, entry: Entry) => {
  if (collection.kind === 'singleton') throw new Error(`"${collection.label}" has only one entry.`);

  const id = collection.slug
    ? idFromSlugTemplate(collection.slug, entry.values)
    : idFromTime(new Date());
  const takenNames = (await listIds(store, collection.folder)).map(
    takenId => `${takenId}${MARKDOWN_EXTENSION}`,
  );
  return freeName(id, MARKDOWN_EXTENSION, takenNames).slice(0, -MARKDOWN_EXTENSION.length);
};

const entryChange = (collection: Collection, entry: Entry, id?: string): FileChange => ({
  path: entryPath(collection, id),
  content: markdownFromEntry(entry),
});

export const writeEntry = async (
  store: FileStore,
  collection: Collection,
  entry: Entry,
  id?: string,
) => {
  const savedId =
    collection.kind === 'list' && !id ? await newEntryId(store, collection, entry) : id;
  const change = entryChange(collection, entry, savedId);
  await store.apply([change], `Save ${change.path}`);
  return savedId;
};

export const deleteEntry = async (store: FileStore, collection: Collection, id: string) => {
  const path = entryPath(collection, id);
  await store.apply([{ path, isDeleted: true }], `Delete ${path}`);
};

const listReferencingEntries = async (
  store: FileStore,
  seamasConfig: SeamasConfig,
  collectionKey: string,
  id: string,
) => {
  const referencingEntries = await Promise.all(
    Object.entries(seamasConfig.collections).map(async ([key, collection]) => {
      const fields = fieldsFromSchema(collection.schema);
      const entryFiles = await listCollectionFiles(store, key, collection);
      return entryFiles
        .map(entryFile => ({
          collection,
          fields,
          entryFile,
          ...entryFromMarkdown(entryFile.markdown),
        }))
        .filter(({ values }) => doesReference(fields, values, collectionKey, id));
    }),
  );
  return referencingEntries.flat();
};

export const listReferencingSummaries = async (
  store: FileStore,
  seamasConfig: SeamasConfig,
  collectionKey: string,
  id: string,
) =>
  (await listReferencingEntries(store, seamasConfig, collectionKey, id)).map(
    ({ entryFile }) => entryFile.summary,
  );

export const renameEntry = async (
  store: FileStore,
  seamasConfig: SeamasConfig,
  collectionKey: string,
  id: string,
  newId: string,
) => {
  const collection = seamasConfig.collections[collectionKey];
  if (collection?.kind !== 'list') throw new Error(`"${collectionKey}" entries can't be renamed.`);
  if ((await listIds(store, collection.folder)).includes(newId)) return false;

  const oldPath = entryPath(collection, id);
  const referencingEntries = await listReferencingEntries(store, seamasConfig, collectionKey, id);
  const renamedEntry = referencingEntries.find(
    ({ entryFile }) =>
      entryFile.summary.collection === collectionKey && entryFile.summary.id === id,
  );
  const referenceChanges = referencingEntries
    .filter(referencingEntry => referencingEntry !== renamedEntry)
    .map(referencingEntry =>
      entryChange(
        referencingEntry.collection,
        {
          values: withReferenceRenamed(
            referencingEntry.fields,
            referencingEntry.values,
            collectionKey,
            id,
            newId,
          ),
          body: referencingEntry.body,
        },
        referencingEntry.entryFile.summary.id || undefined,
      ),
    );
  const renamedContent = renamedEntry
    ? markdownFromEntry({
        values: withReferenceRenamed(
          renamedEntry.fields,
          renamedEntry.values,
          collectionKey,
          id,
          newId,
        ),
        body: renamedEntry.body,
      })
    : await store.readText(oldPath);

  await store.apply(
    [
      { path: oldPath, isDeleted: true },
      { path: entryPath(collection, newId), content: renamedContent },
      ...referenceChanges,
    ],
    `Rename ${oldPath} to ${newId}`,
  );
  return true;
};

const entryIdOf = (collection: Collection, path: string) => {
  if (collection.kind === 'singleton') return path === collection.file ? '' : undefined;
  if (!path.startsWith(`${collection.folder}/`) || extname(path) !== MARKDOWN_EXTENSION) return;
  const id = path.slice(collection.folder.length + 1, -MARKDOWN_EXTENSION.length);
  return ID_REGEX.test(id) ? id : undefined;
};

const unpublishedChangeOf = async (
  store: FileStore,
  seamasConfig: SeamasConfig,
  { path, isDeleted }: ChangedFile,
): Promise<UnpublishedChange> => {
  if (isDeleted) return { path, isDeleted };
  for (const [key, collection] of Object.entries(seamasConfig.collections)) {
    const id = entryIdOf(collection, path);
    if (id === undefined) continue;
    const { summary } = await readEntryFile(store, key, collection, id);
    return { path, isDeleted, entry: summary };
  }
  return { path, isDeleted };
};

export const listUnpublishedChanges = (
  store: FileStore,
  seamasConfig: SeamasConfig,
  changedFiles: ChangedFile[],
) => Promise.all(changedFiles.map(file => unpublishedChangeOf(store, seamasConfig, file)));

const mediaPathOf = (seamasConfig: SeamasConfig, name: string) =>
  `${seamasConfig.publicPath}/${name}`;

const listMediaNames = async (store: FileStore, seamasConfig: SeamasConfig) =>
  (await store.listNames(seamasConfig.mediaDir)).filter(name => !name.startsWith('.'));

export const listMedia = async (store: FileStore, seamasConfig: SeamasConfig) => {
  const names = await listMediaNames(store, seamasConfig);
  const entryFiles = await listAllEntryFiles(store, seamasConfig);
  return names.sort().map(
    (name): MediaFile => ({
      name,
      path: mediaPathOf(seamasConfig, name),
      usedBy: entriesUsing(mediaPathOf(seamasConfig, name), entryFiles),
    }),
  );
};

export const saveMedia = async (store: FileStore, seamasConfig: SeamasConfig, file: File) => {
  const extension = extname(file.name);
  const name = freeName(
    slugify(basename(file.name, extension)),
    extension.toLowerCase(),
    await store.listNames(seamasConfig.mediaDir),
  );
  const path = `${seamasConfig.mediaDir}/${name}`;
  await store.apply(
    [{ path, content: new Uint8Array(await file.arrayBuffer()) }],
    `Upload ${path}`,
  );
  return mediaPathOf(seamasConfig, name);
};

export const deleteMedia = async (store: FileStore, seamasConfig: SeamasConfig, name: string) => {
  if (name !== basename(name)) throw new Error(`"${name}" is not a media file name.`);

  const entryFiles = await listAllEntryFiles(store, seamasConfig);
  if (entriesUsing(mediaPathOf(seamasConfig, name), entryFiles).length)
    throw new Error(`"${name}" is still in use.`);

  const path = `${seamasConfig.mediaDir}/${name}`;
  await store.apply([{ path, isDeleted: true }], `Delete ${path}`);
};
