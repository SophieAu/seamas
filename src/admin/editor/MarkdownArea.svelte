<script lang="ts">
  import { tick } from 'svelte';
  import { strings } from '../../strings';
  import { markdownEdits, type TextEdit } from './markdownEdits';

  interface Props {
    id: string;
    value: string;
    onChange: (value: string) => void;
    errorId?: string;
  }

  let { id, value, onChange, errorId }: Props = $props();
  let textarea: HTMLTextAreaElement;

  const applyEdit = async (edit: (text: string, start: number, end: number) => TextEdit) => {
    const result = edit(value, textarea.selectionStart, textarea.selectionEnd);
    onChange(result.text);
    await tick();
    textarea.focus();
    textarea.setSelectionRange(result.selectionStart, result.selectionEnd);
  };
</script>

<div class="toolbar" role="toolbar" aria-label={strings.toolbar.label} aria-controls={id}>
  {#each markdownEdits as markdownEdit (markdownEdit.label)}
    <button type="button" onclick={() => applyEdit(markdownEdit.edit)}>{markdownEdit.label}</button>
  {/each}
</div>
<textarea
  {id}
  bind:this={textarea}
  rows="8"
  {value}
  oninput={event => onChange(event.currentTarget.value)}
  aria-invalid={errorId ? 'true' : undefined}
  aria-describedby={errorId}
></textarea>

<style>
  .toolbar {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-xs);
    margin-bottom: var(--space-xs);
  }
</style>
