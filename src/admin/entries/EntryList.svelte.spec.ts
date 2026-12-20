import { render, screen, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { strings } from '../../strings';
import type { ListCollection } from '../../types';
import * as api from '../api';
import EntryList from './EntryList.svelte';

vi.mock('../api');

const posts: ListCollection = {
  kind: 'list',
  label: 'Posts',
  schema: z.object({ title: z.string(), published: z.boolean() }),
  folder: 'content/posts',
  create: true,
  delete: true,
};

describe('EntryList', () => {
  it('marks drafts and only drafts', async () => {
    vi.mocked(api.fetchEntries).mockResolvedValue([
      { collection: 'posts', id: 'live', title: 'Live post', modified: 2, isDraft: false },
      { collection: 'posts', id: 'wip', title: 'Unfinished post', modified: 1, isDraft: true },
    ]);
    render(EntryList, { collectionKey: 'posts', collection: posts, onOpen: vi.fn() });

    const draftRow = within(await screen.findByRole('listitem', { name: 'Unfinished post' }));
    const liveRow = within(screen.getByRole('listitem', { name: 'Live post' }));

    expect(draftRow.getByText(strings.entries.draft)).toBeTruthy();
    expect(liveRow.queryByText(strings.entries.draft)).toBeNull();
  });

  it('warns that deleting an entry breaks the links to it', async () => {
    vi.mocked(api.fetchEntries).mockResolvedValue([
      { collection: 'posts', id: 'live', title: 'Live post', modified: 2, isDraft: false },
    ]);
    vi.mocked(api.fetchReferencingEntries).mockResolvedValue([
      { collection: 'home', id: '', title: 'Home page', modified: 1, isDraft: false },
    ]);
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    render(EntryList, { collectionKey: 'posts', collection: posts, onOpen: vi.fn() });

    await userEvent.click(
      await screen.findByRole('button', { name: `${strings.entries.delete}: Live post` }),
    );

    expect(confirm).toHaveBeenCalledWith(
      strings.entries.confirmDeleteReferenced('Live post', ['Home page']),
    );
    expect(api.deleteEntry).not.toHaveBeenCalled();
  });
});
