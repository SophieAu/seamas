import type { EntryValues, Field } from './types';

const isReferenceTo = (field: Field, collection: string) =>
  field.control === 'reference' && field.referenceCollection === collection;

const itemsOf = (field: Field, values: EntryValues) => {
  const value = values[field.key];
  return field.itemFields && Array.isArray(value) ? (value as EntryValues[]) : [];
};

export const doesReference = (
  fields: Field[],
  values: EntryValues,
  collection: string,
  id: string,
): boolean =>
  fields.some(
    field =>
      (isReferenceTo(field, collection) && values[field.key] === id) ||
      itemsOf(field, values).some(itemValues =>
        doesReference(field.itemFields ?? [], itemValues, collection, id),
      ),
  );

export const withReferenceRenamed = (
  fields: Field[],
  values: EntryValues,
  collection: string,
  oldId: string,
  newId: string,
): EntryValues => {
  const renamedValues = { ...values };
  for (const field of fields) {
    if (isReferenceTo(field, collection) && values[field.key] === oldId)
      renamedValues[field.key] = newId;
    if (field.itemFields && Array.isArray(values[field.key])) {
      const itemFields = field.itemFields;
      renamedValues[field.key] = itemsOf(field, values).map(itemValues =>
        withReferenceRenamed(itemFields, itemValues, collection, oldId, newId),
      );
    }
  }
  return renamedValues;
};
