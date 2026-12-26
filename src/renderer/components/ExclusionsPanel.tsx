import {
  Button,
  Input,
  Tag,
  TagGroup,
  Text,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import { Add16Regular, Dismiss12Regular, FilterDismiss16Regular } from '@fluentui/react-icons';
import { useState, type FormEvent } from 'react';
import type { AppIdentity } from '../../shared/types.js';
import { simvizionPalette } from '../theme/simvizionTheme.js';
import { SectionCard } from './ui/SectionCard.js';

const useStyles = makeStyles({
  form: {
    display: 'flex',
    gap: '6px',
  },
  input: {
    flex: 1,
    minWidth: 0,
    height: '32px',
    backgroundColor: simvizionPalette.recessed,
    borderRadius: tokens.borderRadiusMedium,
  },
  compactBtn: {
    height: '28px',
    backgroundColor: simvizionPalette.recessed,
    border: `1px solid ${simvizionPalette.border}`,
    borderRadius: tokens.borderRadiusMedium,
    color: simvizionPalette.text,
    fontSize: '12px',
    ':hover': {
      backgroundColor: simvizionPalette.hoverBg,
      border: `1px solid ${simvizionPalette.hoverBorder}`,
    },
  },
  addBtn: {
    height: '32px',
    backgroundColor: simvizionPalette.recessed,
    border: `1px solid ${simvizionPalette.border}`,
    borderRadius: tokens.borderRadiusMedium,
    color: simvizionPalette.text,
    ':hover': {
      backgroundColor: simvizionPalette.hoverBg,
      border: `1px solid ${simvizionPalette.hoverBorder}`,
    },
  },
  tags: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px',
  },
  tag: {
    backgroundColor: simvizionPalette.elevated,
    border: `1px solid ${simvizionPalette.border}`,
    borderRadius: tokens.borderRadiusMedium,
    color: simvizionPalette.textReadableSecondary,
  },
  empty: {
    fontSize: '12px',
    color: tokens.colorNeutralForeground4,
  },
});

export interface ExclusionsPanelProps {
  readonly exclusions: readonly string[];
  readonly currentApp: AppIdentity | null;
  readonly onAdd: (entry: string) => void;
  readonly onRemove: (entry: string) => void;
}

export function ExclusionsPanel({
  exclusions,
  currentApp,
  onAdd,
  onRemove,
}: ExclusionsPanelProps) {
  const styles = useStyles();
  const [draft, setDraft] = useState('');

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = draft.trim();
    if (trimmed.length === 0) {
      return;
    }
    onAdd(trimmed);
    setDraft('');
  };

  return (
    <SectionCard
      title="Exclusions"
      action={
        currentApp ? (
          <Button
            size="small"
            icon={<FilterDismiss16Regular />}
            className={styles.compactBtn}
            onClick={() => onAdd(currentApp.executableName)}
          >
            Exclude current app
          </Button>
        ) : undefined
      }
    >
      <form className={styles.form} onSubmit={handleSubmit}>
        <Input
          className={styles.input}
          placeholder="e.g. notepad or KeePass.exe"
          value={draft}
          onChange={(_event, data) => setDraft(data.value)}
        />
        <Button type="submit" icon={<Add16Regular />} className={styles.addBtn}>
          Add
        </Button>
      </form>

      {exclusions.length === 0 ? (
        <Text className={styles.empty}>No excluded applications.</Text>
      ) : (
        <TagGroup
          className={styles.tags}
          onDismiss={(_event, data) => {
            if (typeof data.value === 'string') {
              onRemove(data.value);
            }
          }}
        >
          {exclusions.map((entry) => (
            <Tag
              key={entry}
              value={entry}
              size="small"
              dismissible
              dismissIcon={<Dismiss12Regular />}
              className={styles.tag}
            >
              {entry}
            </Tag>
          ))}
        </TagGroup>
      )}
    </SectionCard>
  );
}
