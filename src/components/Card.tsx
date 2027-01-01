import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export interface CardProps {
  title?: string;
  subtitle?: string;
  headerRight?: React.ReactNode;
  tone?: 'default' | 'subtle' | 'warning' | 'danger' | 'brand';
  padding?: 'none' | 'md' | 'lg';
  className?: string;
  onClick?: () => void;
  children: React.ReactNode;
}

const TONE_CLASSES: Record<NonNullable<CardProps['tone']>, string> = {
  default: 'bg-surface border-border',
  subtle: 'bg-subtle border-border',
  warning: 'bg-surface border-accent/80',
  danger: 'bg-surface border-danger',
  brand: 'bg-brand-faint border-brand/30',
};

const PAD_CLASSES: Record<NonNullable<CardProps['padding']>, string> = {
  none: 'p-0',
  md: 'p-5',
  lg: 'p-6',
};

export function Card({
  title,
  subtitle,
  headerRight,
  tone = 'default',
  padding = 'md',
  className,
  onClick,
  children,
}: CardProps) {
  const interactive = Boolean(onClick);
  return (
    <div
      onClick={onClick}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick?.();
              }
            }
          : undefined
      }
      className={twMerge(
        clsx(
          'rounded-[12px] border flex flex-col',
          TONE_CLASSES[tone],
          PAD_CLASSES[padding],
          interactive &&
            'cursor-pointer hover:border-brand/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
          className
        )
      )}
    >
      {(title || subtitle || headerRight) && (
        <div
          className={clsx(
            'flex items-start justify-between gap-4',
            padding === 'none' ? 'px-5 pt-5 pb-3' : 'mb-3'
          )}
        >
          <div className="min-w-0">
            {title && <h3 className="text-h3 text-ink">{title}</h3>}
            {subtitle && (
              <p className="text-ui text-ink-muted mt-0.5">{subtitle}</p>
            )}
          </div>
          {headerRight && <div className="shrink-0">{headerRight}</div>}
        </div>
      )}
      {children}
    </div>
  );
}
