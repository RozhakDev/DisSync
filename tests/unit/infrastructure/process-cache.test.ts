import { describe, expect, it } from 'vitest';
import { ProcessIdentityCache } from '../../../src/main/infrastructure/win32/process-cache.js';
import { APP_FIXTURES } from '../../support/fixtures.js';

describe('ProcessIdentityCache', () => {
  it('returns cached identity only for matching PID and resets on null or clear', () => {
    const cache = new ProcessIdentityCache();
    expect(cache.get(100)).toBeNull();

    cache.set(100, APP_FIXTURES.vscode);
    expect(cache.get(100)).toBe(APP_FIXTURES.vscode);
    expect(cache.get(200)).toBeNull();

    cache.set(200, null);
    expect(cache.get(100)).toBeNull();
    expect(cache.get(200)).toBeNull();

    cache.set(300, APP_FIXTURES.notepad);
    cache.clear();
    expect(cache.get(300)).toBeNull();
  });
});
