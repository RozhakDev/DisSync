import { describe, expect, it } from 'vitest';
import { DiscordRpcAdapter } from '../../src/main/infrastructure/discord/discord-rpc-adapter.js';
import { InMemoryRpcTransport, silentLogger } from '../support/fakes.js';

describe('regression: Discord RPC race conditions', () => {
  it('ignores events from a replaced transport', async () => {
    const transports: InMemoryRpcTransport[] = [];
    const adapter = new DiscordRpcAdapter(silentLogger, {
      create: () => {
        const transport = new InMemoryRpcTransport();
        transports.push(transport);
        return transport;
      },
    });

    const statuses: string[] = [];
    adapter.onStatusChange((status) => statuses.push(status));

    await adapter.connect('111', true);
    const first = transports[0]!;
    await adapter.disconnect();

    await adapter.connect('222', true);
    first.emit('disconnected');
    first.emit('close');

    expect(adapter.getStatus()).toBe('connected');
    expect(first.removeAllListeners).toHaveBeenCalledTimes(1);
    expect(statuses).toEqual(['connecting', 'connected', 'disconnected', 'connecting', 'connected']);
  });

  it('does not transition to connected if disconnect() ran while login() was pending', async () => {
    const deferred: { resolve?: () => void } = {};
    const transport = new InMemoryRpcTransport();
    transport.loginImpl = () =>
      new Promise<void>((resolve) => {
        deferred.resolve = resolve;
      });

    const adapter = new DiscordRpcAdapter(silentLogger, {
      create: () => transport,
    });

    const connectPromise = adapter.connect('111', true);
    await adapter.disconnect();
    deferred.resolve?.();
    await connectPromise;

    expect(adapter.getStatus()).toBe('disconnected');
  });
});
