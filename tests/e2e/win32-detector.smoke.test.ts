import { describe, expect, it } from 'vitest';
import { Win32ApplicationDetector } from '../../src/main/infrastructure/win32/win32-detector.js';
import { silentLogger } from '../support/fakes.js';

const describeWin32 = process.platform === 'win32' ? describe : describe.skip;

describeWin32('e2e smoke: Win32ApplicationDetector (Koffi, non-admin)', () => {
  it('samples foreground window without throwing and returns a valid shape', async () => {
    const detector = new Win32ApplicationDetector(silentLogger);
    const sample = await detector.sample();

    expect(typeof sample.isScreenLocked).toBe('boolean');
    if (sample.app !== null) {
      expect(sample.app.id.length).toBeGreaterThan(0);
      expect(sample.app.executableName.length).toBeGreaterThan(0);
      expect(sample.app.displayName.length).toBeGreaterThan(0);
      expect(sample.app.displayName).not.toMatch(/[\\/]/);
    }
  });
});
