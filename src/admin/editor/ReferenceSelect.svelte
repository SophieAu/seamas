<script lang="ts">
  import type { EntrySummary } from '../../types';
  import { fetchEntries } from '../api';

  interface Props {
    id: string;
    collection: string;
    value: string;
    isOptional: boolean;
    onChange: (value: string) => void;
    errorId?: string;
  }

  let { id, collection, value, isOptional, onChange, errorId }: Props = $props();
  let entries = $state<EntrySummary[]>([]);

  $effect(() => {
    fetchEntries(collection).then(loaded => {
      entries = loaded.sort((first, second) => first.title.localeCompare(second.title));
    });
  });
</script>

<select
  {id}
  {value}
  onchange={event => onChange(event.currentTarget.value)}
  aria-invalid={errorId ? 'true' : undefined}
  aria-describedby={errorId}
>
  {#if isOptional || !value}
    <option value=""></option>
  {/if}
  {#each entries as entry (entry.id)}
    <option value={entry.id}>{entry.title}</option>
  {/each}
</select>
