import { describe, expect, it } from 'vitest';
import { freeName, idFromSlugTemplate, idFromTime, slugify } from './fileNames';

describe('slugify', () => {
  it('lowercases, drops accents and joins words with dashes', () => {
    expect(slugify('  Crème Brûlée: The Return! ')).toBe('creme-brulee-the-return');
  });
});

describe('idFromSlugTemplate', () => {
  it('fills in plain and slugified fields', () => {
    const id = idFromSlugTemplate('{{date}}-{{slug(title)}}', {
      date: '2026-12-01',
      title: 'Hello World',
    });

    expect(id).toBe('2026-12-01-hello-world');
  });

  it('writes a date value as its day', () => {
    const id = idFromSlugTemplate('{{date}}', { date: new Date('2026-12-01T15:30:00Z') });

    expect(id).toBe('2026-12-01');
  });
});

describe('idFromTime', () => {
  it('names an entry by its creation time in UTC', () => {
    expect(idFromTime(new Date('2026-12-20T10:30:15Z'))).toBe('2026-12-20-103015');
  });
});

describe('freeName', () => {
  it('keeps the name when nothing has it', () => {
    expect(freeName('hero', '.jpg', ['logo.jpg'])).toBe('hero.jpg');
  });

  it('adds the first free number when the name is taken', () => {
    expect(freeName('hero', '.jpg', ['hero.jpg', 'hero-2.jpg'])).toBe('hero-3.jpg');
  });
});
