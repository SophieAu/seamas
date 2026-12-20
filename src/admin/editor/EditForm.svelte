<script lang="ts">
  import type { EntryValues, Field } from '../../types';
  import FieldControl from './FieldControl.svelte';

  interface Props {
    fields: Field[];
    values: EntryValues;
    errors: Record<string, string>;
  }

  let { fields, values = $bindable(), errors }: Props = $props();

  const setValue = (key: string, value: unknown) => {
    values[key] = value;
  };
</script>

{#each fields as field (field.key)}
  <FieldControl {field} {values} {errors} pathPrefix="" onChange={setValue} />
{/each}
