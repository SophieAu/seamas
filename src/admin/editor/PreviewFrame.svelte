<script lang="ts">
  import { config } from '../../config';
  import { strings } from '../../strings';
  import type { Entry } from '../../types';
  import { fetchPreview } from '../api';

  interface Props {
    collection: string;
    entry: Entry;
  }

  let { collection, entry }: Props = $props();
  let html = $state<string>();

  $effect(() => {
    const snapshot = $state.snapshot(entry);
    const timer = setTimeout(async () => {
      html = (await fetchPreview(collection, snapshot)) ?? html;
    }, config.previewDelayMs);
    return () => clearTimeout(timer);
  });
</script>

<iframe class="preview" title={strings.editor.previewTitle} srcdoc={html}></iframe>

<style>
  .preview {
    width: 100%;
    height: 100%;
    border: 0;
  }
</style>
