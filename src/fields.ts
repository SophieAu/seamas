import { z } from 'zod';
import type { Control, Field } from './types';

const ALT_SUFFIX = 'Alt';

const labelFromKey = (key: string) => {
  const words = key.replace(/([A-Z])/g, ' $1').toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

const unwrap = (schema: z.ZodType) => {
  let inner = schema;
  let isOptional = false;
  let meta = inner.meta();
  while (
    inner instanceof z.ZodOptional ||
    inner instanceof z.ZodDefault ||
    inner instanceof z.ZodNullable
  ) {
    if (!(inner instanceof z.ZodNullable)) isOptional = true;
    inner = inner.unwrap() as z.ZodType;
    meta ??= inner.meta();
  }
  return { inner, isOptional, meta };
};

const fieldFromSchema = (key: string, schema: z.ZodType): Field => {
  const { inner, isOptional, meta } = unwrap(schema);
  const field = (control: Control, extra: Partial<Field> = {}): Field => ({
    key,
    label: labelFromKey(key),
    control,
    isOptional,
    ...extra,
  });

  if (meta?.widget === 'reference')
    return field('reference', { referenceCollection: meta.collection });
  if (meta?.widget) return field(meta.widget);
  if (inner.def.type === 'string') return field('text');
  if (inner instanceof z.ZodBoolean) return field('toggle');
  if (inner instanceof z.ZodDate) return field('date');
  if (inner instanceof z.ZodEnum) return field('select', { options: inner.options.map(String) });
  if (inner instanceof z.ZodArray) {
    const element = unwrap(inner.element as z.ZodType).inner;
    if (element.def.type === 'string') return field('stringList');
    if (element instanceof z.ZodObject)
      return field('objectList', { itemFields: fieldsFromSchema(element) });
  }
  throw new Error(`Seamas has no control for the field "${key}".`);
};

export const fieldsFromSchema = (schema: z.ZodObject): Field[] => {
  const fields = Object.entries(schema.shape).map(([key, fieldSchema]) =>
    fieldFromSchema(key, fieldSchema as z.ZodType),
  );
  const altKeys = fields
    .filter(field => field.control === 'image')
    .map(field => `${field.key}${ALT_SUFFIX}`)
    .filter(altKey => altKey in schema.shape);

  return fields
    .filter(field => !altKeys.includes(field.key))
    .map(field =>
      altKeys.includes(`${field.key}${ALT_SUFFIX}`)
        ? { ...field, altKey: `${field.key}${ALT_SUFFIX}` }
        : field,
    );
};
