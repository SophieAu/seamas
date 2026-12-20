import { cmsConfig } from 'virtual:seamas/config';
import { config } from '../../config';
import { githubRepo } from '../../githubRepo';

// Read from `process.env` while the function runs, so Astro never writes them into the build.
const secretEnv = (name: string) => {
  const value = process.env[name];
  if (!value) throw new Error(`Seamas needs the ${name} environment variable.`);
  return value;
};

// The site's repo, and the signed-in editor's draft branch in it.
export const githubAccessFor = async (locals: App.Locals) => {
  if (!cmsConfig.github) throw new Error('Seamas needs `github` in cms.config.ts to run online.');

  const { userId } = locals.auth();
  const user = await locals.currentUser();
  const email = user?.primaryEmailAddress?.emailAddress;
  if (!userId || !email) throw new Error('Seamas needs a signed-in editor with an email address.');

  return {
    repo: githubRepo({
      github: cmsConfig.github,
      clientId: secretEnv(config.githubClientIdEnv),
      // Base64, as one line, since env var fields can break the key's line breaks.
      privateKey: Buffer.from(secretEnv(config.githubPrivateKeyBase64Env), 'base64').toString(
        'utf8',
      ),
    }),
    branch: `${config.draftBranchPrefix}${userId}`,
    author: { name: user?.fullName ?? email, email },
  };
};
