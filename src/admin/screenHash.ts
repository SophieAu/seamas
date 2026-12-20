import type { Screen } from '../types';

const HASH_PREFIX = '#/';

export const hashFromScreen = (screen: Screen) => {
  const parts =
    screen.name === 'home' || screen.name === 'media'
      ? [screen.name]
      : [screen.name, screen.collection, ...('id' in screen && screen.id ? [screen.id] : [])];
  return `${HASH_PREFIX}${parts.map(encodeURIComponent).join('/')}`;
};

export const screenFromHash = (hash: string): Screen => {
  const [name, collection, id] = hash.slice(HASH_PREFIX.length).split('/').map(decodeURIComponent);

  if (name === 'media') return { name };
  if (name === 'entries' && collection) return { name, collection };
  if (name === 'entry' && collection) return id ? { name, collection, id } : { name, collection };
  return { name: 'home' };
};
