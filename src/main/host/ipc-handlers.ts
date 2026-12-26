import { ipcMain, type IpcMainInvokeEvent } from 'electron';
import { IPC_CHANNELS } from '../../shared/ipc-channels.js';
import type { SyncController } from '../application/sync-controller.js';
import { parseExclusionEntry, parseUpdateSettingsInput } from './ipc-validators.js';

const HANDLED_CHANNELS = [
  IPC_CHANNELS.GET_STATE,
  IPC_CHANNELS.START_SYNC,
  IPC_CHANNELS.PAUSE_SYNC,
  IPC_CHANNELS.STOP_SYNC,
  IPC_CHANNELS.UPDATE_SETTINGS,
  IPC_CHANNELS.ADD_EXCLUSION,
  IPC_CHANNELS.REMOVE_EXCLUSION,
] as const;

export function registerIpcHandlers(
  controller: SyncController,
  isTrustedSender: (senderId: number, isMainFrame: boolean) => boolean,
): () => void {
  const assertTrusted = (event: IpcMainInvokeEvent): void => {
    const isMainFrame = event.senderFrame === event.sender.mainFrame;
    if (!isTrustedSender(event.sender.id, isMainFrame)) {
      throw new Error('Untrusted IPC sender.');
    }
  };

  ipcMain.handle(IPC_CHANNELS.GET_STATE, (event) => {
    assertTrusted(event);
    return controller.getSnapshot();
  });

  ipcMain.handle(IPC_CHANNELS.START_SYNC, (event) => {
    assertTrusted(event);
    return controller.start();
  });

  ipcMain.handle(IPC_CHANNELS.PAUSE_SYNC, (event) => {
    assertTrusted(event);
    return controller.pause();
  });

  ipcMain.handle(IPC_CHANNELS.STOP_SYNC, (event) => {
    assertTrusted(event);
    return controller.stop();
  });

  ipcMain.handle(IPC_CHANNELS.UPDATE_SETTINGS, (event, input: unknown) => {
    assertTrusted(event);
    return controller.updateSettings(parseUpdateSettingsInput(input));
  });

  ipcMain.handle(IPC_CHANNELS.ADD_EXCLUSION, (event, entry: unknown) => {
    assertTrusted(event);
    return controller.addExclusion(parseExclusionEntry(entry));
  });

  ipcMain.handle(IPC_CHANNELS.REMOVE_EXCLUSION, (event, entry: unknown) => {
    assertTrusted(event);
    return controller.removeExclusion(parseExclusionEntry(entry));
  });

  return () => {
    for (const channel of HANDLED_CHANNELS) {
      ipcMain.removeHandler(channel);
    }
  };
}
