import { clsx } from 'clsx';

export interface BarRowProps {
  label: string;
  sublabel?: string;
  valueText: string;
  percent: number;
  tone?: 'brand' | 'warning' | 'danger' | 'neutral';
  onClick?: () => void;
  className?: string;
}

const FILL_CLASSES: Record<NonNullable<BarRowProps['tone']>, string> = {
  brand: 'bg-brand',
  warning: 'bg-warn-bar',
  danger: 'bg-danger',
  neutral: 'bg-unknown',
};

export function BarRow({
  label,
  sublabel,
  valueText,
  percent,
  tone = 'brand',
  onClick,
  className,
}: BarRowProps) {
  const clamped = Math.max(0, Math.min(100, percent));

  const content = (
    <div className={clsx('flex items-center gap-4 w-full', className)}>
      <div className="min-w-[140px] flex-1 text-left">
        <div className="text-ui text-ink font-medium truncate">{label}</div>
        {sublabel && (
          <div className="text-label text-ink-muted font-normal truncate">
            {sublabel}
          </div>
        )}
      </div>
      <div className="w-40 sm:w-52 shrink-0 h-2.5 rounded-full bg-subtle overflow-hidden">
        <div
          className={clsx('h-full rounded-full transition-all', FILL_CLASSES[tone])}
          style={{ width: `${clamped}%` }}
        />
      </div>
      <div className="min-w-[128px] text-right text-label text-ink-muted font-normal num shrink-0">
        {valueText}
      </div>
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="w-full text-left rounded-[8px] px-2 py-1.5 -mx-2 hover:bg-brand-faint transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
      >
        {content}
      </button>
    );
  }

  return <div className="py-1">{content}</div>;
}
