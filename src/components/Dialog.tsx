import React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { clsx } from 'clsx';

export interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  eyebrow?: string;
  title: string;
  description?: string;
  maxWidth?: 'sm' | 'md' | 'lg';
  footer?: React.ReactNode;
  children?: React.ReactNode;
}

const WIDTH_CLASSES: Record<NonNullable<DialogProps['maxWidth']>, string> = {
  sm: 'max-w-[440px]',
  md: 'max-w-[560px]',
  lg: 'max-w-[720px]',
};

export function Dialog({
  open,
  onOpenChange,
  eyebrow,
  title,
  description,
  maxWidth = 'md',
  footer,
  children,
}: DialogProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-sidebar/40 backdrop-blur-[1px]" />
        <DialogPrimitive.Content
          className={clsx(
            'fixed left-1/2 top-1/2 z-50 w-[calc(100%-32px)] -translate-x-1/2 -translate-y-1/2',
            'rounded-[12px] border border-border bg-surface p-6 shadow-xl focus:outline-none',
            WIDTH_CLASSES[maxWidth]
          )}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              {eyebrow && (
                <div className="text-label text-brand uppercase tracking-wide">
                  {eyebrow}
                </div>
              )}
              <DialogPrimitive.Title className="text-h2 text-sidebar">
                {title}
              </DialogPrimitive.Title>
            </div>
            <DialogPrimitive.Close
              aria-label="Đóng hộp thoại"
              className="rounded-[6px] p-1 text-ink-muted hover:bg-subtle hover:text-ink cursor-pointer"
            >
              <X className="h-4 w-4" />
            </DialogPrimitive.Close>
          </div>

          {description ? (
            <DialogPrimitive.Description className="text-ui text-ink mt-2">
              {description}
            </DialogPrimitive.Description>
          ) : (
            <DialogPrimitive.Description className="sr-only">
              {title}
            </DialogPrimitive.Description>
          )}

          {children && <div className="mt-4">{children}</div>}

          {footer && (
            <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
              {footer}
            </div>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
