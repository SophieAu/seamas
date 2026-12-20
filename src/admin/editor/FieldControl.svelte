<script lang="ts">
  import { emptyValues } from '../../entryValues';
  import { strings } from '../../strings';
  import type { EntryValues, Field } from '../../types';
  import FieldControl from './FieldControl.svelte';
  import ImageBox from './ImageBox.svelte';
  import ListControl from './ListControl.svelte';
  import MarkdownArea from './MarkdownArea.svelte';
  import ReferenceSelect from './ReferenceSelect.svelte';

  interface Props {
    field: Field;
    values: EntryValues;
    errors: Record<string, string>;
    pathPrefix: string;
    onChange: (key: string, value: unknown) => void;
  }

  let { field, values, errors, pathPrefix, onChange }: Props = $props();

  const path = $derived(`${pathPrefix}${field.key}`);
  const id = $derived(`field-${path.replaceAll('.', '-')}`);
  const errorId = $derived(errors[path] ? `${id}-error` : undefined);
  const altKey = $derived(field.altKey ?? '');
  const altPath = $derived(`${pathPrefix}${altKey}`);
  const altErrorId = $derived(errors[altPath] ? `${id}-alt-error` : undefined);

  const text = (key: string) => (values[key] as string | undefined) ?? '';
  const stringItems = $derived((values[field.key] as string[] | undefined) ?? []);
  const objectItems = $derived((values[field.key] as EntryValues[] | undefined) ?? []);
  const setItemValue = (index: number, key: string, value: unknown) =>
    onChange(field.key, objectItems.with(index, { ...objectItems[index], [key]: value }));
</script>

<div class="field">
  {#if field.control === 'toggle'}
    <label class="toggle">
      <input
        {id}
        type="checkbox"
        checked={Boolean(values[field.key])}
        onchange={event => onChange(field.key, event.currentTarget.checked)}
        aria-invalid={errorId ? 'true' : undefined}
        aria-describedby={errorId}
      />
      {field.label}
    </label>
  {:else}
    <label for={id}>{field.label}</label>
    {#if field.control === 'text'}
      <input
        {id}
        value={text(field.key)}
        oninput={event => onChange(field.key, event.currentTarget.value)}
        aria-invalid={errorId ? 'true' : undefined}
        aria-describedby={errorId}
      />
    {:else if field.control === 'date'}
      <input
        {id}
        type="date"
        value={text(field.key)}
        oninput={event => onChange(field.key, event.currentTarget.value)}
        aria-invalid={errorId ? 'true' : undefined}
        aria-describedby={errorId}
      />
    {:else if field.control === 'select'}
      <select
        {id}
        value={text(field.key)}
        onchange={event => onChange(field.key, event.currentTarget.value)}
        aria-invalid={errorId ? 'true' : undefined}
        aria-describedby={errorId}
      >
        {#if field.isOptional || !values[field.key]}
          <option value=""></option>
        {/if}
        {#each field.options ?? [] as option (option)}
          <option value={option}>{option}</option>
        {/each}
      </select>
    {:else if field.control === 'markdown'}
      <MarkdownArea
        {id}
        value={text(field.key)}
        onChange={value => onChange(field.key, value)}
        {errorId}
      />
    {:else if field.control === 'reference'}
      <ReferenceSelect
        {id}
        collection={field.referenceCollection ?? ''}
        value={text(field.key)}
        isOptional={field.isOptional}
        onChange={value => onChange(field.key, value)}
        {errorId}
      />
    {:else if field.control === 'image'}
      <ImageBox {id} value={text(field.key)} onChange={value => onChange(field.key, value)} />
      {#if field.altKey}
        <label for={`${id}-alt`}>{strings.image.alt}</label>
        <input
          id={`${id}-alt`}
          value={text(altKey)}
          oninput={event => onChange(altKey, event.currentTarget.value)}
          aria-invalid={altErrorId ? 'true' : undefined}
          aria-describedby={altErrorId}
        />
        {#if altErrorId}
          <p class="error" id={altErrorId}>{errors[altPath]}</p>
        {/if}
      {/if}
    {:else if field.control === 'stringList'}
      <ListControl
        label={field.label}
        items={stringItems}
        newItem={() => ''}
        onChange={items => onChange(field.key, items)}
      >
        {#snippet item(index, itemLabel)}
          <input
            aria-label={itemLabel}
            value={stringItems[index]}
            oninput={event =>
              onChange(field.key, stringItems.with(index, event.currentTarget.value))}
            aria-invalid={errors[`${path}.${index}`] ? 'true' : undefined}
          />
        {/snippet}
      </ListControl>
    {:else if field.control === 'objectList'}
      <ListControl
        label={field.label}
        items={objectItems}
        newItem={() => emptyValues(field.itemFields ?? [])}
        onChange={items => onChange(field.key, items)}
      >
        {#snippet item(index, itemLabel)}
          <fieldset class="card">
            <legend>{itemLabel}</legend>
            {#each field.itemFields ?? [] as itemField (itemField.key)}
              <FieldControl
                field={itemField}
                values={objectItems[index] ?? {}}
                {errors}
                pathPrefix={`${path}.${index}.`}
                onChange={(key, value) => setItemValue(index, key, value)}
              />
            {/each}
          </fieldset>
        {/snippet}
      </ListControl>
    {/if}
  {/if}
  {#if errorId}
    <p class="error" id={errorId}>{errors[path]}</p>
  {/if}
</div>

<style>
  .field {
    display: grid;
    gap: var(--space-xs);
    margin-bottom: var(--space-m);
  }

  .toggle {
    display: flex;
    gap: var(--space-s);
    align-items: center;
  }

  .toggle input {
    width: auto;
  }

  .card {
    border: 1px solid var(--color-border);
    border-radius: var(--radius);
    padding: var(--space-m);
  }

  .error {
    margin: 0;
    color: var(--color-error);
  }
</style>
