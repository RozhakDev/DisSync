import { BrowserWindow } from 'electron';
import { join } from 'node:path';
import { APP_NAME } from '../../shared/constants.js';
import { IPC_CHANNELS } from '../../shared/ipc-channels.js';
import type { AppStateSnapshot } from '../../shared/types.js';

export interface MainWindowOptions {
  readonly iconPath: string;
  readonly isQuitting: () => boolean;
  readonly onShow?: () => void;
}

export class MainWindowManager {
  private window: BrowserWindow | null = null;
  private latestState: AppStateSnapshot | null = null;
  private hasPendingState = false;
  private readonly iconPath: string;
  private readonly isQuitting: () => boolean;
  private readonly onShow: (() => void) | undefined;

  constructor(options: MainWindowOptions) {
    this.iconPath = options.iconPath;
    this.isQuitting = options.isQuitting;
    this.onShow = options.onShow;
  }

  public create(): BrowserWindow {
    if (this.window !== null && !this.window.isDestroyed()) {
      this.show();
      return this.window;
    }

    const win = new BrowserWindow({
      width: 460,
      height: 720,
      useContentSize: true,
      resizable: false,
      maximizable: false,
      fullscreenable: false,
      title: APP_NAME,
      icon: this.iconPath,
      autoHideMenuBar: true,
      backgroundColor: '#050C0E',
      webPreferences: {
        preload: join(__dirname, '../preload/index.cjs'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
    });

    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

    const devUrl = process.env['ELECTRON_RENDERER_URL'];
    win.webContents.on('will-navigate', (event, url) => {
      if (devUrl && url.startsWith(devUrl)) {
        return;
      }
      if (!url.startsWith('file://')) {
        event.preventDefault();
      }
    });

    win.on('show', () => {
      this.flushPendingState();
      this.onShow?.();
    });

    win.on('close', (event) => {
      if (!this.isQuitting()) {
        event.preventDefault();
        win.hide();
      }
    });

    win.on('closed', () => {
      this.window = null;
    });

    if (devUrl) {
      void win.loadURL(devUrl);
    } else {
      void win.loadFile(join(__dirname, '../renderer/index.html'));
    }

    this.window = win;
    return win;
  }

  public show(): void {
    if (this.window === null || this.window.isDestroyed()) {
      this.create();
      return;
    }
    if (this.window.isMinimized()) {
      this.window.restore();
    }
    this.window.show();
    this.window.focus();
  }

  public sendState(state: AppStateSnapshot): void {
    this.latestState = state;
    if (this.window === null || this.window.isDestroyed() || !this.window.isVisible()) {
      this.hasPendingState = true;
      return;
    }
    this.hasPendingState = false;
    this.window.webContents.send(IPC_CHANNELS.STATE_CHANGED, state);
  }

  public isTrustedSender(senderId: number, isMainFrame: boolean): boolean {
    return (
      isMainFrame &&
      this.window !== null &&
      !this.window.isDestroyed() &&
      this.window.webContents.id === senderId
    );
  }

  private flushPendingState(): void {
    if (
      !this.hasPendingState ||
      this.latestState === null ||
      this.window === null ||
      this.window.isDestroyed()
    ) {
      return;
    }
    this.hasPendingState = false;
    this.window.webContents.send(IPC_CHANNELS.STATE_CHANGED, this.latestState);
  }
}
