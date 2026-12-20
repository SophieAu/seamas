import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { strings } from '../../strings';
import * as api from '../api';
import HomeScreen from './HomeScreen.svelte';

vi.mock('../api');

const cmsConfig = {
  name: 'Test site',
  mediaDir: 'public/images',
  publicPath: '/images',
  collections: {},
};

const hello = {
  path: 'content/posts/hello.md',
  isDeleted: false,
  entry: { collection: 'posts', id: 'hello', title: 'Hello', modified: 0, isDraft: false },
};

const renderHome = () => render(HomeScreen, { cmsConfig, siteUrl: '', onOpen: vi.fn() });

beforeEach(() => {
  vi.stubEnv('DEV', false);
  vi.mocked(api.fetchRecentEntries).mockResolvedValue([]);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('HomeScreen publishing', () => {
  it('lists the unpublished changes and publishes them, then shows there’s nothing left', async () => {
    vi.mocked(api.fetchUnpublishedChanges).mockResolvedValueOnce([
      hello,
      { path: 'content/posts/old.md', isDeleted: true },
    ]);
    vi.mocked(api.fetchUnpublishedChanges).mockResolvedValueOnce([]);
    vi.mocked(api.publish).mockResolvedValue({ outcome: 'published', branch: 'cms/user_1' });
    renderHome();

    expect(await screen.findByRole('button', { name: 'Hello' })).toBeTruthy();
    expect(screen.getByText('content/posts/old.md')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: strings.home.publish }));

    expect(await screen.findByText(strings.home.published)).toBeTruthy();
    expect(screen.getByText(strings.home.noUnpublished)).toBeTruthy();
  });

  it('says how to sort out a conflict, and keeps the changes listed', async () => {
    vi.mocked(api.fetchUnpublishedChanges).mockResolvedValue([hello]);
    vi.mocked(api.publish).mockResolvedValue({ outcome: 'conflict', branch: 'cms/user_1' });
    renderHome();

    await userEvent.click(await screen.findByRole('button', { name: strings.home.publish }));

    expect(await screen.findByText(strings.home.publishConflict('cms/user_1'))).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Hello' })).toBeTruthy();
  });

  it('can’t publish when everything is published', async () => {
    vi.mocked(api.fetchUnpublishedChanges).mockResolvedValue([]);
    renderHome();

    await screen.findByText(strings.home.noUnpublished);

    expect(
      (screen.getByRole('button', { name: strings.home.publish }) as HTMLButtonElement).disabled,
    ).toBe(true);
  });

  it('has nothing to publish in local mode', async () => {
    vi.stubEnv('DEV', true);
    renderHome();

    expect(screen.queryByRole('button', { name: strings.home.publish })).toBeNull();
    expect(api.fetchUnpublishedChanges).not.toHaveBeenCalled();
  });
});
