import { vi } from 'vitest';
import type {
  ActiveWindowSample,
  IApplicationDetector,
  IDiscordRpcClient,
  ILogger,
  ISettingsStore,
  RichPresencePayload,
} from '../../src/main/domain/ports.js';
import type { DiscordRpcTransport } from '../../src/main/infrastructure/discord/rpc-transport.js';
import type { AppSettings, ConnectionStatus } from '../../src/shared/types.js';
import { createSettingsFixture } from './fixtures.js';

export const silentLogger: ILogger = {
  info: () => {},
  warn: () => {},
  error: () => {},
};

export class InMemoryRpcTransport implements DiscordRpcTransport {
  public readonly setActivityCalls: Array<{ details: string; startTimestamp: number }> = [];
  public clearActivityCalls = 0;
  public destroyCalls = 0;
  public loginImpl: () => Promise<unknown> = async () => {
    this.emit('ready');
  };
  public setActivityImpl?: (activity: { details: string; startTimestamp: number }) => Promise<void>;
  public clearActivityImpl?: () => Promise<void>;
  public removeAllListeners = vi.fn(() => {
    this.handlers.clear();
  });

  private readonly handlers = new Map<string, Array<(...args: unknown[]) => void>>();

  public readonly user = {
    setActivity: async (activity: { details: string; startTimestamp: number }) => {
      if (this.setActivityImpl) {
        await this.setActivityImpl(activity);
        return;
      }
      this.setActivityCalls.push(activity);
    },
    clearActivity: async () => {
      if (this.clearActivityImpl) {
        await this.clearActivityImpl();
        return;
      }
      this.clearActivityCalls += 1;
    },
  };

  public async login(): Promise<unknown> {
    return this.loginImpl();
  }

  public async destroy(): Promise<void> {
    this.destroyCalls += 1;
  }

  public on(event: string, listener: (...args: unknown[]) => void): unknown {
    const existing = this.handlers.get(event) ?? [];
    existing.push(listener);
    this.handlers.set(event, existing);
    return this;
  }

  public emit(event: string, ...args: unknown[]): void {
    const list = this.handlers.get(event);
    if (!list) {
      return;
    }
    for (const listener of list) {
      listener(...args);
    }
  }
}

export function createControllerDeps(
  sampleImpl: () => Promise<ActiveWindowSample>,
  initialSettings: Partial<AppSettings> = {},
) {
  let settings: AppSettings = createSettingsFixture(initialSettings);
  let status: ConnectionStatus = 'connected';
  const statusListeners = new Set<(next: ConnectionStatus) => void>();

  const detector: IApplicationDetector = {
    sample: vi.fn(sampleImpl),
  };

  const rpcClient: IDiscordRpcClient = {
    getStatus: () => status,
    onStatusChange: (listener) => {
      statusListeners.add(listener);
      return () => statusListeners.delete(listener);
    },
    connect: vi.fn(async () => {
      status = 'connected';
      for (const listener of statusListeners) {
        listener(status);
      }
    }),
    setActivity: vi.fn(async (_payload: RichPresencePayload) => {}),
    clearActivity: vi.fn(async () => {}),
    disconnect: vi.fn(async () => {
      status = 'disconnected';
    }),
  };

  const settingsStore: ISettingsStore = {
    load: async () => settings,
    save: async (next) => {
      settings = next;
    },
  };

  return { detector, rpcClient, settingsStore };
}
