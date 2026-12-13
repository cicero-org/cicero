import { cn } from '@/lib/utils';
import { formatSignedPercent } from '@/lib/dashboard-math';

type ChangePillProps = {
  value: number;
  label?: string;
  className?: string;
};

/** Paper & Ink delta pill: always pairs an arrow and sign with semantic color. */
export function ChangePill({ value, label, className }: ChangePillProps) {
  const isUp = value > 0.0001;
  const isDown = value < -0.0001;
  const arrow = isUp ? '▲' : isDown ? '▼' : '—';
  const text = label ?? formatSignedPercent(value);

  return (
    <span
      className={cn(
        'num inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap',
        isUp && 'bg-up-soft text-up',
        isDown && 'bg-down-soft text-down',
        !isUp && !isDown && 'bg-muted text-muted-foreground',
        className,
      )}
    >
      <span aria-hidden="true" className="text-[10px] leading-none">
        {arrow}
      </span>
      <span>{text}</span>
    </span>
  );
}
