<script lang="ts">
  import { strings } from '../../strings';
  import type {
    EntrySummary,
    PublishOutcome,
    Screen,
    SeamasConfig,
    UnpublishedChange,
  } from '../../types';
  import { fetchRecentEntries, fetchUnpublishedChanges, publish } from '../api';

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

  // Local mode saves straight to the site's files, so there's nothing to publish.
  const canPublish = !import.meta.env.DEV;
  let unpublishedChanges = $state<UnpublishedChange[]>();
  let isPublishing = $state(false);
  let publishMessage = $state('');

  $effect(() => {
    if (!canPublish) return;
    fetchUnpublishedChanges().then(changes => {
      unpublishedChanges = changes;
    });
  });

  const publishMessageFor = (outcome: PublishOutcome, branch: string) => {
    if (outcome === 'conflict') return strings.home.publishConflict(branch);
    if (outcome === 'unchanged') return strings.home.noUnpublished;
    return strings.home.published;
  };

  const publishChanges = async () => {
    isPublishing = true;
    const { outcome, branch } = await publish();
    isPublishing = false;
    publishMessage = publishMessageFor(outcome, branch);
    if (outcome !== 'conflict') unpublishedChanges = await fetchUnpublishedChanges();
  };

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
  {#if canPublish}
    <h2>{strings.home.unpublished}</h2>
    {#if unpublishedChanges?.length}
      <ul>
        {#each unpublishedChanges as change (change.path)}
          <li>
            {#if change.entry}
              {@const entry = change.entry}
              <button type="button" onclick={() => onOpen(screenFor(entry))}>{entry.title}</button>
              <span class="collection">{cmsConfig.collections[entry.collection]?.label}</span>
            {:else}
              <span>{change.path}</span>
              {#if change.isDeleted}
                <span class="draft">{strings.home.deleted}</span>
              {/if}
            {/if}
          </li>
        {/each}
      </ul>
    {:else if unpublishedChanges}
      <p>{strings.home.noUnpublished}</p>
    {/if}
    <button
      type="button"
      disabled={!unpublishedChanges?.length || isPublishing}
      onclick={publishChanges}
    >
      {isPublishing ? strings.home.publishing : strings.home.publish}
    </button>
    {#if publishMessage}
      <p role="status">{publishMessage}</p>
    {/if}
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
