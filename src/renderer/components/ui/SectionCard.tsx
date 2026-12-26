import type { ReactNode } from 'react';
import { Card, Text, makeStyles, tokens } from '@fluentui/react-components';

const useStyles = makeStyles({
  card: {
    backgroundColor: tokens.colorNeutralBackground1,
    border: `1px solid ${tokens.colorNeutralStroke1}`,
    borderRadius: tokens.borderRadiusLarge,
    padding: '10px 12px',
    gap: '8px',
    boxShadow: 'none',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px',
    minHeight: '28px',
  },
  title: {
    fontSize: '14px',
    fontWeight: 600,
    color: tokens.colorNeutralForeground1,
    lineHeight: '1.3',
  },
});

export interface SectionCardProps {
  readonly title?: string;
  readonly action?: ReactNode;
  readonly children: ReactNode;
}

export function SectionCard({ title, action, children }: SectionCardProps) {
  const styles = useStyles();

  return (
    <Card className={styles.card}>
      {title !== undefined || action !== undefined ? (
        <div className={styles.header}>
          {title !== undefined ? <Text className={styles.title}>{title}</Text> : <span />}
          {action}
        </div>
      ) : null}
      {children}
    </Card>
  );
}
