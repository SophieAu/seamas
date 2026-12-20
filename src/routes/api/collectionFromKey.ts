import { cmsConfig } from 'virtual:seamas/config';

export const collectionFromKey = (key: string | null) => {
  const collection = key ? cmsConfig.collections[key] : undefined;
  if (!collection) throw new Error(`There is no collection "${key}".`);
  return collection;
};
