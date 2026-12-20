import type { EntryFile, EntrySummary } from './types';

export const entriesUsing = (mediaPath: string, entryFiles: EntryFile[]): EntrySummary[] =>
  entryFiles
    .filter(entryFile => entryFile.markdown.includes(mediaPath))
    .map(entryFile => entryFile.summary);
