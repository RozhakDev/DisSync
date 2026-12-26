import type { UpdateSettingsInput } from '../../shared/types.js';
import {
  MAX_CLIENT_ID_LENGTH,
  MAX_EXCLUSION_LENGTH,
  clampPollInterval,
} from '../domain/constants.js';

const CLIENT_ID_PATTERN = /^\d+$/;

export function parseExclusionEntry(raw: unknown): string {
  if (typeof raw !== 'string') {
    throw new Error('Exclusion entry must be a string.');
  }

  const trimmed = raw.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_EXCLUSION_LENGTH) {
    throw new Error('Exclusion entry length is invalid.');
  }

  return trimmed;
}

export function parseUpdateSettingsInput(raw: unknown): UpdateSettingsInput {
  if (typeof raw !== 'object' || raw === null) {
    throw new Error('Settings payload must be an object.');
  }

  const record = raw as Record<string, unknown>;
  const result: {
    discordClientId?: string;
    pollIntervalMs?: number;
    autoReconnect?: boolean;
  } = {};

  if (record.discordClientId !== undefined) {
    if (typeof record.discordClientId !== 'string') {
      throw new Error('discordClientId must be a string.');
    }
    const trimmed = record.discordClientId.trim();
    if (trimmed.length > MAX_CLIENT_ID_LENGTH) {
      throw new Error('discordClientId exceeds maximum length.');
    }
    if (trimmed.length > 0 && !CLIENT_ID_PATTERN.test(trimmed)) {
      throw new Error('discordClientId must contain digits only.');
    }
    result.discordClientId = trimmed;
  }

  if (record.pollIntervalMs !== undefined) {
    if (typeof record.pollIntervalMs !== 'number' || !Number.isFinite(record.pollIntervalMs)) {
      throw new Error('pollIntervalMs must be a finite number.');
    }
    result.pollIntervalMs = clampPollInterval(record.pollIntervalMs);
  }

  if (record.autoReconnect !== undefined) {
    if (typeof record.autoReconnect !== 'boolean') {
      throw new Error('autoReconnect must be a boolean.');
    }
    result.autoReconnect = record.autoReconnect;
  }

  return result;
}
