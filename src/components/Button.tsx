import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Loader2 } from 'lucide-react';

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger';
  size?: 'md' | 'sm';
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;
  loading?: boolean;
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary: 'bg-brand text-white border-brand hover:bg-[#143970]',
  accent: 'bg-accent text-white border-accent hover:bg-[#964306]',
  secondary: 'bg-surface text-brand border-border hover:bg-brand-faint',
  ghost: 'bg-transparent text-brand border-transparent hover:bg-brand-tint',
  danger: 'bg-danger text-white border-danger hover:bg-[#991515]',
};

const SIZE_CLASSES: Record<NonNullable<ButtonProps['size']>, string> = {
  md: 'h-11 px-4 text-[14px]',
  sm: 'h-9 px-3 text-[13px]',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = 'primary',
      size = 'md',
      iconLeft,
      iconRight,
      loading = false,
      disabled = false,
      type = 'button',
      className,
      children,
      ...rest
    },
    ref
  ) {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        className={twMerge(
          clsx(
            'inline-flex items-center justify-center gap-2 rounded-[8px] border font-medium transition-colors cursor-pointer select-none whitespace-nowrap',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-1',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            VARIANT_CLASSES[variant],
            SIZE_CLASSES[size],
            className
          )
        )}
        {...rest}
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin shrink-0" />
        ) : (
          iconLeft && <span className="shrink-0 inline-flex items-center">{iconLeft}</span>
        )}
        {children && <span>{children}</span>}
        {!loading && iconRight && (
          <span className="shrink-0 inline-flex items-center">{iconRight}</span>
        )}
      </button>
    );
  }
);
