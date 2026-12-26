import { contextBridge, ipcRenderer } from 'electron';
import { IPC_CHANNELS } from '../shared/ipc-channels.js';
import type { AppStateSnapshot, DisSyncApi, UpdateSettingsInput } from '../shared/types.js';

const api: DisSyncApi = {
  getState: () => ipcRenderer.invoke(IPC_CHANNELS.GET_STATE) as Promise<AppStateSnapshot>,
  startSync: () => ipcRenderer.invoke(IPC_CHANNELS.START_SYNC) as Promise<AppStateSnapshot>,
  pauseSync: () => ipcRenderer.invoke(IPC_CHANNELS.PAUSE_SYNC) as Promise<AppStateSnapshot>,
  stopSync: () => ipcRenderer.invoke(IPC_CHANNELS.STOP_SYNC) as Promise<AppStateSnapshot>,
  updateSettings: (input: UpdateSettingsInput) =>
    ipcRenderer.invoke(IPC_CHANNELS.UPDATE_SETTINGS, input) as Promise<AppStateSnapshot>,
  addExclusion: (entry: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.ADD_EXCLUSION, entry) as Promise<AppStateSnapshot>,
  removeExclusion: (entry: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.REMOVE_EXCLUSION, entry) as Promise<AppStateSnapshot>,
  onStateChanged: (listener: (state: AppStateSnapshot) => void) => {
    const wrapped = (_event: Electron.IpcRendererEvent, state: AppStateSnapshot): void => {
      listener(state);
    };
    ipcRenderer.on(IPC_CHANNELS.STATE_CHANGED, wrapped);
    return () => {
      ipcRenderer.removeListener(IPC_CHANNELS.STATE_CHANGED, wrapped);
    };
  },
};

contextBridge.exposeInMainWorld('dissync', api);
