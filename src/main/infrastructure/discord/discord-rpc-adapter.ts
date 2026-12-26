import { toErrorMessage } from '../../../shared/errors.js';
import type { ConnectionStatus } from '../../../shared/types.js';
import type { IDiscordRpcClient, ILogger, RichPresencePayload } from '../../domain/ports.js';
import { ReconnectScheduler } from './reconnect-policy.js';
import {
  defaultTransportFactory,
  type DiscordRpcClientFactory,
  type DiscordRpcTransport,
} from './rpc-transport.js';

export class DiscordRpcAdapter implements IDiscordRpcClient {
  private readonly logger: ILogger;
  private readonly factory: DiscordRpcClientFactory;
  private readonly reconnect: ReconnectScheduler;
  private readonly statusListeners = new Set<(status: ConnectionStatus) => void>();

  private transport: DiscordRpcTransport | null = null;
  private status: ConnectionStatus = 'disconnected';
  private activeClientId = '';
  private autoReconnect = true;
  private manualDisconnect = false;

  constructor(logger: ILogger, factory: DiscordRpcClientFactory = defaultTransportFactory) {
    this.logger = logger;
    this.factory = factory;
    this.reconnect = new ReconnectScheduler(logger);
  }

  public getStatus(): ConnectionStatus {
    return this.status;
  }

  public onStatusChange(listener: (status: ConnectionStatus) => void): () => void {
    this.statusListeners.add(listener);
    return () => {
      this.statusListeners.delete(listener);
    };
  }

  public async connect(clientId: string, autoReconnect: boolean): Promise<void> {
    this.activeClientId = clientId.trim();
    this.autoReconnect = autoReconnect;
    this.manualDisconnect = false;
    this.reconnect.cancel();

    if (this.activeClientId.length === 0) {
      this.setStatus('disconnected');
      throw new Error('Discord Application ID is empty.');
    }

    if (this.transport !== null && this.status === 'connected') {
      return;
    }

    await this.disposeTransport();
    this.setStatus('connecting');

    const transport = this.factory.create(this.activeClientId);
    this.transport = transport;
    this.bindTransportEvents(transport);

    try {
      await transport.login();
      if (this.transport !== transport || this.manualDisconnect) {
        return;
      }
      if (this.status !== 'connected') {
        this.reconnect.reset();
        this.setStatus('connected');
      }
    } catch (error) {
      if (this.transport !== transport || this.manualDisconnect) {
        return;
      }
      this.setStatus('disconnected');
      this.scheduleReconnectIfEnabled();
      throw error;
    }
  }

  public async setActivity(payload: RichPresencePayload): Promise<void> {
    if (this.status !== 'connected' || this.transport?.user === undefined) {
      return;
    }
    try {
      await this.transport.user.setActivity({
        details: payload.details,
        startTimestamp: payload.startTimestamp,
      });
    } catch (error) {
      this.logger.warn('Failed to set Discord Rich Presence', { error: toErrorMessage(error) });
      this.handleDisconnect();
    }
  }

  public async clearActivity(): Promise<void> {
    if (this.status !== 'connected' || this.transport?.user === undefined) {
      return;
    }
    try {
      await this.transport.user.clearActivity();
    } catch (error) {
      this.logger.warn('Failed to clear Discord Rich Presence', { error: toErrorMessage(error) });
    }
  }

  public async disconnect(): Promise<void> {
    this.manualDisconnect = true;
    this.reconnect.cancel();
    await this.disposeTransport();
    this.setStatus('disconnected');
  }

  private bindTransportEvents(transport: DiscordRpcTransport): void {
    transport.on('ready', () => {
      if (this.transport !== transport || this.manualDisconnect) {
        return;
      }
      this.reconnect.reset();
      this.setStatus('connected');
      this.logger.info('Connected to Discord Desktop RPC.');
    });

    const onLost = (): void => {
      if (this.transport === transport) {
        this.handleDisconnect();
      }
    };

    transport.on('disconnected', onLost);
    transport.on('close', onLost);
  }

  private handleDisconnect(): void {
    if (this.status === 'disconnected' && this.reconnect.isScheduled()) {
      return;
    }
    this.setStatus('disconnected');
    if (!this.manualDisconnect) {
      this.scheduleReconnectIfEnabled();
    }
  }

  private scheduleReconnectIfEnabled(): void {
    if (!this.autoReconnect || this.manualDisconnect || this.activeClientId.length === 0) {
      return;
    }
    this.reconnect.schedule(() => this.connect(this.activeClientId, this.autoReconnect));
  }

  private async disposeTransport(): Promise<void> {
    const current = this.transport;
    this.transport = null;
    if (current === null) {
      return;
    }
    try {
      current.removeAllListeners?.();
    } catch {
      void 0;
    }
    try {
      await current.destroy();
    } catch {
      void 0;
    }
  }

  private setStatus(next: ConnectionStatus): void {
    if (this.status === next) {
      return;
    }
    this.status = next;
    for (const listener of this.statusListeners) {
      listener(next);
    }
  }
}
