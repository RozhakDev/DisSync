import { Badge, makeStyles, tokens } from '@fluentui/react-components';
import {
  ArrowSync16Regular,
  CheckmarkCircle16Regular,
  PauseCircle16Regular,
  PlugConnected16Regular,
  PlugDisconnected16Regular,
  RecordStop16Regular,
} from '@fluentui/react-icons';
import type { ConnectionStatus, SyncStatus } from '../../../shared/types.js';
import { simvizionPalette } from '../../theme/simvizionTheme.js';

const useStyles = makeStyles({
  badge: {
    display: 'inline-flex',
    alignItems: 'center',
    flexWrap: 'nowrap',
    whiteSpace: 'nowrap',
    flexShrink: 0,
    width: 'fit-content',
    minHeight: '26px',
    paddingTop: '2px',
    paddingBottom: '2px',
    paddingLeft: '8px',
    paddingRight: '8px',
    columnGap: '6px',
    fontSize: '12px',
    fontWeight: 500,
    lineHeight: '1',
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground4,
    border: `1px solid ${tokens.colorNeutralStroke1}`,
    color: tokens.colorNeutralForeground2,
  },
  label: {
    whiteSpace: 'nowrap',
  },
  successIcon: {
    color: simvizionPalette.success,
    flexShrink: 0,
  },
  warningIcon: {
    color: simvizionPalette.warning,
    flexShrink: 0,
  },
  mutedIcon: {
    color: simvizionPalette.textMuted,
    flexShrink: 0,
  },
  neutralText: {
    color: tokens.colorNeutralForeground1,
  },
});

export function ConnectionStatusBadge({ status }: { readonly status: ConnectionStatus }) {
  const styles = useStyles();

  const config =
    status === 'connected'
      ? {
          label: 'Discord Connected',
          icon: <PlugConnected16Regular className={styles.successIcon} />,
        }
      : status === 'connecting'
        ? {
            label: 'Connecting…',
            icon: <ArrowSync16Regular className={styles.warningIcon} />,
          }
        : {
            label: 'Discord Disconnected',
            icon: <PlugDisconnected16Regular className={styles.mutedIcon} />,
          };

  return (
    <Badge appearance="outline" className={styles.badge}>
      {config.icon}
      <span
        className={
          status === 'connected' ? `${styles.label} ${styles.neutralText}` : styles.label
        }
      >
        {config.label}
      </span>
    </Badge>
  );
}

export function SyncStatusBadge({ status }: { readonly status: SyncStatus }) {
  const styles = useStyles();

  const config =
    status === 'active'
      ? {
          label: 'Active',
          icon: <CheckmarkCircle16Regular className={styles.successIcon} />,
        }
      : status === 'paused'
        ? {
            label: 'Paused',
            icon: <PauseCircle16Regular className={styles.warningIcon} />,
          }
        : {
            label: 'Stopped',
            icon: <RecordStop16Regular className={styles.mutedIcon} />,
          };

  return (
    <Badge appearance="outline" className={styles.badge}>
      {config.icon}
      <span
        className={status === 'active' ? `${styles.label} ${styles.neutralText}` : styles.label}
      >
        {config.label}
      </span>
    </Badge>
  );
}
