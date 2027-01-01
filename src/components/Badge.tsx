import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export interface BadgeProps {
  tone: 'brand' | 'success' | 'warning' | 'danger' | 'neutral';
  pill?: boolean;
  icon?: React.ReactNode;
  onClick?: () => void;
  className?: string;
  children: React.ReactNode;
}

const TONE_CLASSES: Record<BadgeProps['tone'], string> = {
  brand: 'bg-brand-tint text-brand border-transparent',
  success: 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]',
  warning: 'bg-warn-bg text-warn-ink border-transparent',
  danger: 'bg-danger-bg text-danger border-transparent',
  neutral: 'bg-subtle text-ink-muted border-transparent',
};

export function Badge({
  tone,
  pill = false,
  icon,
  onClick,
  className,
  children,
}: BadgeProps) {
  const classes = twMerge(
    clsx(
      'inline-flex items-center gap-1.5 border text-[12px] leading-4 font-semibold px-2.5 py-1 whitespace-nowrap',
      pill ? 'rounded-[22px]' : 'rounded-[6px]',
      TONE_CLASSES[tone],
      onClick &&
        'cursor-pointer hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
      className
    )
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={classes}>
        {icon && <span className="shrink-0 inline-flex items-center">{icon}</span>}
        <span>{children}</span>
      </button>
    );
  }

  return (
    <span className={classes}>
      {icon && <span className="shrink-0 inline-flex items-center">{icon}</span>}
      <span>{children}</span>
    </span>
  );
}
