import { describe, expect, it } from 'vitest';
import { entriesUsing } from './mediaUsage';
import type { EntryFile } from './types';

const entryFile = (id: string, markdown: string): EntryFile => ({
  summary: { collection: 'posts', id, title: id, modified: 0, isDraft: false },
  markdown,
});

describe('entriesUsing', () => {
  it('finds the entries that mention the image, in frontmatter or body', () => {
    const entryFiles = [
      entryFile('home', '---\nheroImage: /images/hero.jpg\n---\n'),
      entryFile('post', '---\ntitle: Hi\n---\n\n![A ship](/images/hero.jpg)\n'),
      entryFile('other', '---\nheroImage: /images/logo.png\n---\n'),
    ];

    expect(entriesUsing('/images/hero.jpg', entryFiles).map(summary => summary.id)).toEqual([
      'home',
      'post',
    ]);
  });

  it('doesn’t count an image whose name only starts the same', () => {
    const entryFiles = [entryFile('home', '---\nheroImage: /images/hero-2.jpg\n---\n')];

    expect(entriesUsing('/images/hero.jpg', entryFiles)).toEqual([]);
  });
});
