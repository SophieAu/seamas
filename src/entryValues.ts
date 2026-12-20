import type { EntryValues, Field } from './types';

const todayAsText = () => {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${today.getFullYear()}-${month}-${day}`;
};

const emptyValueFor = (field: Field) => {
  if (field.control === 'toggle') return false;
  if (field.control === 'date') return todayAsText();
  if (field.control === 'stringList' || field.control === 'objectList') return [];
  return '';
};

export const emptyValues = (fields: Field[]): EntryValues =>
  Object.fromEntries(
    fields.flatMap(field => {
      const entries: [string, unknown][] = [[field.key, emptyValueFor(field)]];
      if (field.altKey) entries.push([field.altKey, '']);
      return entries;
    }),
  );

export const withoutEmptyOptionals = (fields: Field[], values: EntryValues): EntryValues => {
  const cleanValues = { ...values };
  for (const field of fields) {
    const value = cleanValues[field.key];
    if (field.isOptional && value === '') delete cleanValues[field.key];
    if (field.itemFields && Array.isArray(value)) {
      const itemFields = field.itemFields;
      cleanValues[field.key] = value.map(itemValues =>
        withoutEmptyOptionals(itemFields, itemValues),
      );
    }
  }
  return cleanValues;
};
