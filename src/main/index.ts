import { app } from 'electron';
import { join } from 'node:path';
import { APP_ID } from '../shared/constants.js';
import { toErrorMessage } from '../shared/errors.js';
import { SyncController } from './application/sync-controller.js';
import { loadEnvClientId, resolveIconPath } from './host/env-config.js';
import { registerIpcHandlers } from './host/ipc-handlers.js';
import { MainWindowManager } from './host/main-window.js';
import { bindPowerMonitor } from './host/power-monitor.js';
import { SystemTrayManager } from './host/tray-manager.js';
import { ConsoleLogger } from './infrastructure/console-logger.js';
import { DiscordRpcAdapter } from './infrastructure/discord/discord-rpc-adapter.js';
import { JsonSettingsStore } from './infrastructure/json-settings-store.js';
import { Win32ApplicationDetector } from './infrastructure/win32/win32-detector.js';

const logger = new ConsoleLogger();

let isQuitting = false;
let isShuttingDown = false;
let controller: SyncController | null = null;
let windowManager: MainWindowManager | null = null;
let trayManager: SystemTrayManager | null = null;
let unbindPowerMonitor: (() => void) | null = null;
let unregisterIpcHandlers: (() => void) | null = null;

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled promise rejection', { error: toErrorMessage(reason) });
});

process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception', { error: error.message });
});

async function bootstrap(): Promise<void> {
  if (process.platform === 'win32') {
    app.setAppUserModelId(APP_ID);
  }

  const iconPath = resolveIconPath();
  const settingsPath = join(app.getPath('userData'), 'settings.json');
  const detector = new Win32ApplicationDetector(logger);

  const syncController = new SyncController({
    detector,
    rpcClient: new DiscordRpcAdapter(logger),
    settingsStore: new JsonSettingsStore(settingsPath, logger),
    logger,
    envClientId: loadEnvClientId(),
    onSystemLockChange: (locked) => detector.setScreenLocked(locked),
  });
  controller = syncController;

  const mainWindow = new MainWindowManager({
    iconPath,
    isQuitting: () => isQuitting,
    onShow: () => {
      if (syncController.getSnapshot().syncStatus === 'paused') {
        void syncController.refreshSample();
      }
    },
  });
  windowManager = mainWindow;

  trayManager = new SystemTrayManager({
    iconPath,
    controller: syncController,
    onOpenWindow: () => mainWindow.show(),
    onQuit: () => {
      isQuitting = true;
      app.quit();
    },
  });

  unregisterIpcHandlers = registerIpcHandlers(syncController, (senderId, isMainFrame) =>
    mainWindow.isTrustedSender(senderId, isMainFrame),
  );
  syncController.onStateChanged((state) => {
    mainWindow.sendState(state);
    trayManager?.update(state);
  });

  unbindPowerMonitor = bindPowerMonitor(syncController);

  await syncController.initialize();
  mainWindow.create();
  trayManager.create();
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    windowManager?.show();
  });

  app.whenReady().then(() => {
    void bootstrap();
  });

  app.on('window-all-closed', () => undefined);

  app.on('before-quit', (event) => {
    if (isShuttingDown) {
      return;
    }

    isQuitting = true;
    unbindPowerMonitor?.();
    unbindPowerMonitor = null;
    unregisterIpcHandlers?.();
    unregisterIpcHandlers = null;

    const activeController = controller;
    if (activeController === null) {
      trayManager?.destroy();
      trayManager = null;
      return;
    }

    event.preventDefault();
    isShuttingDown = true;
    controller = null;
    trayManager?.destroy();
    trayManager = null;

    void activeController.shutdown().finally(() => {
      app.quit();
    });
  });
}
