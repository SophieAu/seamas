import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { fieldsFromSchema } from './fields';

describe('fieldsFromSchema', () => {
  it('maps each field type to its control, in schema order', () => {
    const schema = z.object({
      title: z.string(),
      website: z.url(),
      published: z.boolean(),
      category: z.enum(['game', 'film']),
      date: z.coerce.date(),
      heroText: z.string().meta({ widget: 'markdown' }),
      heroImage: z.string().meta({ widget: 'image' }),
      author: z.array(z.string()),
    });

    expect(fieldsFromSchema(schema).map(field => [field.key, field.control])).toEqual([
      ['title', 'text'],
      ['website', 'text'],
      ['published', 'toggle'],
      ['category', 'select'],
      ['date', 'date'],
      ['heroText', 'markdown'],
      ['heroImage', 'image'],
      ['author', 'stringList'],
    ]);
  });

  it('labels a field from its key', () => {
    const [field] = fieldsFromSchema(z.object({ platformName: z.string() }));

    expect(field?.label).toBe('Platform name');
  });

  it('gives a select the enum values as options', () => {
    const [field] = fieldsFromSchema(z.object({ category: z.enum(['game', 'film']) }));

    expect(field?.options).toEqual(['game', 'film']);
  });

  it('marks optional and defaulted fields as optional, and keeps the inner control', () => {
    const fields = fieldsFromSchema(
      z.object({
        subtitle: z.string().meta({ widget: 'markdown' }).optional(),
        isSubpage: z.boolean().default(false),
        title: z.string(),
      }),
    );

    expect(fields.map(field => [field.control, field.isOptional])).toEqual([
      ['markdown', true],
      ['toggle', true],
      ['text', false],
    ]);
  });

  it('folds an image field and its alt field into one image box', () => {
    const fields = fieldsFromSchema(
      z.object({
        heroLogo: z.string().meta({ widget: 'image' }),
        heroLogoAlt: z.string(),
      }),
    );

    expect(fields).toHaveLength(1);
    expect(fields[0]?.altKey).toBe('heroLogoAlt');
  });

  it('gives an array of objects a card with the item fields', () => {
    const [field] = fieldsFromSchema(
      z.object({
        infoBoxes: z.array(
          z.object({
            img: z.string().meta({ widget: 'image' }),
            imgAlt: z.string(),
            text: z.string().meta({ widget: 'markdown' }),
          }),
        ),
      }),
    );

    expect(field?.control).toBe('objectList');
    expect(field?.itemFields?.map(itemField => [itemField.key, itemField.control])).toEqual([
      ['img', 'image'],
      ['text', 'markdown'],
    ]);
  });

  it('makes a reference field a dropdown of the collection it names', () => {
    const [field] = fieldsFromSchema(
      z.object({
        artwork: z.string().meta({ widget: 'reference', collection: 'artwork' }).optional(),
      }),
    );

    expect(field).toMatchObject({
      control: 'reference',
      referenceCollection: 'artwork',
      isOptional: true,
    });
  });

  it('throws for a field type it has no control for', () => {
    expect(() => fieldsFromSchema(z.object({ count: z.number() }))).toThrow('count');
  });
});
