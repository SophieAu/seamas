import { describe, expect, it } from 'vitest';
import { isAdminPath } from './auth';

describe('isAdminPath', () => {
  it.each(['/admin', '/admin/', '/admin/api/entry'])('counts %s as Seamas', pathname => {
    expect(isAdminPath(pathname)).toBe(true);
  });

  it.each(['/', '/posts/hello', '/administrator', '/blog/admin'])(
    'leaves %s to the site',
    pathname => {
      expect(isAdminPath(pathname)).toBe(false);
    },
  );
});
