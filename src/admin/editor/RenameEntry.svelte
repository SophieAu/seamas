<script lang="ts">
  import { slugify } from '../../fileNames';
  import { strings } from '../../strings';

  interface Props {
    id: string;
    hasUnsavedChanges: boolean;
    onRename: (newId: string) => Promise<boolean>;
  }

  let { id, hasUnsavedChanges, onRename }: Props = $props();
  let isRenaming = $state(false);
  let isTaken = $state(false);
  let newName = $state('');

  const start = () => {
    newName = id;
    isTaken = false;
    isRenaming = true;
  };

  const rename = async (event: SubmitEvent) => {
    event.preventDefault();
    const newId = slugify(newName);
    if (!newId || newId === id) {
      isRenaming = false;
      return;
    }
    if (hasUnsavedChanges && !confirm(strings.rename.confirmUnsaved)) return;

    isTaken = !(await onRename(newId));
    isRenaming = isTaken;
  };
</script>

{#if isRenaming}
  <form class="rename" onsubmit={rename}>
    <label for="rename-entry">{strings.rename.fileName}</label>
    <input
      id="rename-entry"
      bind:value={newName}
      aria-invalid={isTaken ? 'true' : undefined}
      aria-describedby={isTaken ? 'rename-entry-error' : undefined}
    />
    <button type="submit">{strings.rename.save}</button>
    <button type="button" onclick={() => (isRenaming = false)}>{strings.rename.cancel}</button>
    {#if isTaken}
      <p class="error" id="rename-entry-error">{strings.rename.taken}</p>
    {/if}
  </form>
{:else}
  <p class="file-name">
    {id}
    <button type="button" onclick={start}>{strings.rename.start}</button>
  </p>
{/if}

<style>
  .rename {
    display: grid;
    gap: var(--space-xs);
    margin-bottom: var(--space-m);
  }

  .file-name {
    display: flex;
    gap: var(--space-s);
    align-items: center;
    color: var(--color-text-muted);
  }

  .error {
    margin: 0;
    color: var(--color-error);
  }
</style>
