import type { AppSettings, UpdateSettingsInput } from '../../shared/types.js';
import { DEFAULT_SETTINGS, clampPollInterval } from '../domain/constants.js';
import type { ISettingsStore } from '../domain/ports.js';
import { normalizeExclusionEntry } from '../domain/privacy.js';

export interface UpdateSettingsResult {
  readonly settings: AppSettings;
  readonly clientIdChanged: boolean;
}

export class SettingsService {
  private readonly store: ISettingsStore;
  private current: AppSettings = DEFAULT_SETTINGS;

  constructor(store: ISettingsStore) {
    this.store = store;
  }

  public get(): AppSettings {
    return this.current;
  }

  public async load(envClientId: string): Promise<AppSettings> {
    const loaded = await this.store.load();
    this.current = {
      ...loaded,
      discordClientId: loaded.discordClientId.trim() || envClientId.trim(),
    };
    return this.current;
  }

  public async update(input: UpdateSettingsInput): Promise<UpdateSettingsResult> {
    const nextClientId =
      input.discordClientId !== undefined ? input.discordClientId.trim() : this.current.discordClientId;
    const nextPollInterval =
      input.pollIntervalMs !== undefined
        ? clampPollInterval(input.pollIntervalMs)
        : this.current.pollIntervalMs;
    const nextAutoReconnect =
      input.autoReconnect !== undefined ? input.autoReconnect : this.current.autoReconnect;

    const clientIdChanged = nextClientId !== this.current.discordClientId;
    this.current = {
      ...this.current,
      discordClientId: nextClientId,
      pollIntervalMs: nextPollInterval,
      autoReconnect: nextAutoReconnect,
    };

    await this.store.save(this.current);
    return { settings: this.current, clientIdChanged };
  }

  public async addExclusion(entry: string): Promise<boolean> {
    const normalized = normalizeExclusionEntry(entry);
    if (normalized.length === 0) {
      return false;
    }

    const exists = this.current.exclusions.some((item) => normalizeExclusionEntry(item) === normalized);
    if (exists) {
      return false;
    }

    this.current = {
      ...this.current,
      exclusions: [...this.current.exclusions, normalized],
    };
    await this.store.save(this.current);
    return true;
  }

  public async removeExclusion(entry: string): Promise<void> {
    const target = normalizeExclusionEntry(entry);
    this.current = {
      ...this.current,
      exclusions: this.current.exclusions.filter((item) => normalizeExclusionEntry(item) !== target),
    };
    await this.store.save(this.current);
  }
}
