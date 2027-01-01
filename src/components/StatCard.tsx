import { clsx } from 'clsx';
import { ShieldCheck } from 'lucide-react';
import { Card } from './Card';
import { Badge } from './Badge';
import { Button } from './Button';

export interface StatCardProps {
  label: string;
  value: string;
  delta?: string;
  deltaTone?: 'success' | 'warning' | 'danger' | 'neutral';
  meta?: string;
  verifiedText?: string;
  onVerifiedClick?: () => void;
  ctaLabel?: string;
  onCtaClick?: () => void;
  className?: string;
}

export function StatCard({
  label,
  value,
  delta,
  deltaTone = 'neutral',
  meta,
  verifiedText,
  onVerifiedClick,
  ctaLabel,
  onCtaClick,
  className,
}: StatCardProps) {
  return (
    <Card className={clsx('justify-between gap-3', className)}>
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-label text-ink-muted uppercase tracking-wide">
            {label}
          </span>
          {delta && (
            <Badge tone={deltaTone} pill>
              {delta}
            </Badge>
          )}
        </div>
        <div className="text-kpi text-ink num">{value}</div>
        {meta && <p className="text-ui text-ink-muted num">{meta}</p>}
      </div>

      {(verifiedText || ctaLabel) && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/60">
          {verifiedText && (
            <Badge
              tone="brand"
              pill
              icon={<ShieldCheck className="h-3.5 w-3.5" />}
              onClick={onVerifiedClick}
            >
              {verifiedText}
            </Badge>
          )}
          {ctaLabel && onCtaClick && (
            <Button variant="ghost" size="sm" onClick={onCtaClick}>
              {ctaLabel}
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}
