export const config = {
  adminPath: '/admin',
  apiPaths: {
    entries: '/admin/api/entries',
    entry: '/admin/api/entry',
    preview: '/admin/api/preview',
    media: '/admin/api/media',
    recent: '/admin/api/recent',
    references: '/admin/api/references',
  },
  configFile: 'cms.config.ts',
  publishedKey: 'published',
  virtualConfigId: 'virtual:seamas/config',
  virtualPreviewsId: 'virtual:seamas/previews',
  recentEntryCount: 5,
  previewDelayMs: 300,
};
