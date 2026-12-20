<script lang="ts">
  import { strings } from '../../strings';
  import type { EntrySummary, ListCollection, Screen } from '../../types';
  import { deleteEntry, fetchEntries, fetchReferencingEntries } from '../api';

  interface Props {
    collectionKey: string;
    collection: ListCollection;
    onOpen: (screen: Screen) => void;
  }

  let { collectionKey, collection, onOpen }: Props = $props();
  let entries = $state<EntrySummary[]>([]);

  const load = async () => {
    entries = await fetchEntries(collectionKey);
  };

  $effect(() => {
    load();
  });

  const remove = async (entry: EntrySummary) => {
    const referencingTitles = (await fetchReferencingEntries(collectionKey, entry.id)).map(
      referencingEntry => referencingEntry.title,
    );
    const message = referencingTitles.length
      ? strings.entries.confirmDeleteReferenced(entry.title, referencingTitles)
      : strings.entries.confirmDelete(entry.title);
    if (!confirm(message)) return;

    await deleteEntry(collectionKey, entry.id);
    await load();
  };
</script>

<section class="entries">
  <h1>{collection.label}</h1>
  {#if collection.create}
    <button type="button" onclick={() => onOpen({ name: 'entry', collection: collectionKey })}>
      + {strings.entries.create}
    </button>
  {/if}
  {#if entries.length}
    <ul>
      {#each entries as entry (entry.id)}
        <li aria-label={entry.title}>
          <button
            type="button"
            class="open"
            onclick={() => onOpen({ name: 'entry', collection: collectionKey, id: entry.id })}
          >
            {entry.title}
            {#if entry.isDraft}
              <span class="draft">{strings.entries.draft}</span>
            {/if}
          </button>
          {#if collection.delete}
            <button
              type="button"
              aria-label={`${strings.entries.delete}: ${entry.title}`}
              onclick={() => remove(entry)}
            >
              {strings.entries.delete}
            </button>
          {/if}
        </li>
      {/each}
    </ul>
  {:else}
    <p>{strings.entries.empty}</p>
  {/if}
</section>

<style>
  .entries {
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
  }

  .open {
    flex: 1;
    text-align: left;
    background: var(--color-background);
  }

  .draft {
    margin-left: var(--space-s);
    color: var(--color-text-muted);
  }
</style>
