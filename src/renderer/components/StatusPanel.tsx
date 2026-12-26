import { MessageBar, MessageBarBody, Text, makeStyles, tokens } from '@fluentui/react-components';
import { LockClosed16Regular } from '@fluentui/react-icons';
import { useEffect, useState } from 'react';
import type { AppStateSnapshot } from '../../shared/types.js';
import { simvizionPalette } from '../theme/simvizionTheme.js';
import { SectionCard } from './ui/SectionCard.js';
import { SyncStatusBadge } from './ui/StatusBadge.js';

const useStyles = makeStyles({
  grid: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  row: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
    minHeight: '24px',
  },
  label: {
    fontSize: '13px',
    color: tokens.colorNeutralForeground3,
  },
  value: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '13px',
    fontWeight: 500,
    color: tokens.colorNeutralForeground1,
    minWidth: 0,
    textAlign: 'right',
  },
  mutedValue: {
    color: tokens.colorNeutralForeground4,
    fontWeight: 400,
  },
  timer: {
    fontFamily: tokens.fontFamilyMonospace,
    fontVariantNumeric: 'tabular-nums',
    fontSize: '13px',
    fontWeight: 600,
    color: simvizionPalette.text,
  },
  timerActive: {
    color: simvizionPalette.lime,
  },
});

function formatElapsed(startTimestamp: number, now: number): string {
  const totalSeconds = Math.max(0, Math.floor((now - startTimestamp) / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (value: number): string => String(value).padStart(2, '0');
  return hours > 0
    ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(minutes)}:${pad(seconds)}`;
}

export function StatusPanel({ state }: { readonly state: AppStateSnapshot }) {
  const styles = useStyles();
  const [now, setNow] = useState(() => Date.now());
  const sessionStart = state.currentSession?.startTimestamp ?? null;

  useEffect(() => {
    if (state.syncStatus !== 'active' || sessionStart === null) {
      return;
    }
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [state.syncStatus, sessionStart]);

  return (
    <SectionCard title="Status" action={<SyncStatusBadge status={state.syncStatus} />}>
      <div className={styles.grid}>
        <div className={styles.row}>
          <Text className={styles.label}>Detected App</Text>
          {state.isScreenLocked ? (
            <span className={styles.value}>
              <LockClosed16Regular />
              <span>Screen locked</span>
            </span>
          ) : state.currentApp ? (
            <Text className={styles.value}>
              {state.currentApp.displayName}
              {state.isCurrentAppExcluded ? ' (excluded)' : ''}
            </Text>
          ) : (
            <Text className={`${styles.value} ${styles.mutedValue}`}>None</Text>
          )}
        </div>

        <div className={styles.row}>
          <Text className={styles.label}>Session Time</Text>
          <Text
            className={
              state.syncStatus === 'active' && sessionStart !== null
                ? `${styles.timer} ${styles.timerActive}`
                : styles.timer
            }
          >
            {sessionStart !== null ? formatElapsed(sessionStart, now) : '--:--'}
          </Text>
        </div>
      </div>

      {state.lastError !== null ? (
        <MessageBar intent="error">
          <MessageBarBody>{state.lastError}</MessageBarBody>
        </MessageBar>
      ) : null}
    </SectionCard>
  );
}
