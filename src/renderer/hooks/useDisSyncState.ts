import { useEffect, useState } from 'react';
import { toErrorMessage } from '../../shared/errors.js';
import type { AppStateSnapshot } from '../../shared/types.js';

export interface DisSyncStateResult {
  readonly state: AppStateSnapshot | null;
  readonly error: string | null;
}

export function useDisSyncState(): DisSyncStateResult {
  const [state, setState] = useState<AppStateSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window.dissync === 'undefined') {
      setError('DisSync IPC bridge is unavailable. Please restart the application.');
      return;
    }

    let active = true;

    window.dissync
      .getState()
      .then((initial) => {
        if (active) {
          setState(initial);
        }
      })
      .catch((reason: unknown) => {
        if (active) {
          setError(toErrorMessage(reason, 'Failed to load application state.'));
        }
      });

    const unsubscribe = window.dissync.onStateChanged((next) => {
      setState(next);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return { state, error };
}
