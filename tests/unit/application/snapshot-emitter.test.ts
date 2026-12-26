import { describe, expect, it, vi } from 'vitest';
import { SnapshotEmitter } from '../../../src/main/application/snapshot-emitter.js';
import { createSnapshotFixture } from '../../support/fixtures.js';

describe('SnapshotEmitter', () => {
  it('deduplicates identical snapshots and emits on change or force', () => {
    const emitter = new SnapshotEmitter();
    const listener = vi.fn();
    const unsubscribe = emitter.subscribe(listener);

    const base = createSnapshotFixture();
    emitter.emit(base);
    emitter.emit(createSnapshotFixture());
    expect(listener).toHaveBeenCalledTimes(1);

    emitter.emit(base, true);
    expect(listener).toHaveBeenCalledTimes(2);

    emitter.emit(createSnapshotFixture({ syncStatus: 'active' }));
    expect(listener).toHaveBeenCalledTimes(3);

    unsubscribe();
    emitter.emit(createSnapshotFixture({ syncStatus: 'paused' }));
    expect(listener).toHaveBeenCalledTimes(3);
  });

  it('clears listeners and signature on clear()', () => {
    const emitter = new SnapshotEmitter();
    const listener = vi.fn();
    emitter.subscribe(listener);
    emitter.emit(createSnapshotFixture());
    emitter.clear();
    emitter.emit(createSnapshotFixture());
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
