import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import type { ListCollection } from '../../types';
import * as api from '../api';
import EntryEditor from './EntryEditor.svelte';

vi.mock('../api');

const posts: ListCollection = {
  kind: 'list',
  label: 'Posts',
  schema: z.object({ title: z.string() }),
  folder: 'content/posts',
  create: true,
  delete: true,
};

const renderEditor = (id?: string) => {
  const onUnsavedChange = vi.fn();
  render(EntryEditor, {
    collectionKey: 'posts',
    collection: posts,
    id,
    onOpen: vi.fn(),
    onUnsavedChange,
  });
  return onUnsavedChange;
};

beforeEach(() => {
  vi.mocked(api.fetchEntry).mockResolvedValue({ values: { title: 'Hello' }, body: '' });
});

describe('EntryEditor', () => {
  it('reports unsaved changes once the editor types', async () => {
    const onUnsavedChange = renderEditor('hello');

    await userEvent.type(await screen.findByLabelText('Title'), '!');

    expect(onUnsavedChange).toHaveBeenLastCalledWith(true);
  });

  it('reports no unsaved changes for an entry that was only opened', async () => {
    const onUnsavedChange = renderEditor('hello');

    await screen.findByLabelText('Title');

    expect(onUnsavedChange).not.toHaveBeenCalledWith(true);
  });

  it('reports no unsaved changes for a new entry nobody has typed in yet', async () => {
    const onUnsavedChange = renderEditor();

    await screen.findByLabelText('Title');

    expect(onUnsavedChange).not.toHaveBeenCalledWith(true);
  });
});
