import React from 'react';
import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu';
import { clsx } from 'clsx';

export interface DropdownMenuItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  danger?: boolean;
  onSelect: () => void;
}

export interface DropdownMenuProps {
  trigger: React.ReactNode;
  items: DropdownMenuItem[];
  align?: 'start' | 'end';
}

export function DropdownMenu({
  trigger,
  items,
  align = 'end',
}: DropdownMenuProps) {
  return (
    <DropdownMenuPrimitive.Root>
      <DropdownMenuPrimitive.Trigger asChild>
        {trigger}
      </DropdownMenuPrimitive.Trigger>
      <DropdownMenuPrimitive.Portal>
        <DropdownMenuPrimitive.Content
          align={align}
          sideOffset={6}
          className="z-50 min-w-[200px] rounded-[10px] border border-border bg-surface p-1.5 shadow-lg focus:outline-none"
        >
          {items.map((item) => (
            <DropdownMenuPrimitive.Item
              key={item.id}
              onSelect={item.onSelect}
              className={clsx(
                'flex items-center gap-2.5 rounded-[6px] px-3 py-2 text-ui cursor-pointer select-none focus:outline-none',
                item.danger
                  ? 'text-danger hover:bg-danger-bg focus:bg-danger-bg'
                  : 'text-ink hover:bg-brand-faint focus:bg-brand-faint'
              )}
            >
              {item.icon && (
                <span className="shrink-0 inline-flex items-center">
                  {item.icon}
                </span>
              )}
              <span>{item.label}</span>
            </DropdownMenuPrimitive.Item>
          ))}
        </DropdownMenuPrimitive.Content>
      </DropdownMenuPrimitive.Portal>
    </DropdownMenuPrimitive.Root>
  );
}
