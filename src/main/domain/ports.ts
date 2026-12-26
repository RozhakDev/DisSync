import type { AppIdentity, AppSettings, ConnectionStatus } from '../../shared/types.js';

export interface RichPresencePayload {
  readonly details: string;
  readonly startTimestamp: number;
}

export interface ActiveWindowSample {
  readonly app: AppIdentity | null;
  readonly isScreenLocked: boolean;
}

export interface IApplicationDetector {
  sample(): Promise<ActiveWindowSample>;
}

export interface IDiscordRpcClient {
  getStatus(): ConnectionStatus;
  onStatusChange(listener: (status: ConnectionStatus) => void): () => void;
  connect(clientId: string, autoReconnect: boolean): Promise<void>;
  setActivity(payload: RichPresencePayload): Promise<void>;
  clearActivity(): Promise<void>;
  disconnect(): Promise<void>;
}

export interface ISettingsStore {
  load(): Promise<AppSettings>;
  save(settings: AppSettings): Promise<void>;
}

export interface ILogger {
  info(message: string, context?: Record<string, unknown>): void;
  warn(message: string, context?: Record<string, unknown>): void;
  error(message: string, context?: Record<string, unknown>): void;
}
