import { describe, expect, it } from 'vitest';
import { entryFromMarkdown, markdownFromEntry } from './markdownFile';

describe('entryFromMarkdown', () => {
  it('splits the frontmatter values from the body', () => {
    const entry = entryFromMarkdown('---\ntitle: Hello\nauthor:\n  - Ana\n---\n\n# Hi\n');

    expect(entry).toEqual({ values: { title: 'Hello', author: ['Ana'] }, body: '# Hi\n' });
  });

  it('keeps dates as the text they were written as', () => {
    const entry = entryFromMarkdown('---\ndate: 2026-12-01\n---\n');

    expect(entry.values.date).toBe('2026-12-01');
  });

  it('reads a file without frontmatter as body only', () => {
    expect(entryFromMarkdown('Just text\n')).toEqual({ values: {}, body: 'Just text\n' });
  });
});

describe('markdownFromEntry', () => {
  it('writes the values as frontmatter above the body', () => {
    const markdown = markdownFromEntry({ values: { title: 'Hello' }, body: '# Hi\n' });

    expect(markdown).toBe('---\ntitle: Hello\n---\n\n# Hi\n');
  });

  it('writes only the frontmatter when there is no body', () => {
    expect(markdownFromEntry({ values: { title: 'Hello' }, body: '' })).toBe(
      '---\ntitle: Hello\n---\n',
    );
  });
});
