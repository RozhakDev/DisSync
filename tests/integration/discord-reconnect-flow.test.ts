import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SyncController } from '../../src/main/application/sync-controller.js';
import { DiscordRpcAdapter } from '../../src/main/infrastructure/discord/discord-rpc-adapter.js';
import { JsonSettingsStore } from '../../src/main/infrastructure/json-settings-store.js';
import { InMemoryRpcTransport, silentLogger } from '../support/fakes.js';
import { APP_FIXTURES, TEST_DISCORD_CLIENT_ID } from '../support/fixtures.js';
import { createTempDirTracker } from '../support/temp-dir.js';

const tempDirs = createTempDirTracker('dissync-reconnect-');

afterEach(async () => {
  vi.useRealTimers();
  await tempDirs.cleanup();
});

describe('Discord reconnect flow integration', () => {
  it('reconnects after disconnect and republishes the active application', async () => {
    vi.useFakeTimers();
    const dir = await tempDirs.create();
    const transports: InMemoryRpcTransport[] = [];

    const controller = new SyncController({
      detector: { sample: async () => ({ app: APP_FIXTURES.vscode, isScreenLocked: false }) },
      rpcClient: new DiscordRpcAdapter(silentLogger, {
        create: () => {
          const transport = new InMemoryRpcTransport();
          transports.push(transport);
          return transport;
        },
      }),
      settingsStore: new JsonSettingsStore(join(dir, 'settings.json'), silentLogger),
      logger: silentLogger,
      envClientId: TEST_DISCORD_CLIENT_ID,
      now: () => 5000,
    });

    await controller.initialize();
    await controller.start();
    expect(transports).toHaveLength(1);
    expect(transports[0]!.setActivityCalls).toEqual([{ details: 'Code', startTimestamp: 5000 }]);

    transports[0]!.emit('disconnected');
    expect(controller.getSnapshot().connectionStatus).toBe('disconnected');

    await vi.advanceTimersByTimeAsync(2000);
    await Promise.resolve();

    expect(transports).toHaveLength(2);
    expect(controller.getSnapshot().connectionStatus).toBe('connected');
    expect(transports[1]!.setActivityCalls).toEqual([{ details: 'Code', startTimestamp: 5000 }]);

    await controller.shutdown();
  });
});
