import type { AppStateSnapshot } from '../../shared/types.js';

export function computeSnapshotSignature(snapshot: AppStateSnapshot): string {
  const s = snapshot.settings;
  return [
    snapshot.syncStatus,
    snapshot.connectionStatus,
    snapshot.currentApp?.id ?? '',
    snapshot.currentApp?.displayName ?? '',
    snapshot.currentSession?.startTimestamp ?? 0,
    snapshot.isScreenLocked ? '1' : '0',
    snapshot.isCurrentAppExcluded ? '1' : '0',
    snapshot.lastError ?? '',
    s.discordClientId,
    s.pollIntervalMs,
    s.autoReconnect ? '1' : '0',
    s.exclusions.join('\0'),
  ].join('|');
}

export class SnapshotEmitter {
  private readonly listeners = new Set<(state: AppStateSnapshot) => void>();
  private lastSignature: string | null = null;

  public subscribe(listener: (state: AppStateSnapshot) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public emit(snapshot: AppStateSnapshot, force = false): void {
    const signature = computeSnapshotSignature(snapshot);
    if (!force && signature === this.lastSignature) {
      return;
    }
    this.lastSignature = signature;
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }

  public clear(): void {
    this.listeners.clear();
    this.lastSignature = null;
  }
}
