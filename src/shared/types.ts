export type SyncStatus = 'stopped' | 'active' | 'paused';

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected';

export interface AppIdentity {
  readonly id: string;
  readonly executableName: string;
  readonly displayName: string;
}

export interface ActivitySession {
  readonly app: AppIdentity;
  readonly startTimestamp: number;
}

export interface AppSettings {
  readonly discordClientId: string;
  readonly exclusions: readonly string[];
  readonly pollIntervalMs: number;
  readonly autoReconnect: boolean;
}

export interface AppStateSnapshot {
  readonly syncStatus: SyncStatus;
  readonly connectionStatus: ConnectionStatus;
  readonly currentApp: AppIdentity | null;
  readonly currentSession: ActivitySession | null;
  readonly isScreenLocked: boolean;
  readonly isCurrentAppExcluded: boolean;
  readonly lastError: string | null;
  readonly settings: AppSettings;
}

export interface UpdateSettingsInput {
  readonly discordClientId?: string;
  readonly pollIntervalMs?: number;
  readonly autoReconnect?: boolean;
}

export interface DisSyncApi {
  getState: () => Promise<AppStateSnapshot>;
  startSync: () => Promise<AppStateSnapshot>;
  pauseSync: () => Promise<AppStateSnapshot>;
  stopSync: () => Promise<AppStateSnapshot>;
  updateSettings: (input: UpdateSettingsInput) => Promise<AppStateSnapshot>;
  addExclusion: (entry: string) => Promise<AppStateSnapshot>;
  removeExclusion: (entry: string) => Promise<AppStateSnapshot>;
  onStateChanged: (listener: (state: AppStateSnapshot) => void) => () => void;
}
