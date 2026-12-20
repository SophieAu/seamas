import { cmsConfig, siteRoot } from 'virtual:seamas/config';
import { config } from '../../config';
import type { FileStore } from '../../fileStore';
import { githubStore } from '../../githubStore';
import { localStore } from '../../localStore';

// Read from `process.env` while the function runs, so Astro never writes them into the build.
const secretEnv = (name: string) => {
  const value = process.env[name];
  if (!value) throw new Error(`Seamas needs the ${name} environment variable.`);
  return value;
};

// Local mode works on the site's files; online, each editor works on their own draft branch.
export const storeFor = async (locals: App.Locals): Promise<FileStore> => {
  if (import.meta.env.DEV) return localStore(siteRoot);
  if (!cmsConfig.github) throw new Error('Seamas needs `github` in cms.config.ts to run online.');

  const { userId } = locals.auth();
  const user = await locals.currentUser();
  const email = user?.primaryEmailAddress?.emailAddress;
  if (!userId || !email) throw new Error('Seamas needs a signed-in editor with an email address.');

  return githubStore({
    github: cmsConfig.github,
    branch: `${config.draftBranchPrefix}${userId}`,
    author: { name: user?.fullName ?? email, email },
    clientId: secretEnv(config.githubClientIdEnv),
    // Base64, as one line, since env var fields can break the key's line breaks.
    privateKey: Buffer.from(secretEnv(config.githubPrivateKeyBase64Env), 'base64').toString('utf8'),
  });
};
