import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { fieldsFromSchema } from './fields';
import { doesReference, withReferenceRenamed } from './references';

const artworksListFields = fieldsFromSchema(
  z.object({
    featured: z.string().meta({ widget: 'reference', collection: 'artwork' }).optional(),
    news: z.string().meta({ widget: 'reference', collection: 'posts' }).optional(),
    list: z.array(
      z.object({ artwork: z.string().meta({ widget: 'reference', collection: 'artwork' }) }),
    ),
  }),
);

const values = {
  featured: 'valentine',
  news: 'the_chain',
  list: [{ artwork: 'the_chain' }, { artwork: 'valentine' }],
};

describe('doesReference', () => {
  it('finds a reference inside a list of objects', () => {
    expect(doesReference(artworksListFields, values, 'artwork', 'the_chain')).toBe(true);
  });

  it('ignores the same id in a reference to another collection', () => {
    const newsOnly = { news: 'the_chain', list: [] };

    expect(doesReference(artworksListFields, newsOnly, 'artwork', 'the_chain')).toBe(false);
  });
});

describe('withReferenceRenamed', () => {
  it('renames every reference to the entry, and only those', () => {
    expect(
      withReferenceRenamed(artworksListFields, values, 'artwork', 'valentine', 'heart'),
    ).toEqual({
      featured: 'heart',
      news: 'the_chain',
      list: [{ artwork: 'the_chain' }, { artwork: 'heart' }],
    });
  });
});
