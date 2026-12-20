<script lang="ts" generics="T">
  import type { Snippet } from 'svelte';
  import { strings } from '../../strings';

  interface Props {
    label: string;
    items: T[];
    newItem: () => T;
    onChange: (items: T[]) => void;
    item: Snippet<[index: number, itemLabel: string]>;
  }

  let { label, items, newItem, onChange, item }: Props = $props();

  const move = (from: number, to: number) => {
    const reordered = [...items];
    const [moved] = reordered.splice(from, 1) as [T];
    reordered.splice(to, 0, moved);
    onChange(reordered);
  };
</script>

<ol class="items">
  {#each items as _, index (index)}
    {const itemLabel = $derived(strings.list.item(label, index + 1))}
    <li class="item">
      <div class="content">{@render item(index, itemLabel)}</div>
      <div class="actions">
        <button
          type="button"
          aria-label={`${strings.list.moveUp}: ${itemLabel}`}
          disabled={index === 0}
          onclick={() => move(index, index - 1)}
        >
          ↑
        </button>
        <button
          type="button"
          aria-label={`${strings.list.moveDown}: ${itemLabel}`}
          disabled={index === items.length - 1}
          onclick={() => move(index, index + 1)}
        >
          ↓
        </button>
        <button
          type="button"
          aria-label={`${strings.list.remove}: ${itemLabel}`}
          onclick={() => onChange(items.filter((_, itemIndex) => itemIndex !== index))}
        >
          ×
        </button>
      </div>
    </li>
  {/each}
</ol>
<button
  type="button"
  aria-label={`${strings.list.add}: ${label}`}
  onclick={() => onChange([...items, newItem()])}
>
  + {strings.list.add}
</button>

<style>
  .items {
    list-style: none;
    margin: 0 0 var(--space-s);
    padding: 0;
    display: grid;
    gap: var(--space-s);
  }

  .item {
    display: flex;
    gap: var(--space-s);
    align-items: start;
  }

  .content {
    flex: 1;
  }

  .actions {
    display: flex;
    gap: var(--space-xs);
  }
</style>
