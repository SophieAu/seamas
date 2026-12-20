import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { strings } from '../../strings';
import * as api from '../api';
import ImageBox from './ImageBox.svelte';

vi.mock('../api');

beforeEach(() => {
  vi.mocked(api.fetchMedia).mockResolvedValue([
    { name: 'hero.jpg', path: '/images/hero.jpg', usedBy: [] },
    { name: 'logo.png', path: '/images/logo.png', usedBy: [] },
  ]);
});

describe('ImageBox', () => {
  it('sets the field to an image chosen from the media library', async () => {
    const onChange = vi.fn();
    render(ImageBox, { id: 'field-hero', value: '', onChange });

    await userEvent.click(screen.getByRole('button', { name: strings.image.choose }));
    await userEvent.click(await screen.findByRole('button', { name: 'logo.png' }));

    expect(onChange).toHaveBeenCalledWith('/images/logo.png');
  });
});
