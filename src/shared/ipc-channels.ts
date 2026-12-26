export const IPC_CHANNELS = {
  GET_STATE: 'dissync:get-state',
  START_SYNC: 'dissync:start-sync',
  PAUSE_SYNC: 'dissync:pause-sync',
  STOP_SYNC: 'dissync:stop-sync',
  UPDATE_SETTINGS: 'dissync:update-settings',
  ADD_EXCLUSION: 'dissync:add-exclusion',
  REMOVE_EXCLUSION: 'dissync:remove-exclusion',
  STATE_CHANGED: 'dissync:state-changed',
} as const;
