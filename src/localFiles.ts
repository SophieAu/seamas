import { mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { basename, extname, join } from 'node:path';
import { config } from './config';
import { fieldsFromSchema } from './fields';
import { freeName, idFromSlugTemplate, idFromTime, slugify } from './fileNames';
import { notifyFileChange } from './fileWatcher';
import { entryFromMarkdown, markdownFromEntry } from './markdownFile';
import { entriesUsing } from './mediaUsage';
import { doesReference, withReferenceRenamed } from './references';
import type { Collection, Entry, EntryFile, EntrySummary, MediaFile, SeamasConfig } from './types';

const MARKDOWN_EXTENSION = '.md';
const ID_REGEX = /^[\w-]+$/;

const entryPath = (siteRoot: string, collection: Collection, id?: string) => {
  if (collection.kind === 'singleton') return join(siteRoot, collection.file);
  if (!id || !ID_REGEX.test(id)) throw new Error(`"${id}" is not a valid entry id.`);
  return join(siteRoot, collection.folder, `${id}${MARKDOWN_EXTENSION}`);
};

const titleOf = (entry: Entry, fallback: string) =>
  typeof entry.values.title === 'string' && entry.values.title ? entry.values.title : fallback;

const readEntryFile = async (
  siteRoot: string,
  collectionKey: string,
  collection: Collection,
  id = '',
): Promise<EntryFile> => {
  const path = entryPath(siteRoot, collection, id || undefined);
  const markdown = await readFile(path, 'utf8');
  const entry = entryFromMarkdown(markdown);
  const summary: EntrySummary = {
    collection: collectionKey,
    id,
    title: titleOf(entry, id || collection.label),
    modified: (await stat(path)).mtimeMs,
    isDraft: entry.values[config.publishedKey] === false,
  };
  return { summary, markdown };
};

const listIds = async (siteRoot: string, folder: string) =>
  (await readdir(join(siteRoot, folder)))
    .filter(name => extname(name) === MARKDOWN_EXTENSION)
    .map(name => name.slice(0, -MARKDOWN_EXTENSION.length));

const listCollectionFiles = async (
  siteRoot: string,
  collectionKey: string,
  collection: Collection,
) => {
  if (collection.kind === 'singleton')
    return [await readEntryFile(siteRoot, collectionKey, collection)];

  const ids = await listIds(siteRoot, collection.folder);
  return Promise.all(ids.map(id => readEntryFile(siteRoot, collectionKey, collection, id)));
};

const listAllEntryFiles = async (siteRoot: string, seamasConfig: SeamasConfig) =>
  (
    await Promise.all(
      Object.entries(seamasConfig.collections).map(([key, collection]) =>
        listCollectionFiles(siteRoot, key, collection),
      ),
    )
  ).flat();

const byNewest = (first: EntrySummary, second: EntrySummary) => second.modified - first.modified;

export const listEntries = async (
  siteRoot: string,
  collectionKey: string,
  collection: Collection,
) =>
  (await listCollectionFiles(siteRoot, collectionKey, collection))
    .map(entryFile => entryFile.summary)
    .sort(byNewest);

export const listRecentEntries = async (
  siteRoot: string,
  seamasConfig: SeamasConfig,
  count: number,
) =>
  (await listAllEntryFiles(siteRoot, seamasConfig))
    .map(entryFile => entryFile.summary)
    .sort(byNewest)
    .slice(0, count);

export const readEntry = async (siteRoot: string, collection: Collection, id?: string) =>
  entryFromMarkdown(await readFile(entryPath(siteRoot, collection, id), 'utf8'));

const newEntryId = async (siteRoot: string, collection: Collection, entry: Entry) => {
  if (collection.kind === 'singleton') throw new Error(`"${collection.label}" has only one entry.`);

  const id = collection.slug
    ? idFromSlugTemplate(collection.slug, entry.values)
    : idFromTime(new Date());
  const takenNames = (await listIds(siteRoot, collection.folder)).map(
    takenId => `${takenId}${MARKDOWN_EXTENSION}`,
  );
  return freeName(id, MARKDOWN_EXTENSION, takenNames).slice(0, -MARKDOWN_EXTENSION.length);
};

export const writeEntry = async (
  siteRoot: string,
  collection: Collection,
  entry: Entry,
  id?: string,
) => {
  const savedId =
    collection.kind === 'list' && !id ? await newEntryId(siteRoot, collection, entry) : id;
  await writeFile(entryPath(siteRoot, collection, savedId), markdownFromEntry(entry));
  return savedId;
};

export const deleteEntry = async (siteRoot: string, collection: Collection, id: string) => {
  await rm(entryPath(siteRoot, collection, id));
};

const listReferencingEntries = async (
  siteRoot: string,
  seamasConfig: SeamasConfig,
  collectionKey: string,
  id: string,
) => {
  const referencingEntries = await Promise.all(
    Object.entries(seamasConfig.collections).map(async ([key, collection]) => {
      const fields = fieldsFromSchema(collection.schema);
      const entryFiles = await listCollectionFiles(siteRoot, key, collection);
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
  siteRoot: string,
  seamasConfig: SeamasConfig,
  collectionKey: string,
  id: string,
) =>
  (await listReferencingEntries(siteRoot, seamasConfig, collectionKey, id)).map(
    ({ entryFile }) => entryFile.summary,
  );

export const renameEntry = async (
  siteRoot: string,
  seamasConfig: SeamasConfig,
  collectionKey: string,
  id: string,
  newId: string,
) => {
  const collection = seamasConfig.collections[collectionKey];
  if (collection?.kind !== 'list') throw new Error(`"${collectionKey}" entries can't be renamed.`);
  if ((await listIds(siteRoot, collection.folder)).includes(newId)) return false;

  const referencingEntries = await listReferencingEntries(
    siteRoot,
    seamasConfig,
    collectionKey,
    id,
  );
  await rename(entryPath(siteRoot, collection, id), entryPath(siteRoot, collection, newId));
  for (const referencingEntry of referencingEntries) {
    const { summary } = referencingEntry.entryFile;
    const isRenamedEntry = summary.collection === collectionKey && summary.id === id;
    const values = withReferenceRenamed(
      referencingEntry.fields,
      referencingEntry.values,
      collectionKey,
      id,
      newId,
    );
    await writeEntry(
      siteRoot,
      referencingEntry.collection,
      { values, body: referencingEntry.body },
      isRenamedEntry ? newId : summary.id || undefined,
    );
  }
  return true;
};

const mediaFolderOf = async (siteRoot: string, seamasConfig: SeamasConfig) => {
  const folder = join(siteRoot, seamasConfig.mediaDir);
  await mkdir(folder, { recursive: true });
  return folder;
};

const mediaPathOf = (seamasConfig: SeamasConfig, name: string) =>
  `${seamasConfig.publicPath}/${name}`;

const listMediaNames = async (folder: string) =>
  (await readdir(folder)).filter(name => !name.startsWith('.'));

export const listMedia = async (siteRoot: string, seamasConfig: SeamasConfig) => {
  const names = await listMediaNames(await mediaFolderOf(siteRoot, seamasConfig));
  const entryFiles = await listAllEntryFiles(siteRoot, seamasConfig);
  return names.sort().map(
    (name): MediaFile => ({
      name,
      path: mediaPathOf(seamasConfig, name),
      usedBy: entriesUsing(mediaPathOf(seamasConfig, name), entryFiles),
    }),
  );
};

export const saveMedia = async (siteRoot: string, seamasConfig: SeamasConfig, file: File) => {
  const folder = await mediaFolderOf(siteRoot, seamasConfig);
  const extension = extname(file.name);
  const name = freeName(
    slugify(basename(file.name, extension)),
    extension.toLowerCase(),
    await readdir(folder),
  );
  await writeFile(join(folder, name), Buffer.from(await file.arrayBuffer()));
  notifyFileChange('add', join(folder, name));
  return mediaPathOf(seamasConfig, name);
};

export const deleteMedia = async (siteRoot: string, seamasConfig: SeamasConfig, name: string) => {
  if (name !== basename(name)) throw new Error(`"${name}" is not a media file name.`);

  const entryFiles = await listAllEntryFiles(siteRoot, seamasConfig);
  if (entriesUsing(mediaPathOf(seamasConfig, name), entryFiles).length)
    throw new Error(`"${name}" is still in use.`);

  const path = join(await mediaFolderOf(siteRoot, seamasConfig), name);
  await rm(path);
  notifyFileChange('unlink', path);
};
