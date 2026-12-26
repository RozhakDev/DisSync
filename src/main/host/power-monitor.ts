import { powerMonitor } from 'electron';
import type { SyncController } from '../application/sync-controller.js';

export function bindPowerMonitor(controller: SyncController): () => void {
  const onLock = (): void => {
    void controller.handleSystemLock();
  };
  const onUnlock = (): void => {
    void controller.handleSystemUnlock();
  };
  const onSuspend = (): void => {
    void controller.handleSystemSuspend();
  };
  const onResume = (): void => {
    void controller.handleSystemResume();
  };

  powerMonitor.on('lock-screen', onLock);
  powerMonitor.on('unlock-screen', onUnlock);
  powerMonitor.on('suspend', onSuspend);
  powerMonitor.on('resume', onResume);

  return () => {
    powerMonitor.removeListener('lock-screen', onLock);
    powerMonitor.removeListener('unlock-screen', onUnlock);
    powerMonitor.removeListener('suspend', onSuspend);
    powerMonitor.removeListener('resume', onResume);
  };
}
