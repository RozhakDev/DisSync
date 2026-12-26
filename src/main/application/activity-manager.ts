import type { ActivitySession, AppIdentity, SyncStatus } from '../../shared/types.js';
import { MIN_RPC_UPDATE_INTERVAL_MS } from '../domain/constants.js';
import type { ActiveWindowSample, RichPresencePayload } from '../domain/ports.js';
import { isAppExcluded } from '../domain/privacy.js';

export type ActivityDecision =
  | { readonly type: 'noop' }
  | { readonly type: 'clear' }
  | { readonly type: 'publish'; readonly payload: RichPresencePayload };

export interface ActivityManagerState {
  readonly currentApp: AppIdentity | null;
  readonly currentSession: ActivitySession | null;
  readonly isScreenLocked: boolean;
  readonly isCurrentAppExcluded: boolean;
}

export class ActivityManager {
  private currentApp: AppIdentity | null = null;
  private currentSession: ActivitySession | null = null;
  private isScreenLocked = false;
  private isCurrentAppExcluded = false;
  private lastPublishedSignature: string | null = null;
  private lastPublishAtMs = 0;

  public getState(): ActivityManagerState {
    return {
      currentApp: this.currentApp,
      currentSession: this.currentSession,
      isScreenLocked: this.isScreenLocked,
      isCurrentAppExcluded: this.isCurrentAppExcluded,
    };
  }

  public evaluate(
    sample: ActiveWindowSample,
    syncStatus: SyncStatus,
    exclusions: readonly string[],
    nowMs: number,
  ): ActivityDecision {
    this.isScreenLocked = sample.isScreenLocked;
    this.currentApp = sample.app;
    this.isCurrentAppExcluded = sample.app !== null && isAppExcluded(sample.app, exclusions);

    if (syncStatus !== 'active' || sample.isScreenLocked || sample.app === null || this.isCurrentAppExcluded) {
      this.currentSession = null;
      if (this.lastPublishedSignature !== null) {
        this.lastPublishedSignature = null;
        return { type: 'clear' };
      }
      return { type: 'noop' };
    }

    const activeApp = sample.app;
    if (this.currentSession === null || this.currentSession.app.id !== activeApp.id) {
      this.currentSession = {
        app: activeApp,
        startTimestamp: nowMs,
      };
    }

    const payload: RichPresencePayload = {
      details: activeApp.displayName,
      startTimestamp: this.currentSession.startTimestamp,
    };
    const signature = `${activeApp.id}|${payload.details}|${payload.startTimestamp}`;

    if (signature === this.lastPublishedSignature) {
      return { type: 'noop' };
    }

    if (this.lastPublishAtMs > 0 && nowMs - this.lastPublishAtMs < MIN_RPC_UPDATE_INTERVAL_MS) {
      return { type: 'noop' };
    }

    this.lastPublishedSignature = signature;
    this.lastPublishAtMs = nowMs;
    return { type: 'publish', payload };
  }

  public resetPublishedState(): void {
    this.lastPublishedSignature = null;
    this.lastPublishAtMs = 0;
  }

  public forceClear(): ActivityDecision {
    this.currentSession = null;
    this.lastPublishedSignature = null;
    return { type: 'clear' };
  }
}
