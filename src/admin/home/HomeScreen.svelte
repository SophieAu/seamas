<script lang="ts">
  import { strings } from '../../strings';
  import type { EntrySummary, Screen, SeamasConfig } from '../../types';
  import { fetchRecentEntries } from '../api';

  interface Props {
    cmsConfig: SeamasConfig;
    siteUrl: string;
    onOpen: (screen: Screen) => void;
  }

  let { cmsConfig, siteUrl, onOpen }: Props = $props();
  let recentEntries = $state<EntrySummary[]>([]);

  $effect(() => {
    fetchRecentEntries().then(entries => {
      recentEntries = entries;
    });
  });

  const screenFor = (entry: EntrySummary): Screen =>
    cmsConfig.collections[entry.collection]?.kind === 'singleton'
      ? { name: 'entry', collection: entry.collection }
      : { name: 'entry', collection: entry.collection, id: entry.id };
</script>

<section class="home">
  <h1>{cmsConfig.name}</h1>
  {#if siteUrl}
    <p><a href={siteUrl}>{strings.home.viewSite}</a></p>
  {/if}
  <h2>{strings.home.recent}</h2>
  {#if recentEntries.length}
    <ul>
      {#each recentEntries as entry (`${entry.collection}/${entry.id}`)}
        <li>
          <button type="button" onclick={() => onOpen(screenFor(entry))}>{entry.title}</button>
          <span class="collection">{cmsConfig.collections[entry.collection]?.label}</span>
          {#if entry.isDraft}
            <span class="draft">{strings.entries.draft}</span>
          {/if}
        </li>
      {/each}
    </ul>
  {:else}
    <p>{strings.home.noRecent}</p>
  {/if}
</section>

<style>
  .home {
    grid-column: 2 / -1;
    padding: var(--space-m);
  }

  ul {
    list-style: none;
    padding: 0;
    display: grid;
    gap: var(--space-s);
  }

  li {
    display: flex;
    gap: var(--space-s);
    align-items: center;
  }

  .collection,
  .draft {
    color: var(--color-text-muted);
  }
</style>
