import type { z } from 'zod';
import { fieldsFromSchema } from './fields';
import { strings } from './strings';
import type { EntryValues, Field } from './types';

const isFilled = (value: unknown) => typeof value === 'string' && value.trim() !== '';

const missingAltPaths = (fields: Field[], values: EntryValues, pathPrefix: string): string[] =>
  fields.flatMap(field => {
    if (field.altKey && isFilled(values[field.key]) && !isFilled(values[field.altKey]))
      return [`${pathPrefix}${field.altKey}`];
    if (!field.itemFields || !Array.isArray(values[field.key])) return [];

    const itemFields = field.itemFields;
    return (values[field.key] as EntryValues[]).flatMap((itemValues, index) =>
      missingAltPaths(itemFields, itemValues, `${pathPrefix}${field.key}.${index}.`),
    );
  });

export const entryErrors = (schema: z.ZodObject, values: EntryValues): Record<string, string> => {
  const errors: Record<string, string> = {};
  for (const issue of schema.safeParse(values).error?.issues ?? []) {
    errors[issue.path.join('.')] ??= issue.message;
  }
  for (const path of missingAltPaths(fieldsFromSchema(schema), values, '')) {
    errors[path] = strings.altRequired;
  }
  return errors;
};
