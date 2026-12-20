# Seamas

A small CMS for my Astro sites. It adds an editor at `/admin` with a live preview, and keeps content as markdown files. The spec is `~/dev/seamas.md`.

Right now only local mode exists: while a site runs `astro dev`, Seamas reads and writes the site's files directly, with no sign-in and no git.

## Using it in a site

1. Install it as a git dependency (or `pnpm link ../seamas` while working on it), plus `@astrojs/svelte` and `zod`.
2. Add both integrations in `astro.config.mjs`: `integrations: [svelte(), seamas()]`.
3. Move the content schemas into a plain `schemas.ts` that imports from `zod`, so `content.config.ts` and `cms.config.ts` can share them.
4. Write a `cms.config.ts` at the site root with `defineConfig` from `seamas/config` (not `seamas`, which holds the server-side integration): the site's name, `mediaDir` and `publicPath`, and its collections.
5. Split each previewable page into a loader page and a view component, plus a props function that both the page and the preview call. See `test-site/` for all of this.

### Collections

- `kind: 'singleton'` with a `file`, or `kind: 'list'` with a `folder` and `create` / `delete` flags.
- `slug: '{{date}}-{{slug(title)}}'` names new entries of a page-type list. Without it, new entries are named by their creation time. A list entry can be renamed later in the editor; the new name is slugified and must not be taken.
- `body: true` adds the markdown body editor.
- Drafts: if the schema has a `published` boolean, entries with `published: false` are marked as drafts, and new entries always start as drafts. Hiding drafts from the live site is up to the site's pages.
- Leaving an entry with unsaved changes (another screen, back or forward, closing the tab) asks first.
- `settings: true` puts a singleton under Settings in the sidebar.
- `preview: { component: 'src/views/PostView.astro', props }` turns on the preview. The path is from the site root. Seamas renders the view on a page of its own, so the dev server adds the CSS of everything the view uses, nested components included.

### Fields

The form is built from the Zod schema. `.meta({ widget: 'markdown' })` and `.meta({ widget: 'image' })` mark fields whose control can't be told from the type. `.meta({ widget: 'reference', collection: 'posts' })` makes a string field a dropdown of that collection's entries, and stores the chosen entry's id (what `getEntry` takes). Renaming an entry rewrites every reference to it; deleting one warns which entries link to it. An image field `x` next to a field `xAlt` gets the alt input under the image, and an empty alt blocks the save. In a new entry or list item, date fields start on today's date.

### Media

Uploads go into `mediaDir` under their original name, slugified, with a number added if the name is taken. The Media screen shows every file there and which entries use it (any entry whose file mentions the image's path), and only lets you delete a file nothing uses. The image box can upload a new file or pick one from the same list.

## Working on it

- `./run.sh dev`: the test site, with the editor at http://localhost:4321/admin
- `./run.sh test`: the tests
- `./run.sh check`: Biome and the typecheck
- `./run.sh format`: let Biome format and fix the source files
