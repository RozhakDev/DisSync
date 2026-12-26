import type { DisSyncApi } from '../shared/types.js';

declare global {
  interface Window {
    readonly dissync: DisSyncApi;
  }
}

export {};
