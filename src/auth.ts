import { config } from './config';

// In `astro dev` (local mode) there's no sign-in; Clerk's middleware only runs on the built site.
export const isSignedIn = (locals: App.Locals) =>
  import.meta.env.DEV || locals.auth().isAuthenticated;

export const isAdminPath = (pathname: string) =>
  pathname === config.adminPath || pathname.startsWith(`${config.adminPath}/`);

export const signedOutResponse = () => new Response(null, { status: 401 });
