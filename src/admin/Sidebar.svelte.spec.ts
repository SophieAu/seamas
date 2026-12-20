import { render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { strings } from '../strings';
import Sidebar from './Sidebar.svelte';

const cmsConfig = {
  name: 'Test',
  mediaDir: 'public/images',
  publicPath: '/images',
  collections: {},
};

const renderSidebar = () =>
  render(Sidebar, { cmsConfig, currentScreen: { name: 'home' }, onOpen: vi.fn() });

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('Sidebar', () => {
  it('offers to sign out on the built site', () => {
    vi.stubEnv('DEV', false);
    renderSidebar();

    expect(screen.getByRole('button', { name: strings.sidebar.signOut })).toBeTruthy();
  });

  it('has nothing to sign out of in local mode', () => {
    vi.stubEnv('DEV', true);
    renderSidebar();

    expect(screen.queryByRole('button', { name: strings.sidebar.signOut })).toBeNull();
  });
});
