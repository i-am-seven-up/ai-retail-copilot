import React from 'react';
import { useNavigate } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { clsx } from 'clsx';

export interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  badges?: React.ReactNode;
  backAction?: { label: string; to: string };
  actions?: React.ReactNode;
  className?: string;
}

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  badges,
  backAction,
  actions,
  className,
}: PageHeaderProps) {
  const navigate = useNavigate();

  return (
    <header className={clsx('space-y-2', className)}>
      {backAction && (
        <button
          type="button"
          onClick={() => navigate(backAction.to)}
          className="inline-flex items-center gap-1.5 text-ui font-medium text-brand hover:underline cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{backAction.label}</span>
        </button>
      )}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 space-y-1">
          {eyebrow && (
            <div className="text-label text-brand uppercase tracking-wide">
              {eyebrow}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-h1 text-ink">{title}</h1>
            {badges}
          </div>
          {subtitle && (
            <p className="text-ui text-ink-muted num">{subtitle}</p>
          )}
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {actions}
          </div>
        )}
      </div>
    </header>
  );
}
