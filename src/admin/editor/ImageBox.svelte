<script lang="ts">
  import { strings } from '../../strings';
  import type { MediaFile } from '../../types';
  import { fetchMedia, uploadMedia } from '../api';

  interface Props {
    id: string;
    value: string;
    onChange: (value: string) => void;
  }

  let { id, value, onChange }: Props = $props();
  let isUploading = $state(false);
  let mediaFiles = $state<MediaFile[]>();

  const upload = async (event: Event & { currentTarget: HTMLInputElement }) => {
    const file = event.currentTarget.files?.[0];
    if (!file) return;

    isUploading = true;
    onChange(await uploadMedia(file));
    isUploading = false;
  };

  const togglePicker = async () => {
    mediaFiles = mediaFiles ? undefined : await fetchMedia();
  };

  const choose = (mediaFile: MediaFile) => {
    onChange(mediaFile.path);
    mediaFiles = undefined;
  };
</script>

<div class="image-box">
  {#if value}
    <img class="thumbnail" src={value} alt="" />
  {:else}
    <div class="thumbnail empty">{strings.image.none}</div>
  {/if}
  <input {id} type="file" accept="image/*" onchange={upload} disabled={isUploading} />
  {#if isUploading}
    <p>{strings.image.uploading}</p>
  {/if}
  <button type="button" aria-expanded={Boolean(mediaFiles)} onclick={togglePicker}>
    {mediaFiles ? strings.image.cancel : strings.image.choose}
  </button>
  {#if mediaFiles}
    <ul class="picker">
      {#each mediaFiles as mediaFile (mediaFile.name)}
        <li>
          <button
            type="button"
            class="choice"
            aria-label={mediaFile.name}
            aria-pressed={mediaFile.path === value}
            onclick={() => choose(mediaFile)}
          >
            <img class="thumbnail" src={mediaFile.path} alt="" />
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  .image-box {
    display: grid;
    gap: var(--space-s);
    justify-items: start;
  }

  .thumbnail {
    width: var(--thumbnail-size);
    height: var(--thumbnail-size);
    object-fit: cover;
    border: 1px solid var(--color-border);
    border-radius: var(--radius);
  }

  .empty {
    display: grid;
    place-items: center;
    color: var(--color-text-muted);
    background: var(--color-surface);
  }

  .picker {
    list-style: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-s);
  }

  .choice {
    padding: 0;
  }

  .choice[aria-pressed="true"] {
    border-color: var(--color-accent);
  }
</style>
