import { afterEach, describe, expect, it, vi } from 'vitest';
import { SyncController } from '../../src/main/application/sync-controller.js';
import type { ActiveWindowSample } from '../../src/main/domain/ports.js';
import { createControllerDeps, silentLogger } from '../support/fakes.js';
import { APP_FIXTURES } from '../support/fixtures.js';

afterEach(() => {
  vi.useRealTimers();
});

describe('regression: SyncController lifecycle & stale polls', () => {
  it('deduplicates state emissions on identical polls', async () => {
    const deps = createControllerDeps(async () => ({ app: APP_FIXTURES.vscode, isScreenLocked: false }));
    const controller = new SyncController({ ...deps, logger: silentLogger, now: () => 1000 });

    const listener = vi.fn();
    controller.onStateChanged(listener);
    await controller.initialize();
    await controller.start();

    const countAfterStart = listener.mock.calls.length;
    await controller.refreshSample();
    await controller.refreshSample();

    expect(listener).toHaveBeenCalledTimes(countAfterStart);
    await controller.shutdown();
  });

  it('stops polling on pause and discards stale sample results', async () => {
    vi.useFakeTimers();
    const deferred: { resolve?: (sample: ActiveWindowSample) => void } = {};
    const deps = createControllerDeps(
      () =>
        new Promise<ActiveWindowSample>((resolve) => {
          deferred.resolve = resolve;
        }),
    );

    const controller = new SyncController({ ...deps, logger: silentLogger, now: () => 1000 });
    await controller.initialize();

    const startPromise = controller.start();
    await Promise.resolve();
    await controller.pause();
    deferred.resolve?.({ app: APP_FIXTURES.vscode, isScreenLocked: false });
    await startPromise;

    expect(deps.rpcClient.setActivity).not.toHaveBeenCalled();

    const sampleCallsAfterPause = (deps.detector.sample as ReturnType<typeof vi.fn>).mock.calls.length;
    await vi.advanceTimersByTimeAsync(2000);
    expect(deps.detector.sample).toHaveBeenCalledTimes(sampleCallsAfterPause);
    await controller.shutdown();
  });

  it('clears activity on lock/suspend and restores polling on unlock/resume', async () => {
    const onLockChange = vi.fn();
    const deps = createControllerDeps(async () => ({ app: APP_FIXTURES.vscode, isScreenLocked: false }));
    const controller = new SyncController({
      ...deps,
      logger: silentLogger,
      onSystemLockChange: onLockChange,
      now: () => 1000,
    });

    await controller.initialize();
    await controller.start();
    expect(deps.rpcClient.setActivity).toHaveBeenCalledTimes(1);

    await controller.handleSystemLock();
    expect(onLockChange).toHaveBeenCalledWith(true);
    expect(controller.getSnapshot().isScreenLocked).toBe(true);
    expect(deps.rpcClient.clearActivity).toHaveBeenCalledTimes(1);

    await controller.handleSystemUnlock();
    expect(onLockChange).toHaveBeenCalledWith(false);
    expect(controller.getSnapshot().isScreenLocked).toBe(false);
    expect(deps.rpcClient.setActivity).toHaveBeenCalledTimes(2);

    await controller.handleSystemSuspend();
    expect(deps.rpcClient.clearActivity).toHaveBeenCalledTimes(2);

    await controller.handleSystemResume();
    expect(deps.rpcClient.setActivity).toHaveBeenCalledTimes(3);

    await controller.shutdown();
  });
});
