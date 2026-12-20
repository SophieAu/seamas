<script lang="ts">
  import { strings } from '../../strings';
  import type { MediaFile, Screen } from '../../types';
  import { deleteMedia, fetchMedia, uploadMedia } from '../api';

  interface Props {
    onOpen: (screen: Screen) => void;
  }

  let { onOpen }: Props = $props();
  let mediaFiles = $state<MediaFile[]>([]);
  let isUploading = $state(false);

  const load = async () => {
    mediaFiles = await fetchMedia();
  };

  $effect(() => {
    load();
  });

  const upload = async (event: Event & { currentTarget: HTMLInputElement }) => {
    const file = event.currentTarget.files?.[0];
    if (!file) return;

    isUploading = true;
    await uploadMedia(file);
    await load();
    isUploading = false;
  };

  const remove = async (mediaFile: MediaFile) => {
    if (!confirm(strings.media.confirmDelete(mediaFile.name))) return;

    await deleteMedia(mediaFile.name);
    await load();
  };
</script>

<section class="media">
  <h1>{strings.sidebar.media}</h1>
  <label for="media-upload">{strings.media.upload}</label>
  <input id="media-upload" type="file" accept="image/*" onchange={upload} disabled={isUploading} />
  {#if isUploading}
    <p>{strings.image.uploading}</p>
  {/if}
  {#if mediaFiles.length}
    <ul class="grid">
      {#each mediaFiles as mediaFile (mediaFile.name)}
        <li class="card" aria-label={mediaFile.name}>
          <img class="thumbnail" src={mediaFile.path} alt="" />
          <p class="name">{mediaFile.name}</p>
          {#if mediaFile.usedBy.length}
            <p>{strings.media.usedIn}</p>
            <ul class="used-by">
              {#each mediaFile.usedBy as entry (`${entry.collection}/${entry.id}`)}
                <li>
                  <button
                    type="button"
                    onclick={() =>
                      onOpen({
                        name: 'entry',
                        collection: entry.collection,
                        id: entry.id || undefined,
                      })}
                  >
                    {entry.title}
                  </button>
                </li>
              {/each}
            </ul>
          {:else}
            <p>{strings.media.unused}</p>
            <button type="button" onclick={() => remove(mediaFile)}>{strings.media.delete}</button>
          {/if}
        </li>
      {/each}
    </ul>
  {:else}
    <p>{strings.media.empty}</p>
  {/if}
</section>

<style>
  .media {
    grid-column: 2 / -1;
    padding: var(--space-m);
    overflow-y: auto;
  }

  .grid {
    list-style: none;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(var(--media-card-width), 1fr));
    gap: var(--space-m);
  }

  .card {
    border: 1px solid var(--color-border);
    border-radius: var(--radius);
    padding: var(--space-s);
  }

  .thumbnail {
    width: 100%;
    aspect-ratio: 1;
    object-fit: cover;
  }

  .name {
    overflow-wrap: anywhere;
  }

  .used-by {
    list-style: none;
    padding: 0;
  }
</style>
