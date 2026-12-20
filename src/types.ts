import type { z } from 'zod';

export type EntryValues = Record<string, unknown>;

export interface Preview {
  // A path from the site root, so Seamas's preview page can import it directly and the dev
  // server adds the CSS of everything the view uses.
  component: string;
  // `never`, so each collection's props function can take its own schema's output.
  props: (entry: { data: never; html: string }) => Record<string, unknown>;
}

export interface SingletonCollection {
  kind: 'singleton';
  label: string;
  schema: z.ZodObject;
  file: string;
  body?: boolean;
  settings?: boolean;
  preview?: Preview;
}

export interface ListCollection {
  kind: 'list';
  label: string;
  schema: z.ZodObject;
  folder: string;
  create: boolean;
  delete: boolean;
  slug?: string;
  body?: boolean;
  preview?: Preview;
}

export type Collection = SingletonCollection | ListCollection;

export interface GitHubConfig {
  // `owner/name`
  repo: string;
  // The production branch that Publish merges into.
  branch: string;
}

export interface SeamasConfig {
  name: string;
  mediaDir: string;
  publicPath: string;
  // Only needed on the built site; local mode works on the site's files.
  github?: GitHubConfig;
  collections: Record<string, Collection>;
}

export type Control =
  | 'text'
  | 'markdown'
  | 'toggle'
  | 'select'
  | 'date'
  | 'image'
  | 'reference'
  | 'stringList'
  | 'objectList';

export interface Field {
  key: string;
  label: string;
  control: Control;
  isOptional: boolean;
  options?: string[];
  altKey?: string;
  referenceCollection?: string;
  itemFields?: Field[];
}

export interface Entry {
  values: EntryValues;
  body: string;
}

export interface EntrySummary {
  collection: string;
  id: string;
  title: string;
  modified: number;
  isDraft: boolean;
}

export type PublishOutcome = 'published' | 'unchanged' | 'conflict';

// A file the editor changed since the last Publish, with its entry if it is one that still exists.
export interface UnpublishedChange {
  path: string;
  isDeleted: boolean;
  entry?: EntrySummary;
}

export interface EntryFile {
  summary: EntrySummary;
  markdown: string;
}

export interface MediaFile {
  name: string;
  path: string;
  usedBy: EntrySummary[];
}

export type Screen =
  | { name: 'home' }
  | { name: 'media' }
  | { name: 'entries'; collection: string }
  | { name: 'entry'; collection: string; id?: string };

declare module 'zod' {
  interface GlobalMeta {
    widget?: 'markdown' | 'image' | 'reference';
    collection?: string;
  }
}
