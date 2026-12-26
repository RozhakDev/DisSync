export const APP_ID = 'com.dissync.desktop';
export const APP_NAME = 'DisSync';
export const APP_ICON_FILENAME = 'icons8-discord-64.png';
export const ENV_DISCORD_CLIENT_ID_KEY = 'DISSYNC_DISCORD_CLIENT_ID';

export const DEFAULT_POLL_INTERVAL_MS = 1000;
export const MIN_POLL_INTERVAL_MS = 500;
export const MAX_POLL_INTERVAL_MS = 5000;
export const POLL_INTERVAL_STEP_MS = 100;

export function clampPollInterval(value: number): number {
  return Math.min(MAX_POLL_INTERVAL_MS, Math.max(MIN_POLL_INTERVAL_MS, Math.round(value)));
}
