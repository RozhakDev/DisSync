import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../../../src/main/domain/constants.js';
import { JsonSettingsStore } from '../../../src/main/infrastructure/json-settings-store.js';
import { silentLogger } from '../../support/fakes.js';
import { createTempDirTracker } from '../../support/temp-dir.js';

const tempDirs = createTempDirTracker('dissync-store-');

afterEach(async () => {
  await tempDirs.cleanup();
});

describe('JsonSettingsStore', () => {
  it('returns defaults when settings file does not exist', async () => {
    const dir = await tempDirs.create();
    const store = new JsonSettingsStore(join(dir, 'settings.json'), silentLogger);

    expect(await store.load()).toEqual(DEFAULT_SETTINGS);
  });

  it('saves and reloads normalized settings', async () => {
    const dir = await tempDirs.create();
    const store = new JsonSettingsStore(join(dir, 'settings.json'), silentLogger);

    await store.save({
      discordClientId: '  123456789  ',
      exclusions: ['Notepad.EXE', 'notepad', '  '],
      pollIntervalMs: 100,
      autoReconnect: false,
    });

    expect(await store.load()).toEqual({
      discordClientId: '123456789',
      exclusions: ['notepad'],
      pollIntervalMs: 500,
      autoReconnect: false,
    });
  });

  it('falls back to defaults on corrupted JSON', async () => {
    const dir = await tempDirs.create();
    const filePath = join(dir, 'settings.json');
    await writeFile(filePath, '{ invalid json', 'utf-8');

    const store = new JsonSettingsStore(filePath, silentLogger);
    expect(await store.load()).toEqual(DEFAULT_SETTINGS);
  });

  it('serializes concurrent saves without corrupting the file', async () => {
    const dir = await tempDirs.create();
    const store = new JsonSettingsStore(join(dir, 'settings.json'), silentLogger);

    await Promise.all([
      store.save({ discordClientId: '111', exclusions: ['a'], pollIntervalMs: 1000, autoReconnect: true }),
      store.save({ discordClientId: '222', exclusions: ['b'], pollIntervalMs: 1500, autoReconnect: false }),
      store.save({ discordClientId: '333', exclusions: ['c'], pollIntervalMs: 2000, autoReconnect: true }),
    ]);

    expect(await store.load()).toEqual({
      discordClientId: '333',
      exclusions: ['c'],
      pollIntervalMs: 2000,
      autoReconnect: true,
    });
  });
});
