import type { AppIdentity } from '../../../shared/types.js';
import type { ActiveWindowSample, IApplicationDetector, ILogger } from '../../domain/ports.js';
import { extractFileName, sanitizeAppName } from '../../domain/privacy.js';
import { ProcessIdentityCache } from './process-cache.js';
import {
  DESKTOP_SWITCHDESKTOP,
  MAX_PATH_CHARS,
  PROCESS_QUERY_LIMITED_INFORMATION,
  loadWin32Bindings,
  type Win32Bindings,
} from './win32-bindings.js';

export class Win32ApplicationDetector implements IApplicationDetector {
  private readonly logger: ILogger;
  private readonly pathBuffer = Buffer.alloc(MAX_PATH_CHARS * 2);
  private readonly pidOut: [number] = [0];
  private readonly sizeOut: [number] = [MAX_PATH_CHARS];
  private readonly cache = new ProcessIdentityCache();
  private bindings: Win32Bindings | null = null;
  private initialized = false;
  private screenLockedOverride: boolean | null = null;

  constructor(logger: ILogger) {
    this.logger = logger;
  }

  public setScreenLocked(locked: boolean | null): void {
    this.screenLockedOverride = locked;
    if (locked === true) {
      this.cache.clear();
    }
  }

  public clearCache(): void {
    this.cache.clear();
  }

  public async sample(): Promise<ActiveWindowSample> {
    if (process.platform !== 'win32') {
      return { app: null, isScreenLocked: false };
    }
    if (this.screenLockedOverride === true) {
      return { app: null, isScreenLocked: true };
    }

    const api = this.ensureBindings();
    if (api === null) {
      return { app: null, isScreenLocked: false };
    }
    if (this.screenLockedOverride === null && this.isWorkstationLocked(api)) {
      this.cache.clear();
      return { app: null, isScreenLocked: true };
    }

    const hwnd = api.getForegroundWindow();
    if (!hwnd) {
      this.cache.clear();
      return { app: null, isScreenLocked: false };
    }

    this.pidOut[0] = 0;
    api.getWindowThreadProcessId(hwnd, this.pidOut);
    const pid = this.pidOut[0];
    if (pid === 0) {
      this.cache.clear();
      return { app: null, isScreenLocked: false };
    }

    const cached = this.cache.get(pid);
    if (cached !== null) {
      return { app: cached, isScreenLocked: false };
    }

    const app = this.readProcessIdentity(api, pid);
    this.cache.set(pid, app);
    return { app, isScreenLocked: false };
  }

  private ensureBindings(): Win32Bindings | null {
    if (!this.initialized) {
      this.initialized = true;
      this.bindings = loadWin32Bindings(this.logger);
    }
    return this.bindings;
  }

  private isWorkstationLocked(api: Win32Bindings): boolean {
    try {
      const desktop = api.openInputDesktop(0, false, DESKTOP_SWITCHDESKTOP);
      if (!desktop) {
        return true;
      }
      api.closeDesktop(desktop);
      return false;
    } catch {
      return false;
    }
  }

  private readProcessIdentity(api: Win32Bindings, pid: number): AppIdentity | null {
    let handle: unknown = null;
    try {
      handle = api.openProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, pid);
      if (!handle) {
        return null;
      }

      this.sizeOut[0] = MAX_PATH_CHARS;
      if (!api.queryFullProcessImageNameW(handle, 0, this.pathBuffer, this.sizeOut)) {
        return null;
      }

      const fullPath = this.pathBuffer.toString('utf16le', 0, this.sizeOut[0] * 2);
      const executableName = extractFileName(fullPath);
      if (executableName.trim().length === 0) {
        return null;
      }

      return {
        id: executableName.toLowerCase(),
        executableName,
        displayName: sanitizeAppName(executableName, executableName),
      };
    } catch {
      return null;
    } finally {
      if (handle) {
        try {
          api.closeHandle(handle);
        } catch {
          void 0;
        }
      }
    }
  }
}
