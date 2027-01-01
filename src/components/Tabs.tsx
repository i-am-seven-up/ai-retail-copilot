import * as TabsPrimitive from '@radix-ui/react-tabs';
import { clsx } from 'clsx';

export interface TabItem {
  value: string;
  label: string;
  count?: number;
}

export interface TabsProps {
  value: string;
  onValueChange: (val: string) => void;
  items: TabItem[];
  className?: string;
}

export function Tabs({ value, onValueChange, items, className }: TabsProps) {
  return (
    <TabsPrimitive.Root
      value={value}
      onValueChange={onValueChange}
      className={clsx('w-full', className)}
    >
      <TabsPrimitive.List className="flex flex-wrap items-center gap-1 border-b border-border">
        {items.map((item) => {
          const active = item.value === value;
          return (
            <TabsPrimitive.Trigger
              key={item.value}
              value={item.value}
              className={clsx(
                'inline-flex items-center gap-2 px-4 py-2.5 text-ui font-medium border-b-2 -mb-px transition-colors cursor-pointer whitespace-nowrap',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
                active
                  ? 'border-brand text-brand font-semibold'
                  : 'border-transparent text-ink-muted hover:text-ink'
              )}
            >
              <span>{item.label}</span>
              {typeof item.count === 'number' && (
                <span
                  className={clsx(
                    'rounded-full px-2 py-0.5 text-[11px] font-semibold num',
                    active
                      ? 'bg-brand-tint text-brand'
                      : 'bg-subtle text-ink-muted'
                  )}
                >
                  {item.count}
                </span>
              )}
            </TabsPrimitive.Trigger>
          );
        })}
      </TabsPrimitive.List>
    </TabsPrimitive.Root>
  );
}
