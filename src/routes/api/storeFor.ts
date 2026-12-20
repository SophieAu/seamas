import { siteRoot } from 'virtual:seamas/config';
import type { FileStore } from '../../fileStore';
import { githubStore } from '../../githubStore';
import { localStore } from '../../localStore';
import { githubAccessFor } from './githubAccessFor';

// Local mode works on the site's files; online, each editor works on their own draft branch.
export const storeFor = async (locals: App.Locals): Promise<FileStore> => {
  if (import.meta.env.DEV) return localStore(siteRoot);
  return githubStore(await githubAccessFor(locals));
};
