import { DEFAULT_SETTINGS } from '../../src/main/domain/constants.js';
import type { AppIdentity, AppSettings, AppStateSnapshot } from '../../src/shared/types.js';

export const TEST_DISCORD_CLIENT_ID = '100000000000000000';

export const APP_FIXTURES = {
  vscode: { id: 'code.exe', executableName: 'Code.exe', displayName: 'Code' },
  notepad: { id: 'notepad.exe', executableName: 'notepad.exe', displayName: 'notepad' },
} as const satisfies Record<string, AppIdentity>;

export function createSettingsFixture(overrides: Partial<AppSettings> = {}): AppSettings {
  return {
    ...DEFAULT_SETTINGS,
    discordClientId: TEST_DISCORD_CLIENT_ID,
    ...overrides,
  };
}

export function createSnapshotFixture(overrides: Partial<AppStateSnapshot> = {}): AppStateSnapshot {
  return {
    syncStatus: 'stopped',
    connectionStatus: 'disconnected',
    currentApp: null,
    currentSession: null,
    isScreenLocked: false,
    isCurrentAppExcluded: false,
    lastError: null,
    settings: createSettingsFixture(),
    ...overrides,
  };
}
