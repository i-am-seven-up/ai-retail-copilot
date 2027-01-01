import { clsx } from 'clsx';
import {
  AlertTriangle,
  FileSearch,
  Inbox,
  Lock,
  WifiOff,
} from 'lucide-react';
import { Button } from './Button';

export interface EmptyStateProps {
  kind: 'empty' | 'no-sample' | 'no-permission' | 'error' | 'offline';
  eyebrow?: string;
  title: string;
  description: string;
  primaryAction?: { label: string; onClick: () => void };
  secondaryAction?: { label: string; onClick: () => void };
  className?: string;
}

const ICONS = {
  empty: Inbox,
  'no-sample': FileSearch,
  'no-permission': Lock,
  error: AlertTriangle,
  offline: WifiOff,
};

const ICON_BG = {
  empty: 'bg-subtle text-ink-muted',
  'no-sample': 'bg-brand-tint text-brand',
  'no-permission': 'bg-warn-bg text-warn-ink',
  error: 'bg-danger-bg text-danger',
  offline: 'bg-danger-bg text-danger',
};

export function EmptyState({
  kind,
  eyebrow,
  title,
  description,
  primaryAction,
  secondaryAction,
  className,
}: EmptyStateProps) {
  const Icon = ICONS[kind];
  return (
    <div
      className={clsx(
        'rounded-[12px] border border-border bg-surface p-8 text-center flex flex-col items-center justify-center max-w-xl mx-auto',
        className
      )}
    >
      <div
        className={clsx(
          'h-12 w-12 rounded-full flex items-center justify-center mb-4',
          ICON_BG[kind]
        )}
      >
        <Icon className="h-6 w-6" />
      </div>
      {eyebrow && (
        <span className="text-label text-brand uppercase tracking-wide mb-1.5">
          {eyebrow}
        </span>
      )}
      <h2 className="text-h2 text-ink">{title}</h2>
      <p className="text-ui text-ink-muted mt-2 max-w-md">{description}</p>
      {(primaryAction || secondaryAction) && (
        <div className="flex flex-wrap items-center justify-center gap-3 mt-5">
          {primaryAction && (
            <Button variant="primary" onClick={primaryAction.onClick}>
              {primaryAction.label}
            </Button>
          )}
          {secondaryAction && (
            <Button variant="secondary" onClick={secondaryAction.onClick}>
              {secondaryAction.label}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
