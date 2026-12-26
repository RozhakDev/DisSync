import {
  MessageBar,
  MessageBarBody,
  Spinner,
  Text,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import { ArrowSync16Regular } from '@fluentui/react-icons';
import { useCallback, useState } from 'react';
import { APP_NAME } from '../shared/constants.js';
import { toErrorMessage } from '../shared/errors.js';
import { ControlsBar } from './components/ControlsBar.js';
import { ExclusionsPanel } from './components/ExclusionsPanel.js';
import { SettingsPanel } from './components/SettingsPanel.js';
import { StatusPanel } from './components/StatusPanel.js';
import { ConnectionStatusBadge } from './components/ui/StatusBadge.js';
import { useDisSyncState } from './hooks/useDisSyncState.js';
import { useGlobalStyles } from './theme/globalStyles.js';
import { simvizionPalette } from './theme/simvizionTheme.js';

const useStyles = makeStyles({
  shell: {
    minHeight: '100vh',
    backgroundColor: simvizionPalette.window,
    color: tokens.colorNeutralForeground1,
    padding: '10px',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    boxSizing: 'border-box',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '10px',
    padding: '10px 12px',
    borderRadius: tokens.borderRadiusLarge,
    border: `1px solid ${tokens.colorNeutralStroke1}`,
    backgroundImage: `linear-gradient(135deg, ${simvizionPalette.elevated} 0%, ${simvizionPalette.panel} 65%)`,
  },
  brand: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    flex: 1,
    minWidth: 0,
  },
  emblem: {
    width: '30px',
    height: '30px',
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: simvizionPalette.selectedBg,
    border: `1px solid ${simvizionPalette.selectedBorder}`,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: simvizionPalette.teal,
    flexShrink: 0,
  },
  titleGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    minWidth: 0,
  },
  title: {
    fontSize: '18px',
    fontWeight: 600,
    lineHeight: '1.2',
    color: tokens.colorNeutralForeground1,
  },
  subtitle: {
    fontSize: '12px',
    color: tokens.colorNeutralForeground3,
    lineHeight: '1.2',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  centerState: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '24px',
  },
});

export function App() {
  useGlobalStyles();
  const styles = useStyles();
  const { state, error } = useDisSyncState();
  const [actionError, setActionError] = useState<string | null>(null);

  const runAction = useCallback((task: () => Promise<unknown>) => {
    setActionError(null);
    void task().catch((reason: unknown) => {
      setActionError(toErrorMessage(reason, 'Action failed.'));
    });
  }, []);

  if (error !== null) {
    return (
      <main className={styles.shell}>
        <MessageBar intent="error">
          <MessageBarBody>{error}</MessageBarBody>
        </MessageBar>
      </main>
    );
  }

  if (state === null) {
    return (
      <main className={styles.shell}>
        <div className={styles.centerState}>
          <Spinner size="small" label={`Loading ${APP_NAME}…`} />
        </div>
      </main>
    );
  }

  return (
    <main className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.brand}>
          <span className={styles.emblem} aria-hidden="true">
            <ArrowSync16Regular />
          </span>
          <div className={styles.titleGroup}>
            <Text as="h1" className={styles.title}>
              {APP_NAME}
            </Text>
            <Text className={styles.subtitle}>Discord Rich Presence sync</Text>
          </div>
        </div>
        <ConnectionStatusBadge status={state.connectionStatus} />
      </header>

      <StatusPanel state={state} />

      {actionError !== null ? (
        <MessageBar intent="error">
          <MessageBarBody>{actionError}</MessageBarBody>
        </MessageBar>
      ) : null}

      <ControlsBar
        syncStatus={state.syncStatus}
        onStart={() => runAction(() => window.dissync.startSync())}
        onPause={() => runAction(() => window.dissync.pauseSync())}
        onStop={() => runAction(() => window.dissync.stopSync())}
      />

      <ExclusionsPanel
        exclusions={state.settings.exclusions}
        currentApp={state.currentApp}
        onAdd={(entry) => runAction(() => window.dissync.addExclusion(entry))}
        onRemove={(entry) => runAction(() => window.dissync.removeExclusion(entry))}
      />

      <SettingsPanel
        settings={state.settings}
        onSave={(input) => runAction(() => window.dissync.updateSettings(input))}
      />
    </main>
  );
}
