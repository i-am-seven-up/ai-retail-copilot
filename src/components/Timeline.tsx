import { clsx } from 'clsx';

export interface TimelineItem {
  id: string;
  time: string;
  actor?: string;
  title: string;
  detail?: string;
  tone?: 'brand' | 'warning' | 'danger' | 'neutral';
}

export interface TimelineProps {
  items: TimelineItem[];
  className?: string;
}

const DOT_CLASSES: Record<NonNullable<TimelineItem['tone']>, string> = {
  brand: 'bg-brand',
  warning: 'bg-warn',
  danger: 'bg-danger',
  neutral: 'bg-unknown',
};

export function Timeline({ items, className }: TimelineProps) {
  return (
    <ol className={clsx('space-y-4', className)}>
      {items.map((item, idx) => {
        const tone = item.tone ?? 'brand';
        const isLast = idx === items.length - 1;
        return (
          <li key={item.id} className="relative flex gap-3">
            {!isLast && (
              <span
                aria-hidden="true"
                className="absolute left-[7px] top-4 bottom-[-16px] w-px bg-border"
              />
            )}
            <span
              className={clsx(
                'mt-1.5 h-3.5 w-3.5 rounded-full shrink-0 ring-4 ring-surface',
                DOT_CLASSES[tone]
              )}
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="text-label text-ink-muted num">{item.time}</span>
                {item.actor && (
                  <span className="text-label text-brand">{item.actor}</span>
                )}
              </div>
              <p className="text-ui text-ink font-medium mt-0.5">{item.title}</p>
              {item.detail && (
                <p className="text-ui text-ink-muted mt-0.5">{item.detail}</p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
