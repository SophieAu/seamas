export type FileChange =
  { path: string; content: string | Uint8Array } | { path: string; isDeleted: true };

// Where the site's files live: the disk in local mode, a GitHub branch online. Paths are from
// the site root, with `/`.
export interface FileStore {
  readText: (path: string) => Promise<string>;
  // File names in a folder, or none if the folder doesn't exist.
  listNames: (folder: string) => Promise<string[]>;
  modified: (path: string) => Promise<number>;
  // All changes together: one commit on GitHub.
  apply: (changes: FileChange[], message: string) => Promise<void>;
}
