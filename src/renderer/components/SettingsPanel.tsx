import {
  Button,
  Field,
  Input,
  SpinButton,
  Switch,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import { Save16Regular } from '@fluentui/react-icons';
import { useEffect, useState, type FormEvent } from 'react';
import {
  MAX_POLL_INTERVAL_MS,
  MIN_POLL_INTERVAL_MS,
  POLL_INTERVAL_STEP_MS,
  clampPollInterval,
} from '../../shared/constants.js';
import type { AppSettings, UpdateSettingsInput } from '../../shared/types.js';
import { simvizionPalette } from '../theme/simvizionTheme.js';
import { SectionCard } from './ui/SectionCard.js';

const useStyles = makeStyles({
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  fieldControl: {
    height: '32px',
    backgroundColor: simvizionPalette.recessed,
    borderRadius: tokens.borderRadiusMedium,
    fontVariantNumeric: 'tabular-nums',
  },
  saveBtn: {
    height: '32px',
    alignSelf: 'flex-start',
    backgroundColor: simvizionPalette.recessed,
    border: `1px solid ${simvizionPalette.border}`,
    borderRadius: tokens.borderRadiusMedium,
    color: simvizionPalette.text,
    ':hover': {
      backgroundColor: simvizionPalette.hoverBg,
      border: `1px solid ${simvizionPalette.hoverBorder}`,
    },
    ':active': {
      backgroundColor: simvizionPalette.secondaryPressed,
    },
  },
});

export interface SettingsPanelProps {
  readonly settings: AppSettings;
  readonly onSave: (input: UpdateSettingsInput) => void;
}

export function SettingsPanel({ settings, onSave }: SettingsPanelProps) {
  const styles = useStyles();
  const [clientId, setClientId] = useState(settings.discordClientId);
  const [pollIntervalMs, setPollIntervalMs] = useState(settings.pollIntervalMs);
  const [pollDisplay, setPollDisplay] = useState(String(settings.pollIntervalMs));
  const [autoReconnect, setAutoReconnect] = useState(settings.autoReconnect);

  useEffect(() => {
    setClientId(settings.discordClientId);
    setPollIntervalMs(settings.pollIntervalMs);
    setPollDisplay(String(settings.pollIntervalMs));
    setAutoReconnect(settings.autoReconnect);
  }, [settings.discordClientId, settings.pollIntervalMs, settings.autoReconnect]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = Number(pollDisplay.trim());
    const nextPollInterval = clampPollInterval(
      Number.isFinite(parsed) && pollDisplay.trim().length > 0 ? parsed : pollIntervalMs,
    );
    setPollIntervalMs(nextPollInterval);
    setPollDisplay(String(nextPollInterval));
    onSave({
      discordClientId: clientId,
      pollIntervalMs: nextPollInterval,
      autoReconnect,
    });
  };

  return (
    <SectionCard title="Settings">
      <form className={styles.form} onSubmit={handleSubmit}>
        <Field label="Discord Application ID">
          <Input
            className={styles.fieldControl}
            placeholder="Your Discord App ID"
            value={clientId}
            onChange={(_event, data) => setClientId(data.value)}
          />
        </Field>

        <Field label="Poll Interval (ms)">
          <SpinButton
            className={styles.fieldControl}
            min={MIN_POLL_INTERVAL_MS}
            max={MAX_POLL_INTERVAL_MS}
            step={POLL_INTERVAL_STEP_MS}
            value={pollIntervalMs}
            displayValue={pollDisplay}
            onChange={(_event, data) => {
              if (typeof data.value === 'number' && Number.isFinite(data.value)) {
                const clamped = clampPollInterval(data.value);
                setPollIntervalMs(clamped);
                setPollDisplay(String(clamped));
                return;
              }
              if (data.displayValue !== undefined) {
                setPollDisplay(data.displayValue);
                const parsed = Number(data.displayValue.trim());
                if (Number.isFinite(parsed) && data.displayValue.trim().length > 0) {
                  setPollIntervalMs(parsed);
                }
              }
            }}
          />
        </Field>

        <Switch
          label="Auto-reconnect to Discord"
          checked={autoReconnect}
          onChange={(_event, data) => setAutoReconnect(data.checked)}
        />

        <Button type="submit" icon={<Save16Regular />} className={styles.saveBtn}>
          Save Settings
        </Button>
      </form>
    </SectionCard>
  );
}
