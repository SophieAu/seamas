<script lang="ts">
  import { emptyValues, withoutEmptyOptionals } from '../../entryValues';
  import { fieldsFromSchema } from '../../fields';
  import { strings } from '../../strings';
  import type { Collection, Entry, Screen } from '../../types';
  import { entryErrors } from '../../validation';
  import { fetchEntry, renameEntry, saveEntry } from '../api';
  import EditForm from './EditForm.svelte';
  import MarkdownArea from './MarkdownArea.svelte';
  import PreviewFrame from './PreviewFrame.svelte';
  import RenameEntry from './RenameEntry.svelte';

  interface Props {
    collectionKey: string;
    collection: Collection;
    id?: string;
    onOpen: (screen: Screen, shouldReplace?: boolean) => void;
    onUnsavedChange: (hasUnsavedChanges: boolean) => void;
  }

  let { collectionKey, collection, id, onOpen, onUnsavedChange }: Props = $props();

  const fields = $derived(fieldsFromSchema(collection.schema));
  const isNew = $derived(collection.kind === 'list' && !id);
  let entry = $state<Entry>();
  let errors = $state<Record<string, string>>({});
  let status = $state<'idle' | 'saving' | 'saved'>('idle');
  let savedEntryText = $state('');
  const hasUnsavedChanges = $derived(!!entry && JSON.stringify(entry) !== savedEntryText);

  $effect(() => {
    onUnsavedChange(hasUnsavedChanges);
    return () => onUnsavedChange(false);
  });

  $effect(() => {
    if (isNew) {
      const emptyEntry = { values: emptyValues(fields), body: '' };
      entry = emptyEntry;
      savedEntryText = JSON.stringify(emptyEntry);
      return;
    }
    fetchEntry(collectionKey, id).then(loaded => {
      entry = loaded;
      savedEntryText = JSON.stringify(loaded);
    });
  });

  const save = async (event: SubmitEvent) => {
    event.preventDefault();
    if (!entry) return;

    const values = withoutEmptyOptionals(fields, $state.snapshot(entry.values));
    errors = entryErrors(collection.schema, values);
    if (Object.keys(errors).length) return;

    status = 'saving';
    const response = await saveEntry(collectionKey, { values, body: entry.body }, id);
    if ('errors' in response) {
      errors = response.errors;
      status = 'idle';
      return;
    }
    status = 'saved';
    savedEntryText = JSON.stringify(entry);
    if (isNew) onOpen({ name: 'entry', collection: collectionKey, id: response.id }, true);
  };

  const rename = async (newId: string) => {
    if (!id || !(await renameEntry(collectionKey, id, newId))) return false;

    onOpen({ name: 'entry', collection: collectionKey, id: newId }, true);
    return true;
  };
</script>

{#if entry}
  <div class="preview-column">
    {#if collection.preview}
      <PreviewFrame
        collection={collectionKey}
        entry={{ values: withoutEmptyOptionals(fields, entry.values), body: entry.body }}
      />
    {:else}
      <p class="no-preview">{strings.editor.noPreview}</p>
    {/if}
  </div>
  <div class="form-column">
    <h1>{collection.label}</h1>
    {#if collection.kind === 'list' && id}
      <RenameEntry {id} {hasUnsavedChanges} onRename={rename} />
    {/if}
    <form onsubmit={save} oninput={() => (status = 'idle')}>
      <EditForm {fields} bind:values={entry.values} {errors} />
      {#if collection.body}
        <div class="body">
          <label for="field-body">{strings.editor.body}</label>
          <MarkdownArea
            id="field-body"
            value={entry.body}
            onChange={body => {
              if (entry) entry.body = body;
            }}
          />
        </div>
      {/if}
      <div class="save" aria-live="polite">
        <button type="submit" disabled={status === 'saving'}>{strings.editor.save}</button>
        {#if status === 'saving'}
          {strings.editor.saving}
        {/if}
        {#if status === 'saved'}
          {strings.editor.saved}
        {/if}
        {#if Object.keys(errors).length}
          <span class="error">{strings.editor.hasErrors}</span>
        {/if}
      </div>
    </form>
  </div>
{/if}

<style>
  .preview-column {
    border-right: 1px solid var(--color-border);
    background: var(--color-surface);
  }

  .no-preview {
    padding: var(--space-m);
    color: var(--color-text-muted);
  }

  .form-column {
    padding: var(--space-m);
    overflow-y: auto;
  }

  .body {
    display: grid;
    gap: var(--space-xs);
    margin-bottom: var(--space-m);
  }

  .save {
    position: sticky;
    bottom: 0;
    display: flex;
    gap: var(--space-s);
    align-items: center;
    padding: var(--space-s) 0;
    background: var(--color-background);
  }

  .error {
    color: var(--color-error);
  }
</style>
