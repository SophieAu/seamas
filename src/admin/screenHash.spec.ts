import { describe, expect, it } from 'vitest';
import type { Screen } from '../types';
import { hashFromScreen, screenFromHash } from './screenHash';

const screens: Screen[] = [
  { name: 'home' },
  { name: 'media' },
  { name: 'entries', collection: 'posts' },
  { name: 'entry', collection: 'home' },
  { name: 'entry', collection: 'posts', id: '2026-12-01-hello-world' },
  { name: 'entry', collection: 'posts' },
];

describe('screen hashes', () => {
  it('reads back every screen it writes', () => {
    for (const screen of screens) {
      expect(screenFromHash(hashFromScreen(screen))).toEqual(screen);
    }
  });

  it('writes an entry as its collection and id', () => {
    expect(hashFromScreen({ name: 'entry', collection: 'posts', id: 'hello' })).toBe(
      '#/entry/posts/hello',
    );
  });

  it('opens Home for an empty or unknown hash', () => {
    expect(screenFromHash('')).toEqual({ name: 'home' });
    expect(screenFromHash('#/nonsense')).toEqual({ name: 'home' });
  });
});
