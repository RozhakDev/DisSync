import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { toErrorMessage } from '../../shared/errors.js';
import type { AppSettings } from '../../shared/types.js';
import {
  DEFAULT_SETTINGS,
  MAX_CLIENT_ID_LENGTH,
  MAX_EXCLUSIONS_COUNT,
  MAX_EXCLUSION_LENGTH,
  clampPollInterval,
} from '../domain/constants.js';
import type { ILogger, ISettingsStore } from '../domain/ports.js';
import { normalizeExclusionEntry } from '../domain/privacy.js';

function sanitizeSettings(raw: unknown): AppSettings {
  if (typeof raw !== 'object' || raw === null) {
    return DEFAULT_SETTINGS;
  }

  const record = raw as Record<string, unknown>;
  const rawClientId =
    typeof record.discordClientId === 'string' ? record.discordClientId.trim() : '';
  const discordClientId =
    rawClientId.length <= MAX_CLIENT_ID_LENGTH && (rawClientId.length === 0 || /^\d+$/.test(rawClientId))
      ? rawClientId
      : '';

  const exclusions = Array.isArray(record.exclusions)
    ? Array.from(
        new Set(
          record.exclusions
            .filter((entry): entry is string => typeof entry === 'string')
            .map(normalizeExclusionEntry)
            .filter((entry) => entry.length > 0 && entry.length <= MAX_EXCLUSION_LENGTH),
        ),
      ).slice(0, MAX_EXCLUSIONS_COUNT)
    : [];

  const rawPoll =
    typeof record.pollIntervalMs === 'number' && Number.isFinite(record.pollIntervalMs)
      ? Math.round(record.pollIntervalMs)
      : DEFAULT_SETTINGS.pollIntervalMs;
  const pollIntervalMs = clampPollInterval(rawPoll);

  const autoReconnect =
    typeof record.autoReconnect === 'boolean' ? record.autoReconnect : DEFAULT_SETTINGS.autoReconnect;

  return {
    discordClientId,
    exclusions,
    pollIntervalMs,
    autoReconnect,
  };
}

export class JsonSettingsStore implements ISettingsStore {
  private readonly filePath: string;
  private readonly logger: ILogger;
  private writeQueue: Promise<void> = Promise.resolve();

  constructor(filePath: string, logger: ILogger) {
    this.filePath = filePath;
    this.logger = logger;
  }

  public async load(): Promise<AppSettings> {
    try {
      const content = await readFile(this.filePath, 'utf-8');
      return sanitizeSettings(JSON.parse(content));
    } catch (error) {
      const code = (error as NodeJS.ErrnoException | undefined)?.code;
      if (code !== 'ENOENT') {
        this.logger.warn('Failed to load settings file, using defaults', {
          error: toErrorMessage(error),
        });
      }
      return DEFAULT_SETTINGS;
    }
  }

  public async save(settings: AppSettings): Promise<void> {
    const task = this.writeQueue.then(() => this.writeAtomically(settings));
    this.writeQueue = task.catch(() => undefined);
    await task;
  }

  private async writeAtomically(settings: AppSettings): Promise<void> {
    const dir = dirname(this.filePath);
    await mkdir(dir, { recursive: true });

    const sanitized = sanitizeSettings(settings);
    const tempPath = `${this.filePath}.tmp`;
    try {
      await writeFile(tempPath, JSON.stringify(sanitized, null, 2), 'utf-8');
      await rename(tempPath, this.filePath);
    } catch (error) {
      await unlink(tempPath).catch(() => undefined);
      throw error;
    }
  }
}
