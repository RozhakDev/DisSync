import { describe, expect, it } from 'vitest';
import {
  MAX_POLL_INTERVAL_MS,
  MIN_POLL_INTERVAL_MS,
  clampPollInterval,
} from '../../src/shared/constants.js';
import { parseUpdateSettingsInput } from '../../src/main/host/ipc-validators.js';

describe('regression: settings poll interval clamping & validation', () => {
  it('clamps below-min, above-max, and fractional poll intervals consistently', () => {
    expect(clampPollInterval(-100)).toBe(MIN_POLL_INTERVAL_MS);
    expect(clampPollInterval(100)).toBe(MIN_POLL_INTERVAL_MS);
    expect(clampPollInterval(999.6)).toBe(1000);
    expect(clampPollInterval(999999)).toBe(MAX_POLL_INTERVAL_MS);
  });

  it('persists typed poll interval values through IPC validator without reverting to 1000ms', () => {
    expect(parseUpdateSettingsInput({ pollIntervalMs: 2500 })).toEqual({ pollIntervalMs: 2500 });
    expect(parseUpdateSettingsInput({ pollIntervalMs: 500 })).toEqual({ pollIntervalMs: 500 });
  });
});
