import { describe, expect, it } from 'vitest';
import { DiscordRpcAdapter } from '../../../src/main/infrastructure/discord/discord-rpc-adapter.js';
import { InMemoryRpcTransport, silentLogger } from '../../support/fakes.js';

describe('DiscordRpcAdapter error handling', () => {
  it('rejects empty clientId and remains disconnected', async () => {
    const adapter = new DiscordRpcAdapter(silentLogger, {
      create: () => new InMemoryRpcTransport(),
    });

    await expect(adapter.connect('   ', true)).rejects.toThrow();
    expect(adapter.getStatus()).toBe('disconnected');
  });

  it('transitions to disconnected if setActivity throws', async () => {
    const transport = new InMemoryRpcTransport();
    transport.setActivityImpl = async () => {
      throw new Error('IPC pipe broken');
    };

    const adapter = new DiscordRpcAdapter(silentLogger, {
      create: () => transport,
    });

    await adapter.connect('111', false);
    expect(adapter.getStatus()).toBe('connected');

    await adapter.setActivity({ details: 'Code', startTimestamp: 1000 });
    expect(adapter.getStatus()).toBe('disconnected');
  });
});
