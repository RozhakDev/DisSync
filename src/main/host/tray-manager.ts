import { Menu, Tray, nativeImage } from 'electron';
import { APP_NAME } from '../../shared/constants.js';
import type { AppStateSnapshot } from '../../shared/types.js';
import type { SyncController } from '../application/sync-controller.js';

export interface SystemTrayOptions {
  readonly iconPath: string;
  readonly controller: SyncController;
  readonly onOpenWindow: () => void;
  readonly onQuit: () => void;
}

export class SystemTrayManager {
  private tray: Tray | null = null;
  private lastSignature: string | null = null;
  private readonly options: SystemTrayOptions;

  constructor(options: SystemTrayOptions) {
    this.options = options;
  }

  public create(): void {
    if (this.tray !== null) {
      return;
    }

    const icon = nativeImage.createFromPath(this.options.iconPath);
    const tray = new Tray(icon.isEmpty() ? nativeImage.createEmpty() : icon.resize({ width: 16, height: 16 }));
    tray.setToolTip(APP_NAME);
    tray.on('double-click', () => {
      this.options.onOpenWindow();
    });

    this.tray = tray;
    this.update(this.options.controller.getSnapshot());
  }

  public update(state: AppStateSnapshot): void {
    if (this.tray === null) {
      return;
    }

    const signature = `${state.syncStatus}|${state.connectionStatus}`;
    if (signature === this.lastSignature) {
      return;
    }
    this.lastSignature = signature;

    const statusLabel =
      state.syncStatus === 'active'
        ? 'Syncing'
        : state.syncStatus === 'paused'
          ? 'Paused'
          : 'Stopped';
    const discordLabel = state.connectionStatus === 'connected' ? 'Discord Connected' : 'Discord Disconnected';
    this.tray.setToolTip(`${APP_NAME} — ${statusLabel} (${discordLabel})`);

    const menu = Menu.buildFromTemplate([
      { label: `Status: ${statusLabel}`, enabled: false },
      { label: discordLabel, enabled: false },
      { type: 'separator' },
      { label: `Open ${APP_NAME}`, click: () => this.options.onOpenWindow() },
      { type: 'separator' },
      {
        label: 'Start Sync',
        enabled: state.syncStatus !== 'active',
        click: () => {
          void this.options.controller.start();
        },
      },
      {
        label: 'Pause Sync',
        enabled: state.syncStatus === 'active',
        click: () => {
          void this.options.controller.pause();
        },
      },
      {
        label: 'Stop Sync',
        enabled: state.syncStatus !== 'stopped',
        click: () => {
          void this.options.controller.stop();
        },
      },
      { type: 'separator' },
      { label: 'Quit', click: () => this.options.onQuit() },
    ]);

    this.tray.setContextMenu(menu);
  }

  public destroy(): void {
    if (this.tray !== null) {
      this.tray.destroy();
      this.tray = null;
    }
    this.lastSignature = null;
  }
}
