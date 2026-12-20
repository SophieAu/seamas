# Seamas

A small CMS for my Astro sites. It adds an editor at `/admin` with a live preview, and keeps content as markdown files. The spec is `~/dev/seamas.md`.

Local mode: while a site runs `astro dev`, Seamas reads and writes the site's files directly, with no sign-in and no git.

On the built site, `/admin` and `/admin/api/*` are on-demand routes behind a Clerk sign-in, and content is read from and saved to the site's GitHub repo through a GitHub App. Each editor saves to their own draft branch, `cms/<user-id>`. Home lists the changes on it and has a Publish button, which merges the whole branch into the production branch (that push deploys the site) and starts the branch afresh from there. If the merge conflicts, nothing is published, and Home says which branch to merge by hand in git. When Home opens and the branch has nothing unpublished, Seamas moves it up to the production branch, so it doesn't fall behind. Seamas adds Clerk's middleware for its own routes only and loads Clerk in the browser on `/admin` only, so the site's public pages never load it. The sidebar has a Sign out button, online only. Setup: see "Putting a site online" below. Online, the preview renders markdown bodies with Astro's default settings (see "Experimental and internal APIs"), and images that aren't published yet don't show in it.

## Using it in a site

1. Install it from GitHub, `"seamas": "git+https://github.com/SophieAu/seamas.git"` (or `pnpm link ../seamas` while working on it), plus `@astrojs/svelte` and `zod`. There's no build step: Astro compiles Seamas's source from `node_modules`.
2. Add both integrations in `astro.config.mjs`: `integrations: [svelte(), seamas()]`.
3. Move the content schemas into a plain `schemas.ts` that imports from `zod`, so `content.config.ts` and `cms.config.ts` can share them.
4. Write a `cms.config.ts` at the site root with `defineConfig` from `seamas/config` (not `seamas`, which holds the server-side integration): the site's name, `mediaDir` and `publicPath`, and its collections.
5. Split each previewable page into a loader page and a view component, plus a props function that both the page and the preview call. See the test site (`~/dev/seamas-test-site`, its own repo) for all of this.

## Putting a site online

Do these once per site. The GitHub App part (step 2) is done only once for all sites; after that, each new site just gets it installed (step 3).

1. **Clerk** (clerk.com):
   1. Create an application for the site.
   2. Sign-in options: **Email** only, with a one-time code. Turn everything else off (Google, phone, password, …).
   3. In the restrictions settings, set sign-ups to **restricted** so nobody can create an account, and add the editors' emails to the allowlist (or invite them).
   4. Under API keys, copy the **publishable key** and the **secret key**.
2. **GitHub App**, once for all sites (GitHub → Settings → Developer settings → GitHub Apps → New GitHub App):
   1. Name: e.g. "Seamas" (it has to be unique on GitHub). Homepage URL: anything, e.g. the Seamas repo.
   2. Webhooks: untick **Active**.
   3. Repository permissions: **Contents → Read and write**. Leave everything else at "No access" (GitHub may add Metadata: read-only by itself).
   4. Where it can be installed: **Only on this account**. Create the app.
   5. On the app's page, copy the **Client ID**.
   6. Click **Generate a private key**. GitHub downloads a `.pem` file. Keep it somewhere safe outside the project folders.
3. **Install the GitHub App on the site's repo**: on the app's page, **Install App** → your account → **Only select repositories** → the site's repo.
4. **The site's code:**
   1. `cms.config.ts`: add `github: { repo: 'owner/name', branch: 'main' }`, with the site's repo and its production branch.
   2. `astro.config.mjs`: add the adapter, `adapter: netlify()` from `@astrojs/netlify`.
   3. `package.json`: install Seamas from GitHub, not with `link:`, and add the build script `"build": "env -u CLERK_SECRET_KEY astro build"` (see below for why).
   4. Run `pnpm install` so the lockfile pins the Seamas commit, and commit `package.json` and the lockfile.
5. **Netlify** (the site's settings):
   1. Build command: `pnpm build`. Publish directory: `dist`.
   2. Environment variables:
      - `PUBLIC_CLERK_PUBLISHABLE_KEY`: Clerk's publishable key.
      - `CLERK_SECRET_KEY`: Clerk's secret key. Tick "Contains secret values" if Netlify offers it.
      - `SEAMAS_GITHUB_CLIENT_ID`: the GitHub App's client ID.
      - `SEAMAS_GITHUB_PRIVATE_KEY_BASE64`: the `.pem` file, base64-encoded so it's one line (Netlify's field breaks the file's line breaks otherwise). In a terminal, `base64 -i <path to the .pem file> | pbcopy` copies it, ready to paste. Tick "Contains secret values" if Netlify offers it.
      - `SECRETS_SCAN_OMIT_KEYS`: `PUBLIC_CLERK_PUBLISHABLE_KEY`. That key is public on purpose, but Netlify's secrets scan doesn't know that.
   3. Deploy. `/admin` should send you to Clerk's sign-in.

Why the build script: Astro writes every private env var it sees at build time into the server code, and Clerk's code would get its secret key baked in. Without the key at build time, the functions still get it at runtime, where Clerk reads it from `process.env`. If the script is missing, Netlify's secrets scan fails the build.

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

## Experimental and internal APIs

Seamas uses these, each in one place. An update to the package can break them, so check the editor after updating that package.

- **Vite's `runnerImport`** (marked experimental), in `src/integration.ts`: loads `cms.config.ts` to find the preview views, in `astro dev` and in a build.
- **Clerk's `@clerk/astro/internal`** (an internal entry point), in `src/routes/admin.astro`: `runInjectionScript` loads Clerk in the browser on `/admin` only. Clerk's documented integration would load it on every page of the site.
- **`unified().createRenderer()`** from `@astrojs/markdown-remark`, in `src/markdown.ts`: `unified()` is public, but `createRenderer` is normally called by Astro itself. Online, Seamas calls it to render markdown bodies in the preview, because the site's own renderer only exists while Astro runs. It's Astro's `unified` renderer, not the default `satteri`: satteri is a native binary that doesn't make it into the bundled function. So the online preview can render markdown slightly differently from the live site, ignores any `markdown` options in the site's `astro.config`, and may leave code blocks without syntax highlighting.

## Working on it

- `./run.sh dev`: the test site, with the editor at http://localhost:4321/admin
- `./run.sh test`: the tests
- `./run.sh check`: Biome and the typecheck
- `./run.sh format`: let Biome format and fix the source files
