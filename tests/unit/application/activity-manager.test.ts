import { describe, expect, it } from 'vitest';
import { ActivityManager } from '../../../src/main/application/activity-manager.js';
import { APP_FIXTURES } from '../../support/fixtures.js';

describe('ActivityManager', () => {
  it('publishes on first active app and preserves startTimestamp on repeated samples', () => {
    const manager = new ActivityManager();

    const first = manager.evaluate({ app: APP_FIXTURES.vscode, isScreenLocked: false }, 'active', [], 1000);
    expect(first).toEqual({
      type: 'publish',
      payload: { details: 'Code', startTimestamp: 1000 },
    });

    const second = manager.evaluate({ app: APP_FIXTURES.vscode, isScreenLocked: false }, 'active', [], 5000);
    expect(second).toEqual({ type: 'noop' });
    expect(manager.getState().currentSession?.startTimestamp).toBe(1000);
  });

  it('resets startTimestamp when switching to a different app', () => {
    const manager = new ActivityManager();
    manager.evaluate({ app: APP_FIXTURES.vscode, isScreenLocked: false }, 'active', [], 1000);

    const switched = manager.evaluate({ app: APP_FIXTURES.notepad, isScreenLocked: false }, 'active', [], 5000);
    expect(switched).toEqual({
      type: 'publish',
      payload: { details: 'notepad', startTimestamp: 5000 },
    });
  });

  it('throttles rapid app switches inside minimum RPC update window', () => {
    const manager = new ActivityManager();
    manager.evaluate({ app: APP_FIXTURES.vscode, isScreenLocked: false }, 'active', [], 1000);

    const tooSoon = manager.evaluate({ app: APP_FIXTURES.notepad, isScreenLocked: false }, 'active', [], 1500);
    expect(tooSoon).toEqual({ type: 'noop' });
  });

  it('clears activity when paused, excluded, or screen locked', () => {
    const manager = new ActivityManager();
    manager.evaluate({ app: APP_FIXTURES.vscode, isScreenLocked: false }, 'active', [], 1000);

    expect(manager.evaluate({ app: APP_FIXTURES.vscode, isScreenLocked: false }, 'paused', [], 2000)).toEqual({
      type: 'clear',
    });

    manager.evaluate({ app: APP_FIXTURES.vscode, isScreenLocked: false }, 'active', [], 4000);
    expect(manager.evaluate({ app: APP_FIXTURES.vscode, isScreenLocked: false }, 'active', ['code'], 6000)).toEqual({
      type: 'clear',
    });

    manager.evaluate({ app: APP_FIXTURES.notepad, isScreenLocked: false }, 'active', ['code'], 8000);
    expect(manager.evaluate({ app: APP_FIXTURES.notepad, isScreenLocked: true }, 'active', ['code'], 9000)).toEqual({
      type: 'clear',
    });
  });
});
