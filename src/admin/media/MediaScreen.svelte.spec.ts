import { render, screen, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { strings } from '../../strings';
import type { MediaFile } from '../../types';
import * as api from '../api';
import MediaScreen from './MediaScreen.svelte';

vi.mock('../api');

const homeSummary = {
  collection: 'home',
  id: '',
  title: 'Home page',
  modified: 0,
  isDraft: false,
};

const mediaFiles: MediaFile[] = [
  { name: 'hero.jpg', path: '/images/hero.jpg', usedBy: [homeSummary] },
  { name: 'old.jpg', path: '/images/old.jpg', usedBy: [] },
];

beforeEach(() => {
  vi.mocked(api.fetchMedia).mockResolvedValue(mediaFiles);
  vi.mocked(api.deleteMedia).mockResolvedValue();
  vi.spyOn(window, 'confirm').mockReturnValue(true);
});

describe('MediaScreen', () => {
  it('lists where a used image appears and opens that entry', async () => {
    const onOpen = vi.fn();
    render(MediaScreen, { onOpen });
    const heroCard = within(await screen.findByRole('listitem', { name: 'hero.jpg' }));

    await userEvent.click(heroCard.getByRole('button', { name: 'Home page' }));

    expect(onOpen).toHaveBeenCalledWith({ name: 'entry', collection: 'home' });
    expect(heroCard.queryByRole('button', { name: strings.media.delete })).toBeNull();
  });

  it('deletes an unused image after asking', async () => {
    render(MediaScreen, { onOpen: vi.fn() });
    const oldCard = within(await screen.findByRole('listitem', { name: 'old.jpg' }));

    await userEvent.click(oldCard.getByRole('button', { name: strings.media.delete }));

    expect(api.deleteMedia).toHaveBeenCalledWith('old.jpg');
  });
});
