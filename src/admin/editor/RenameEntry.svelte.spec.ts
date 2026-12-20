import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { strings } from '../../strings';
import RenameEntry from './RenameEntry.svelte';

const startRename = async (newName: string) => {
  await userEvent.click(screen.getByRole('button', { name: strings.rename.start }));
  const input = screen.getByLabelText(strings.rename.fileName);
  await userEvent.clear(input);
  await userEvent.type(input, newName);
  await userEvent.click(screen.getByRole('button', { name: strings.rename.save }));
};

describe('RenameEntry', () => {
  it('renames to the slugified name', async () => {
    const onRename = vi.fn().mockResolvedValue(true);
    render(RenameEntry, { id: 'hello-world', hasUnsavedChanges: false, onRename });

    await startRename('My New Post!');

    expect(onRename).toHaveBeenCalledWith('my-new-post');
  });

  it('asks before throwing away unsaved changes, and keeps them when told no', async () => {
    const onRename = vi.fn().mockResolvedValue(true);
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    render(RenameEntry, { id: 'hello-world', hasUnsavedChanges: true, onRename });

    await startRename('new-name');

    expect(confirm).toHaveBeenCalledWith(strings.rename.confirmUnsaved);
    expect(onRename).not.toHaveBeenCalled();
  });

  it('says so when the name is taken', async () => {
    render(RenameEntry, {
      id: 'hello-world',
      hasUnsavedChanges: false,
      onRename: vi.fn().mockResolvedValue(false),
    });

    await startRename('other-post');

    expect(await screen.findByText(strings.rename.taken)).toBeTruthy();
  });
});
