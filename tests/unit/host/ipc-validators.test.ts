import { describe, expect, it } from 'vitest';
import {
  parseExclusionEntry,
  parseUpdateSettingsInput,
} from '../../../src/main/host/ipc-validators.js';

describe('ipc-validators', () => {
  it('validates and trims exclusion entries', () => {
    expect(parseExclusionEntry('  notepad.exe  ')).toBe('notepad.exe');
    expect(() => parseExclusionEntry('')).toThrow();
    expect(() => parseExclusionEntry('a'.repeat(129))).toThrow();
    expect(() => parseExclusionEntry(123)).toThrow();
  });

  it('validates settings payloads and rejects invalid types or non-numeric clientId', () => {
    expect(
      parseUpdateSettingsInput({
        discordClientId: '  12345  ',
        pollIntervalMs: 1500,
        autoReconnect: true,
      }),
    ).toEqual({
      discordClientId: '12345',
      pollIntervalMs: 1500,
      autoReconnect: true,
    });

    expect(() => parseUpdateSettingsInput(null)).toThrow();
    expect(() => parseUpdateSettingsInput({ discordClientId: 'not-a-number' })).toThrow();
    expect(() => parseUpdateSettingsInput({ autoReconnect: 'yes' })).toThrow();
    expect(() => parseUpdateSettingsInput({ pollIntervalMs: Number.NaN })).toThrow();
  });
});
