import { DEFAULT_POLL_INTERVAL_MS } from '../../shared/constants.js';
import type { AppSettings } from '../../shared/types.js';

export {
  DEFAULT_POLL_INTERVAL_MS,
  MAX_POLL_INTERVAL_MS,
  MIN_POLL_INTERVAL_MS,
  clampPollInterval,
} from '../../shared/constants.js';

export const MIN_RPC_UPDATE_INTERVAL_MS = 1000;
export const RECONNECT_BASE_DELAY_MS = 2000;
export const RECONNECT_MAX_DELAY_MS = 30000;
export const MAX_CLIENT_ID_LENGTH = 64;
export const MAX_EXCLUSION_LENGTH = 128;
export const MAX_EXCLUSIONS_COUNT = 200;

export const DEFAULT_SETTINGS: AppSettings = {
  discordClientId: '',
  exclusions: [],
  pollIntervalMs: DEFAULT_POLL_INTERVAL_MS,
  autoReconnect: true,
};
