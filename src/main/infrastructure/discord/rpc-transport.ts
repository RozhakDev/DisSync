import { Client } from '@xhayper/discord-rpc';

export interface DiscordRpcTransport {
  login(): Promise<unknown>;
  destroy(): Promise<void>;
  user?: {
    setActivity(activity: { details: string; startTimestamp: number }): Promise<unknown>;
    clearActivity(): Promise<unknown>;
  };
  on(event: string, listener: (...args: unknown[]) => void): unknown;
  removeAllListeners?(): unknown;
}

export interface DiscordRpcClientFactory {
  create(clientId: string): DiscordRpcTransport;
}

export const defaultTransportFactory: DiscordRpcClientFactory = {
  create(clientId: string): DiscordRpcTransport {
    return new Client({ clientId }) as unknown as DiscordRpcTransport;
  },
};
