import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import * as api from '../api';
import ReferenceSelect from './ReferenceSelect.svelte';

vi.mock('../api');

describe('ReferenceSelect', () => {
  it('lists the collection’s entries by title and stores the chosen entry’s id', async () => {
    vi.mocked(api.fetchEntries).mockResolvedValue([
      { collection: 'artwork', id: 'the_chain', title: 'The Chain', modified: 2, isDraft: false },
      { collection: 'artwork', id: 'valentine', title: 'Valentine', modified: 1, isDraft: false },
    ]);
    const onChange = vi.fn();
    render(ReferenceSelect, {
      id: 'field-artwork',
      collection: 'artwork',
      value: 'the_chain',
      isOptional: false,
      onChange,
    });
    const select = screen.getByRole<HTMLSelectElement>('combobox');
    const valentine = await screen.findByRole('option', { name: 'Valentine' });

    expect(select.value).toBe('the_chain');

    await userEvent.selectOptions(select, valentine);

    expect(api.fetchEntries).toHaveBeenCalledWith('artwork');
    expect(onChange).toHaveBeenCalledWith('valentine');
  });
});
