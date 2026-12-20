import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { emptyValues, withoutEmptyOptionals } from './entryValues';
import { fieldsFromSchema } from './fields';

describe('emptyValues', () => {
  it('starts each field empty, so a new info box passes a schema of plain strings', () => {
    const schema = z.object({
      img: z.string().meta({ widget: 'image' }),
      imgAlt: z.string(),
      text: z.string().meta({ widget: 'markdown' }),
      isSubpage: z.boolean(),
      author: z.array(z.string()),
    });

    const values = emptyValues(fieldsFromSchema(schema));

    expect(values).toEqual({ img: '', imgAlt: '', text: '', isSubpage: false, author: [] });
    expect(schema.safeParse(values).success).toBe(true);
  });

  it('starts a new entry as a draft, even when the schema defaults to published', () => {
    const schema = z.object({ published: z.boolean().default(true) });

    expect(emptyValues(fieldsFromSchema(schema))).toEqual({ published: false });
  });

  it('starts a date field on today’s local date, late in the evening too', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 20, 23, 30));

    const values = emptyValues(fieldsFromSchema(z.object({ date: z.coerce.date() })));

    expect(values).toEqual({ date: '2026-12-20' });
    vi.useRealTimers();
  });
});

describe('withoutEmptyOptionals', () => {
  it('drops empty optional fields and keeps empty required ones, in array items too', () => {
    const fields = fieldsFromSchema(
      z.object({
        title: z.string(),
        website: z.url().optional(),
        links: z.array(z.object({ label: z.string(), url: z.url().optional() })),
      }),
    );

    const values = withoutEmptyOptionals(fields, {
      title: '',
      website: '',
      links: [{ label: 'Blog', url: '' }],
    });

    expect(values).toEqual({ title: '', links: [{ label: 'Blog' }] });
  });
});
