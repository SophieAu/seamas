import { mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import type { FileStore } from './fileStore';
import { notifyFileChange } from './fileWatcher';

const doesExist = async (path: string) =>
  stat(path).then(
    () => true,
    () => false,
  );

export const localStore = (siteRoot: string): FileStore => ({
  readText: path => readFile(join(siteRoot, path), 'utf8'),
  listNames: async folder => {
    const path = join(siteRoot, folder);
    return (await doesExist(path)) ? readdir(path) : [];
  },
  modified: async path => (await stat(join(siteRoot, path))).mtimeMs,
  apply: async changes => {
    for (const change of changes) {
      const path = join(siteRoot, change.path);
      if ('isDeleted' in change) {
        await rm(path);
        notifyFileChange('unlink', path);
        continue;
      }
      const isNew = !(await doesExist(path));
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, change.content);
      // Vite only sees new public files once told, so uploads show straight away.
      if (isNew) notifyFileChange('add', path);
    }
  },
});
