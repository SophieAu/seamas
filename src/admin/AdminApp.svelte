<script lang="ts">
  import { cmsConfig, siteUrl } from 'virtual:seamas/config';
  import { strings } from '../strings';
  import type { Screen } from '../types';
  import EntryEditor from './editor/EntryEditor.svelte';
  import EntryList from './entries/EntryList.svelte';
  import HomeScreen from './home/HomeScreen.svelte';
  import MediaScreen from './media/MediaScreen.svelte';
  import Sidebar from './Sidebar.svelte';
  import { hashFromScreen, screenFromHash } from './screenHash';

  let screen = $state<Screen>(screenFromHash(location.hash));
  let hasUnsavedChanges = $state(false);

  const mayLeave = () => !hasUnsavedChanges || confirm(strings.editor.confirmLeave);

  const open = (next: Screen, shouldReplace = false) => {
    if (!shouldReplace) {
      if (!mayLeave()) return;
      hasUnsavedChanges = false;
      location.hash = hashFromScreen(next);
      return;
    }
    // replaceState doesn't fire hashchange, so the screen is set here.
    history.replaceState(null, '', hashFromScreen(next));
    screen = next;
  };

  const followHash = () => {
    if (!mayLeave()) {
      history.replaceState(null, '', hashFromScreen(screen));
      return;
    }
    screen = screenFromHash(location.hash);
  };

  const warnBeforeUnload = (event: BeforeUnloadEvent) => {
    if (hasUnsavedChanges) event.preventDefault();
  };
</script>

<svelte:window onhashchange={followHash} onbeforeunload={warnBeforeUnload} />

<div class="admin">
  <Sidebar {cmsConfig} currentScreen={screen} onOpen={open} />
  {#if screen.name === 'home'}
    <HomeScreen {cmsConfig} {siteUrl} onOpen={open} />
  {:else if screen.name === 'media'}
    <MediaScreen onOpen={open} />
  {:else}
    {const collection = $derived(cmsConfig.collections[screen.collection])}
    {#if screen.name === 'entries' && collection?.kind === 'list'}
      <EntryList collectionKey={screen.collection} {collection} onOpen={open} />
    {:else if screen.name === 'entry' && collection}
      {#key `${screen.collection}/${screen.id}`}
        <EntryEditor
          collectionKey={screen.collection}
          {collection}
          id={screen.id}
          onOpen={open}
          onUnsavedChange={isUnsaved => (hasUnsavedChanges = isUnsaved)}
        />
      {/key}
    {/if}
  {/if}
</div>

<style>
  .admin {
    display: grid;
    grid-template-columns: var(--sidebar-width) 1fr var(--form-width);
    height: 100vh;
  }
</style>
