import { describe, expect, it } from 'vitest';
import { computeBackoffDelay } from '../../../src/main/infrastructure/discord/reconnect-policy.js';

describe('computeBackoffDelay', () => {
  it('doubles delay exponentially and caps at maximum', () => {
    expect(computeBackoffDelay(0)).toBe(2000);
    expect(computeBackoffDelay(1)).toBe(4000);
    expect(computeBackoffDelay(2)).toBe(8000);
    expect(computeBackoffDelay(10)).toBe(30000);
  });

  it('treats negative attempts as attempt zero', () => {
    expect(computeBackoffDelay(-5)).toBe(2000);
  });
});
