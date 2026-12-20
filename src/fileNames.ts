import type { EntryValues } from './types';

const TEMPLATE_PART_REGEX = /\{\{(slug\()?(\w+)\)?\}\}/g;

export const slugify = (text: string) =>
  text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const textFromValue = (value: unknown) =>
  value instanceof Date ? value.toISOString().slice(0, 10) : String(value ?? '');

export const idFromSlugTemplate = (template: string, values: EntryValues) =>
  template.replace(TEMPLATE_PART_REGEX, (_part, slugCall: string | undefined, key: string) => {
    const text = textFromValue(values[key]);
    return slugCall ? slugify(text) : text;
  });

export const idFromTime = (time: Date) => {
  const [day, clock] = time.toISOString().split('T');
  return `${day}-${clock?.slice(0, 8).replaceAll(':', '')}`;
};

export const freeName = (name: string, extension: string, takenNames: string[]) => {
  let candidate = `${name}${extension}`;
  for (let number = 2; takenNames.includes(candidate); number++) {
    candidate = `${name}-${number}${extension}`;
  }
  return candidate;
};
