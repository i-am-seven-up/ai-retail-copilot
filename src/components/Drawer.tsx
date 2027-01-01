import React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';

export interface DrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  width?: number;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export function Drawer({
  open,
  onOpenChange,
  eyebrow,
  title,
  subtitle,
  width = 480,
  footer,
  children,
}: DrawerProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-sidebar/35 backdrop-blur-[1px]" />
        <DialogPrimitive.Content
          style={{ width: `min(100vw, ${width}px)` }}
          className="fixed right-0 top-0 bottom-0 z-50 flex flex-col bg-surface border-l border-border shadow-2xl focus:outline-none"
        >
          <div className="flex items-start justify-between gap-4 border-b border-border px-6 py-5">
            <div className="space-y-1 min-w-0">
              {eyebrow && (
                <div className="text-label text-brand uppercase tracking-wide">
                  {eyebrow}
                </div>
              )}
              <DialogPrimitive.Title className="text-h2 text-sidebar">
                {title}
              </DialogPrimitive.Title>
              {subtitle ? (
                <DialogPrimitive.Description className="text-ui text-ink-muted">
                  {subtitle}
                </DialogPrimitive.Description>
              ) : (
                <DialogPrimitive.Description className="sr-only">
                  {title}
                </DialogPrimitive.Description>
              )}
            </div>
            <DialogPrimitive.Close
              aria-label="Đóng ngăn"
              className="rounded-[6px] p-1.5 text-ink-muted hover:bg-subtle hover:text-ink cursor-pointer shrink-0"
            >
              <X className="h-5 w-5" />
            </DialogPrimitive.Close>
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>

          {footer && (
            <div className="border-t border-border bg-subtle/40 px-6 py-4 flex flex-wrap items-center justify-end gap-2.5">
              {footer}
            </div>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
