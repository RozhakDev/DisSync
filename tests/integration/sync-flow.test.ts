import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SyncController } from '../../src/main/application/sync-controller.js';
import type { ActiveWindowSample } from '../../src/main/domain/ports.js';
import { DiscordRpcAdapter } from '../../src/main/infrastructure/discord/discord-rpc-adapter.js';
import { JsonSettingsStore } from '../../src/main/infrastructure/json-settings-store.js';
import { InMemoryRpcTransport, silentLogger } from '../support/fakes.js';
import { APP_FIXTURES, TEST_DISCORD_CLIENT_ID } from '../support/fixtures.js';
import { createTempDirTracker } from '../support/temp-dir.js';

const tempDirs = createTempDirTracker('dissync-int-');

afterEach(async () => {
  vi.useRealTimers();
  await tempDirs.cleanup();
});

describe('DisSync end-to-end sync flow integration', () => {
  it('handles start, switching, exclusion, pause/resume, persistence, and shutdown', async () => {
    const dir = await tempDirs.create();
    const settingsPath = join(dir, 'settings.json');

    let currentTime = 10000;
    let activeSample: ActiveWindowSample = { app: APP_FIXTURES.vscode, isScreenLocked: false };

    const transports: InMemoryRpcTransport[] = [];
    const controller = new SyncController({
      detector: { sample: async () => activeSample },
      rpcClient: new DiscordRpcAdapter(silentLogger, {
        create: () => {
          const transport = new InMemoryRpcTransport();
          transports.push(transport);
          return transport;
        },
      }),
      settingsStore: new JsonSettingsStore(settingsPath, silentLogger),
      logger: silentLogger,
      envClientId: TEST_DISCORD_CLIENT_ID,
      now: () => currentTime,
    });

    await controller.initialize();
    await controller.start();

    const transport = transports[0]!;
    expect(transport.setActivityCalls).toEqual([{ details: 'Code', startTimestamp: 10000 }]);

    currentTime = 15000;
    await controller.refreshSample();
    expect(transport.setActivityCalls).toHaveLength(1);

    currentTime = 20000;
    activeSample = { app: APP_FIXTURES.notepad, isScreenLocked: false };
    await controller.refreshSample();
    expect(transport.setActivityCalls).toEqual([
      { details: 'Code', startTimestamp: 10000 },
      { details: 'notepad', startTimestamp: 20000 },
    ]);

    await controller.addExclusion('notepad.exe');
    expect(transport.clearActivityCalls).toBe(1);

    await controller.removeExclusion('notepad');
    currentTime = 25000;
    await controller.refreshSample();
    expect(transport.setActivityCalls).toHaveLength(3);

    await controller.pause();
    expect(transport.clearActivityCalls).toBe(2);

    await controller.updateSettings({ pollIntervalMs: 1500 });
    await controller.addExclusion('keepass.exe');
    await controller.shutdown();
    expect(transport.destroyCalls).toBeGreaterThanOrEqual(1);

    const restarted = new SyncController({
      detector: { sample: async () => activeSample },
      rpcClient: new DiscordRpcAdapter(silentLogger, {
        create: () => new InMemoryRpcTransport(),
      }),
      settingsStore: new JsonSettingsStore(settingsPath, silentLogger),
      logger: silentLogger,
      envClientId: TEST_DISCORD_CLIENT_ID,
    });

    await restarted.initialize();
    expect(restarted.getSnapshot().settings).toEqual({
      discordClientId: TEST_DISCORD_CLIENT_ID,
      exclusions: ['keepass'],
      pollIntervalMs: 1500,
      autoReconnect: true,
    });
    await restarted.shutdown();
  });
});
