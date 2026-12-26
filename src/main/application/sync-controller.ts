import { toErrorMessage } from '../../shared/errors.js';
import type {
  AppStateSnapshot,
  ConnectionStatus,
  SyncStatus,
  UpdateSettingsInput,
} from '../../shared/types.js';
import type {
  IApplicationDetector,
  IDiscordRpcClient,
  ILogger,
  ISettingsStore,
} from '../domain/ports.js';
import { ActivityManager } from './activity-manager.js';
import { PollingScheduler } from './polling-scheduler.js';
import { SettingsService } from './settings-service.js';
import { SnapshotEmitter } from './snapshot-emitter.js';

export interface SyncControllerDeps {
  readonly detector: IApplicationDetector;
  readonly rpcClient: IDiscordRpcClient;
  readonly settingsStore: ISettingsStore;
  readonly logger: ILogger;
  readonly envClientId?: string | undefined;
  readonly now?: () => number;
  readonly onSystemLockChange?: (locked: boolean) => void;
}

export class SyncController {
  private readonly detector: IApplicationDetector;
  private readonly rpcClient: IDiscordRpcClient;
  private readonly logger: ILogger;
  private readonly envClientId: string;
  private readonly now: () => number;
  private readonly onSystemLockChange: ((locked: boolean) => void) | undefined;

  private readonly activityManager = new ActivityManager();
  private readonly settingsService: SettingsService;
  private readonly scheduler = new PollingScheduler();
  private readonly emitter = new SnapshotEmitter();

  private syncStatus: SyncStatus = 'stopped';
  private connectionStatus: ConnectionStatus = 'disconnected';
  private lastError: string | null = null;
  private isSystemSuspended = false;
  private isSystemLocked = false;
  private unsubscribeRpcStatus: (() => void) | null = null;

  constructor(deps: SyncControllerDeps) {
    this.detector = deps.detector;
    this.rpcClient = deps.rpcClient;
    this.logger = deps.logger;
    this.envClientId = deps.envClientId?.trim() ?? '';
    this.now = deps.now ?? (() => Date.now());
    this.onSystemLockChange = deps.onSystemLockChange;
    this.settingsService = new SettingsService(deps.settingsStore);
  }

  public async initialize(): Promise<void> {
    await this.settingsService.load(this.envClientId);
    this.connectionStatus = this.rpcClient.getStatus();
    this.unsubscribeRpcStatus = this.rpcClient.onStatusChange((status) => {
      this.connectionStatus = status;
      if (status === 'connected' && this.canPublish()) {
        this.activityManager.resetPublishedState();
        void this.pollOnce();
      }
      this.emitter.emit(this.getSnapshot());
    });
    this.emitter.emit(this.getSnapshot(), true);
  }

  public getSnapshot(): AppStateSnapshot {
    const activity = this.activityManager.getState();
    return {
      syncStatus: this.syncStatus,
      connectionStatus: this.connectionStatus,
      currentApp: activity.currentApp,
      currentSession: activity.currentSession,
      isScreenLocked: this.isSystemLocked || activity.isScreenLocked,
      isCurrentAppExcluded: activity.isCurrentAppExcluded,
      lastError: this.lastError,
      settings: this.settingsService.get(),
    };
  }

  public onStateChanged(listener: (state: AppStateSnapshot) => void): () => void {
    return this.emitter.subscribe(listener);
  }

  public async start(): Promise<AppStateSnapshot> {
    this.lastError = null;
    this.syncStatus = 'active';
    this.scheduler.invalidate();

    if (this.canPublish()) {
      this.startPolling();
    }

    const { discordClientId, autoReconnect } = this.settingsService.get();
    if (discordClientId.length === 0) {
      this.lastError = 'Discord Application ID is not configured.';
      this.logger.warn(this.lastError);
    } else if (!this.isSystemSuspended) {
      await this.connectSafely(discordClientId, autoReconnect, 'Failed to connect to Discord.');
    }

    if (this.syncStatus === 'active' && !this.isSystemSuspended) {
      await this.pollOnce();
    }
    this.emitter.emit(this.getSnapshot());
    return this.getSnapshot();
  }

  public async pause(): Promise<AppStateSnapshot> {
    this.syncStatus = 'paused';
    await this.haltPublishing();
    return this.getSnapshot();
  }

  public async stop(): Promise<AppStateSnapshot> {
    this.syncStatus = 'stopped';
    await this.haltPublishing();
    return this.getSnapshot();
  }

  public async refreshSample(): Promise<void> {
    if (!this.isSystemLocked && !this.isSystemSuspended) {
      await this.pollOnce();
    }
  }

  public async handleSystemLock(): Promise<void> {
    this.isSystemLocked = true;
    this.onSystemLockChange?.(true);
    await this.haltPublishing();
  }

  public async handleSystemUnlock(): Promise<void> {
    this.isSystemLocked = false;
    this.scheduler.invalidate();
    this.onSystemLockChange?.(false);

    if (this.canPublish()) {
      this.activityManager.resetPublishedState();
      this.startPolling();
      await this.pollOnce();
    }
    this.emitter.emit(this.getSnapshot());
  }

  public async handleSystemSuspend(): Promise<void> {
    this.isSystemSuspended = true;
    await this.haltPublishing();
  }

  public async handleSystemResume(): Promise<void> {
    this.isSystemSuspended = false;
    this.scheduler.invalidate();

    if (this.canPublish()) {
      this.activityManager.resetPublishedState();
      this.startPolling();
      const { discordClientId, autoReconnect } = this.settingsService.get();
      if (discordClientId.length > 0 && this.connectionStatus !== 'connected') {
        await this.connectSafely(discordClientId, autoReconnect, 'Failed to reconnect to Discord.');
      }
      await this.pollOnce();
    }
    this.emitter.emit(this.getSnapshot());
  }

  public async updateSettings(input: UpdateSettingsInput): Promise<AppStateSnapshot> {
    const { settings, clientIdChanged } = await this.settingsService.update(input);
    if (this.canPublish()) {
      this.startPolling();
      if (clientIdChanged && settings.discordClientId.length > 0) {
        this.scheduler.invalidate();
        await this.rpcClient.disconnect();
        this.activityManager.resetPublishedState();
        const connected = await this.connectSafely(
          settings.discordClientId,
          settings.autoReconnect,
          'Failed to reconnect with new Client ID.',
        );
        if (connected) {
          this.lastError = null;
        }
      }
    }
    this.emitter.emit(this.getSnapshot());
    return this.getSnapshot();
  }

  public async addExclusion(entry: string): Promise<AppStateSnapshot> {
    if (await this.settingsService.addExclusion(entry)) {
      await this.pollOnce();
      this.emitter.emit(this.getSnapshot());
    }
    return this.getSnapshot();
  }

  public async removeExclusion(entry: string): Promise<AppStateSnapshot> {
    await this.settingsService.removeExclusion(entry);
    await this.pollOnce();
    this.emitter.emit(this.getSnapshot());
    return this.getSnapshot();
  }

  public async shutdown(): Promise<void> {
    this.scheduler.invalidate();
    this.scheduler.stop();
    this.activityManager.forceClear();
    await this.safeClearActivity();
    await this.rpcClient.disconnect();
    this.unsubscribeRpcStatus?.();
    this.unsubscribeRpcStatus = null;
    this.emitter.clear();
  }

  private canPublish(): boolean {
    return this.syncStatus === 'active' && !this.isSystemLocked && !this.isSystemSuspended;
  }

  private startPolling(): void {
    this.scheduler.start(this.settingsService.get().pollIntervalMs, () => this.pollOnce());
  }

  private async haltPublishing(): Promise<void> {
    this.scheduler.invalidate();
    this.scheduler.stop();
    this.activityManager.forceClear();
    await this.safeClearActivity();
    this.emitter.emit(this.getSnapshot());
  }

  private async connectSafely(clientId: string, autoReconnect: boolean, fallback: string): Promise<boolean> {
    try {
      await this.rpcClient.connect(clientId, autoReconnect);
      return true;
    } catch (error) {
      this.lastError = toErrorMessage(error, fallback);
      this.logger.warn(fallback, { error: this.lastError });
      return false;
    }
  }

  private async pollOnce(): Promise<void> {
    try {
      await this.scheduler.run(async (isStale) => {
        const sample = await this.detector.sample();
        if (isStale()) {
          return;
        }
        const decision = this.activityManager.evaluate(
          sample,
          this.syncStatus,
          this.settingsService.get().exclusions,
          this.now(),
        );
        if (decision.type === 'publish') {
          if (this.canPublish() && this.connectionStatus === 'connected') {
            await this.rpcClient.setActivity(decision.payload);
          } else {
            this.activityManager.resetPublishedState();
          }
        } else if (decision.type === 'clear') {
          await this.safeClearActivity();
        }
        this.emitter.emit(this.getSnapshot());
      });
    } catch (error) {
      this.logger.warn('Active window polling failed', { error: toErrorMessage(error) });
    }
  }

  private async safeClearActivity(): Promise<void> {
    if (this.connectionStatus !== 'connected') {
      return;
    }
    try {
      await this.rpcClient.clearActivity();
    } catch (error) {
      this.logger.warn('Failed to clear Discord activity', { error: toErrorMessage(error) });
    }
  }
}
