import { defineMiddleware } from 'astro:middleware';
import { clerkMiddleware } from '@clerk/astro/server';
import { isAdminPath } from './auth';

const clerk = clerkMiddleware();

// Only Seamas's own routes go through Clerk, so the site's public pages never load it.
export const onRequest = defineMiddleware((context, next) =>
  isAdminPath(context.url.pathname) ? clerk(context, next) : next(),
);
