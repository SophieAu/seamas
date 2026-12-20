import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { deleteMedia, listUnpublishedChanges, renameEntry, saveMedia, writeEntry } from './content';
import type { FileChange, FileStore } from './fileStore';
import type { ListCollection, SeamasConfig } from './types';

const memoryStore = (files: Record<string, string>) => {
  const commits: { changes: FileChange[]; message: string }[] = [];
  const store: FileStore = {
    readText: async path => {
      const text = files[path];
      if (text === undefined) throw new Error(`No file ${path}`);
      return text;
    },
    listNames: async folder =>
      Object.keys(files)
        .filter(path => path.startsWith(`${folder}/`))
        .map(path => path.slice(folder.length + 1)),
    modified: async () => 0,
    apply: async (changes, message) => {
      commits.push({ changes, message });
    },
  };
  return { store, commits };
};

const posts: ListCollection = {
  kind: 'list',
  label: 'Posts',
  schema: z.object({ title: z.string() }),
  folder: 'content/posts',
  create: true,
  delete: true,
  slug: '{{slug(title)}}',
};

const seamasConfig: SeamasConfig = {
  name: 'Test',
  mediaDir: 'public/images',
  publicPath: '/images',
  collections: {
    posts,
    home: {
      kind: 'singleton',
      label: 'Home',
      file: 'content/home.md',
      schema: z.object({
        hero: z.string(),
        featured: z.string().meta({ widget: 'reference', collection: 'posts' }),
      }),
    },
  },
};

describe('writeEntry', () => {
  it('names a new entry from its slug, with a number when the name is taken', async () => {
    const { store, commits } = memoryStore({
      'content/posts/hello.md': '---\ntitle: Hello\n---\n',
    });

    const id = await writeEntry(store, posts, { values: { title: 'Hello' }, body: '' });

    expect(id).toBe('hello-2');
    expect(commits[0]?.changes.map(change => change.path)).toEqual(['content/posts/hello-2.md']);
  });
});

describe('renameEntry', () => {
  it('moves the entry and fixes the references to it, all in one commit', async () => {
    const { store, commits } = memoryStore({
      'content/posts/hello.md': '---\ntitle: Hello\n---\n',
      'content/home.md': '---\nhero: Hi\nfeatured: hello\n---\n',
    });

    await renameEntry(store, seamasConfig, 'posts', 'hello', 'greetings');

    expect(commits).toHaveLength(1);
    expect(commits[0]?.changes).toEqual([
      { path: 'content/posts/hello.md', isDeleted: true },
      { path: 'content/posts/greetings.md', content: expect.stringContaining('title: Hello') },
      { path: 'content/home.md', content: expect.stringContaining('featured: greetings') },
    ]);
  });

  it('refuses a name another entry already has', async () => {
    const { store, commits } = memoryStore({
      'content/posts/hello.md': '---\ntitle: Hello\n---\n',
      'content/posts/taken.md': '---\ntitle: Taken\n---\n',
      'content/home.md': '---\nhero: Hi\nfeatured: hello\n---\n',
    });

    expect(await renameEntry(store, seamasConfig, 'posts', 'hello', 'taken')).toBe(false);
    expect(commits).toEqual([]);
  });
});

describe('listUnpublishedChanges', () => {
  it('shows changed entries by their entry, and deleted entries and other files by path', async () => {
    const { store } = memoryStore({
      'content/posts/hello.md': '---\ntitle: Hello\n---\n',
      'content/home.md': '---\nhero: Hi\nfeatured: hello\n---\n',
    });

    const changes = await listUnpublishedChanges(store, seamasConfig, [
      { path: 'content/posts/hello.md', isDeleted: false },
      { path: 'content/home.md', isDeleted: false },
      { path: 'content/posts/old.md', isDeleted: true },
      { path: 'public/images/ship.jpg', isDeleted: false },
    ]);

    expect(changes).toEqual([
      {
        path: 'content/posts/hello.md',
        isDeleted: false,
        entry: { collection: 'posts', id: 'hello', title: 'Hello', modified: 0, isDraft: false },
      },
      {
        path: 'content/home.md',
        isDeleted: false,
        entry: { collection: 'home', id: '', title: 'Home', modified: 0, isDraft: false },
      },
      { path: 'content/posts/old.md', isDeleted: true },
      { path: 'public/images/ship.jpg', isDeleted: false },
    ]);
  });
});

describe('media', () => {
  it('saves an upload under its slugified name in the media folder', async () => {
    const { store, commits } = memoryStore({
      'content/home.md': '---\nhero: Hi\nfeatured: x\n---\n',
    });

    const path = await saveMedia(store, seamasConfig, new File(['x'], 'My Ship.PNG'));

    expect(path).toBe('/images/my-ship.png');
    expect(commits[0]?.changes[0]?.path).toBe('public/images/my-ship.png');
  });

  it('refuses to delete an image an entry uses', async () => {
    const { store, commits } = memoryStore({
      'public/images/ship.png': '',
      'content/home.md': '---\nhero: /images/ship.png\nfeatured: x\n---\n',
    });

    await expect(deleteMedia(store, seamasConfig, 'ship.png')).rejects.toThrow('in use');
    expect(commits).toEqual([]);
  });
});
