import { describe, expect, it } from 'vitest';
import { PollingScheduler } from '../../../src/main/application/polling-scheduler.js';

describe('PollingScheduler', () => {
  it('prevents overlapping executions (single-flight guard)', async () => {
    const scheduler = new PollingScheduler();
    const deferred: { resolve?: () => void } = {};
    const calls: number[] = [];

    const first = scheduler.run(async () => {
      calls.push(1);
      await new Promise<void>((resolve) => {
        deferred.resolve = resolve;
      });
    });

    await scheduler.run(async () => {
      calls.push(2);
    });

    deferred.resolve?.();
    await first;

    expect(calls).toEqual([1]);
  });

  it('marks in-flight tasks stale after invalidate()', async () => {
    const scheduler = new PollingScheduler();
    let observedStale = false;

    await scheduler.run(async (isStale) => {
      expect(isStale()).toBe(false);
      scheduler.invalidate();
      observedStale = isStale();
    });

    expect(observedStale).toBe(true);
  });
});
