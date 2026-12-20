<script lang="ts">
  import { config } from '../config';
  import { strings } from '../strings';
  import type { Collection, Screen, SeamasConfig } from '../types';

  interface Props {
    cmsConfig: SeamasConfig;
    currentScreen: Screen;
    onOpen: (screen: Screen) => void;
  }

  let { cmsConfig, currentScreen, onOpen }: Props = $props();

  const collections = $derived(Object.entries(cmsConfig.collections));
  const isSettings = (collection: Collection) =>
    collection.kind === 'singleton' && Boolean(collection.settings);
  const siteCollections = $derived(collections.filter(([, collection]) => !isSettings(collection)));
  const settingsCollections = $derived(
    collections.filter(([, collection]) => isSettings(collection)),
  );

  const screenFor = (key: string, collection: Collection): Screen =>
    collection.kind === 'singleton'
      ? { name: 'entry', collection: key }
      : { name: 'entries', collection: key };

  const isCurrent = (key: string) =>
    'collection' in currentScreen && currentScreen.collection === key;

  // Clerk only runs on the built site, so it's loaded here only once someone signs out.
  const signOut = async () => {
    const clerk = (await import('@clerk/astro/client')).$clerkStore.get();
    await clerk?.signOut({ redirectUrl: config.adminPath });
  };
</script>

{#snippet collectionLinks(entries: [string, Collection][])}
  <ul>
    {#each entries as [key, collection] (key)}
      <li>
        <button
          type="button"
          aria-current={isCurrent(key) ? 'page' : undefined}
          onclick={() => onOpen(screenFor(key, collection))}
        >
          {collection.label}
        </button>
      </li>
    {/each}
  </ul>
{/snippet}

<nav class="sidebar" aria-label={strings.sidebar.label}>
  <button
    type="button"
    aria-current={currentScreen.name === 'home' ? 'page' : undefined}
    onclick={() => onOpen({ name: 'home' })}
  >
    {strings.sidebar.home}
  </button>
  <h2>{strings.sidebar.site}</h2>
  {@render collectionLinks(siteCollections)}
  <button
    type="button"
    class="section"
    aria-current={currentScreen.name === 'media' ? 'page' : undefined}
    onclick={() => onOpen({ name: 'media' })}
  >
    {strings.sidebar.media}
  </button>
  {#if settingsCollections.length}
    <h2>{strings.sidebar.settings}</h2>
    {@render collectionLinks(settingsCollections)}
  {/if}
  {#if !import.meta.env.DEV}
    <button type="button" class="section" onclick={signOut}>{strings.sidebar.signOut}</button>
  {/if}
</nav>

<style>
  .sidebar {
    padding: var(--space-m);
    border-right: 1px solid var(--color-border);
    background: var(--color-surface);
    overflow-y: auto;
  }

  h2 {
    font-size: 0.875rem;
    color: var(--color-text-muted);
    margin: var(--space-l) 0 var(--space-s);
  }

  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: var(--space-xs);
  }

  button {
    width: 100%;
    text-align: left;
    border-color: transparent;
    background: transparent;
  }

  .section {
    margin-top: var(--space-l);
  }

  button[aria-current="page"] {
    background: var(--color-background);
    border-color: var(--color-border);
  }
</style>
