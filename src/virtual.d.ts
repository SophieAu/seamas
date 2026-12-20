/// <reference types="@clerk/astro/env" />

declare module 'virtual:seamas/config' {
  export const cmsConfig: import('./types').SeamasConfig;
  export const siteRoot: string;
  export const siteUrl: string;
}

declare module 'virtual:seamas/previews' {
  export const previewComponents: Record<
    string,
    import('astro/runtime/server/index.js').AstroComponentFactory
  >;
}
