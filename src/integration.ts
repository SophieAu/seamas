import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';
import { config } from './config';
import { storeFileChangeNotifier } from './fileWatcher';
import { storeMarkdownRenderer } from './markdown';
import type { SeamasConfig } from './types';

const RESOLVED_VIRTUAL_CONFIG_ID = `\0${config.virtualConfigId}`;
const RESOLVED_VIRTUAL_PREVIEWS_ID = `\0${config.virtualPreviewsId}`;

type DevServer = Parameters<
  NonNullable<AstroIntegration['hooks']['astro:server:setup']>
>[0]['server'];

const routes = [
  { pattern: config.adminPath, entrypoint: './routes/admin.astro' },
  { pattern: config.apiPaths.entries, entrypoint: './routes/api/entries.ts' },
  { pattern: config.apiPaths.entry, entrypoint: './routes/api/entry.ts' },
  { pattern: config.apiPaths.media, entrypoint: './routes/api/media.ts' },
  { pattern: config.apiPaths.recent, entrypoint: './routes/api/recent.ts' },
  { pattern: config.apiPaths.references, entrypoint: './routes/api/references.ts' },
];

// The preview page imports views through the dev server, so it only exists in local mode for now.
const localModeRoutes = [
  { pattern: config.apiPaths.preview, entrypoint: './routes/preview.astro' },
];

export const seamas = (): AstroIntegration => {
  let devServer: DevServer | undefined;

  return {
    name: 'seamas',
    hooks: {
      'astro:config:setup': ({
        command,
        config: astroConfig,
        injectRoute,
        updateConfig,
        addMiddleware,
      }) => {
        if (command !== 'dev' && command !== 'build') return;
        const isLocalMode = command === 'dev';

        const siteRoot = fileURLToPath(astroConfig.root);
        const configPath = fileURLToPath(new URL(config.configFile, astroConfig.root));
        const seamasRoot = fileURLToPath(new URL('..', import.meta.url));

        // Direct imports, so the dev server adds the CSS of every component a view uses.
        const previewsModule = async () => {
          if (!devServer) throw new Error('Seamas previews need the dev server.');
          const cmsConfig: SeamasConfig = (await devServer.ssrLoadModule(configPath)).default;
          const previews = Object.entries(cmsConfig.collections).flatMap(([key, collection]) =>
            collection.preview ? [{ key, path: join(siteRoot, collection.preview.component) }] : [],
          );
          return [
            ...previews.map(
              ({ path }, index) => `import Preview${index} from ${JSON.stringify(path)};`,
            ),
            `export const previewComponents = {`,
            ...previews.map(({ key }, index) => `  ${JSON.stringify(key)}: Preview${index},`),
            `};`,
          ].join('\n');
        };

        updateConfig({
          vite: {
            // Listing the site root too, since setting the list switches off Vite's default.
            server: { fs: { allow: [siteRoot, seamasRoot] } },
            plugins: [
              {
                name: 'seamas-config',
                resolveId: id => {
                  if (id === config.virtualConfigId) return RESOLVED_VIRTUAL_CONFIG_ID;
                  if (id === config.virtualPreviewsId) return RESOLVED_VIRTUAL_PREVIEWS_ID;
                  return null;
                },
                load(id) {
                  if (id === RESOLVED_VIRTUAL_CONFIG_ID)
                    return [
                      `export { default as cmsConfig } from ${JSON.stringify(configPath)};`,
                      `export const siteRoot = ${JSON.stringify(siteRoot)};`,
                      `export const siteUrl = ${JSON.stringify(astroConfig.site ?? '')};`,
                    ].join('\n');
                  if (id === RESOLVED_VIRTUAL_PREVIEWS_ID) {
                    this.addWatchFile(configPath);
                    return previewsModule();
                  }
                  return null;
                },
              },
            ],
          },
        });
        for (const route of isLocalMode ? [...routes, ...localModeRoutes] : routes) {
          injectRoute({
            pattern: route.pattern,
            entrypoint: new URL(route.entrypoint, import.meta.url),
            prerender: false,
          });
        }
        if (!isLocalMode)
          addMiddleware({
            entrypoint: new URL('./authMiddleware.ts', import.meta.url),
            order: 'pre',
          });
      },
      'astro:server:setup': ({ server }) => {
        devServer = server;
        storeFileChangeNotifier((change, path) => server.watcher.emit(change, path));
      },
      'astro:config:done': async ({ config: astroConfig }) => {
        const { markdown, image } = astroConfig;
        storeMarkdownRenderer(
          await markdown.processor.createRenderer({
            image,
            syntaxHighlight: markdown.syntaxHighlight,
            shikiConfig: markdown.shikiConfig,
            gfm: markdown.gfm,
            smartypants: markdown.smartypants,
          }),
        );
      },
    },
  };
};
