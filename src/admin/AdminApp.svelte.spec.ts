import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { strings } from '../strings';
import AdminApp from './AdminApp.svelte';
import * as api from './api';

vi.mock('./api');
vi.mock('virtual:seamas/config', () => ({
  siteUrl: 'https://example.com',
  cmsConfig: {
    name: 'Test site',
    mediaDir: 'public/images',
    publicPath: '/images',
    collections: {
      posts: {
        kind: 'list',
        label: 'Posts',
        schema: z.object({ title: z.string() }),
        folder: 'content/posts',
        create: true,
        delete: true,
      },
    },
  },
}));

beforeEach(() => {
  location.hash = '#/entry/posts/hello';
  vi.mocked(api.fetchEntry).mockResolvedValue({ values: { title: 'Hello' }, body: '' });
  vi.mocked(api.fetchEntries).mockResolvedValue([]);
  vi.mocked(api.fetchRecentEntries).mockResolvedValue([]);
});

describe('AdminApp', () => {
  it('asks before leaving unsaved changes, and stays when told no', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    render(AdminApp);

    await userEvent.type(await screen.findByLabelText('Title'), '!');
    await userEvent.click(screen.getByRole('button', { name: strings.sidebar.home }));

    expect(confirm).toHaveBeenCalledWith(strings.editor.confirmLeave);
    expect(screen.getByLabelText<HTMLInputElement>('Title').value).toBe('Hello!');
  });

  it('stays on the entry when the back button is cancelled', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    render(AdminApp);

    await userEvent.type(await screen.findByLabelText('Title'), '!');
    location.hash = '#/home';
    await new Promise(resolve => window.addEventListener('hashchange', resolve, { once: true }));

    expect(location.hash).toBe('#/entry/posts/hello');
    expect(screen.getByLabelText<HTMLInputElement>('Title').value).toBe('Hello!');
  });
});
