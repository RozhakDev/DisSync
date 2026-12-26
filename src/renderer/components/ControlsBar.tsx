import { Button, makeStyles, tokens } from '@fluentui/react-components';
import { Pause16Regular, Play16Regular, Stop16Regular } from '@fluentui/react-icons';
import type { SyncStatus } from '../../shared/types.js';
import { simvizionPalette } from '../theme/simvizionTheme.js';

const useStyles = makeStyles({
  bar: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
    gap: '6px',
  },
  btn: {
    height: '32px',
    minWidth: 0,
    borderRadius: tokens.borderRadiusMedium,
    fontSize: '13px',
    fontWeight: 500,
  },
  primary: {
    backgroundColor: simvizionPalette.lime,
    border: `1px solid ${simvizionPalette.lime}`,
    color: simvizionPalette.window,
    ':hover': {
      backgroundColor: simvizionPalette.limeHover,
      border: `1px solid ${simvizionPalette.limeHover}`,
      color: simvizionPalette.window,
    },
    ':active': {
      backgroundColor: simvizionPalette.limePressed,
      border: `1px solid ${simvizionPalette.limePressed}`,
      color: simvizionPalette.window,
    },
    ':focus-visible': {
      outline: `2px solid ${simvizionPalette.window}`,
      outlineOffset: '-3px',
    },
    ':disabled': {
      backgroundColor: simvizionPalette.disabledBg,
      border: `1px solid ${simvizionPalette.disabledBorder}`,
      color: simvizionPalette.disabledText,
    },
  },
  secondary: {
    backgroundColor: simvizionPalette.recessed,
    border: `1px solid ${simvizionPalette.border}`,
    color: simvizionPalette.text,
    ':hover': {
      backgroundColor: simvizionPalette.hoverBg,
      border: `1px solid ${simvizionPalette.hoverBorder}`,
    },
    ':active': {
      backgroundColor: simvizionPalette.secondaryPressed,
    },
    ':disabled': {
      backgroundColor: simvizionPalette.disabledBg,
      border: `1px solid ${simvizionPalette.disabledBorder}`,
      color: simvizionPalette.disabledText,
    },
  },
  destructive: {
    backgroundColor: simvizionPalette.destructiveBg,
    border: `1px solid ${simvizionPalette.error}`,
    color: simvizionPalette.error,
    ':hover': {
      backgroundColor: simvizionPalette.destructivePressedBg,
      border: `1px solid ${simvizionPalette.destructiveHover}`,
      color: simvizionPalette.destructiveHover,
    },
    ':active': {
      backgroundColor: simvizionPalette.destructivePressedBg,
      border: `1px solid ${simvizionPalette.destructivePressed}`,
    },
    ':disabled': {
      backgroundColor: simvizionPalette.disabledBg,
      border: `1px solid ${simvizionPalette.disabledBorder}`,
      color: simvizionPalette.disabledText,
    },
  },
});

export interface ControlsBarProps {
  readonly syncStatus: SyncStatus;
  readonly onStart: () => void;
  readonly onPause: () => void;
  readonly onStop: () => void;
}

export function ControlsBar({ syncStatus, onStart, onPause, onStop }: ControlsBarProps) {
  const styles = useStyles();

  return (
    <section className={styles.bar} aria-label="Sync controls">
      <Button
        appearance="primary"
        icon={<Play16Regular />}
        className={`${styles.btn} ${styles.primary}`}
        disabled={syncStatus === 'active'}
        onClick={onStart}
      >
        Start
      </Button>
      <Button
        appearance="secondary"
        icon={<Pause16Regular />}
        className={`${styles.btn} ${styles.secondary}`}
        disabled={syncStatus !== 'active'}
        onClick={onPause}
      >
        Pause
      </Button>
      <Button
        appearance="secondary"
        icon={<Stop16Regular />}
        className={`${styles.btn} ${styles.destructive}`}
        disabled={syncStatus === 'stopped'}
        onClick={onStop}
      >
        Stop
      </Button>
    </section>
  );
}
