import { Badge } from '@/components/ui/badge';
import { TextMorph } from '@/components/ui/text-morph';
import { cn } from '@/lib/utils';

export default function AvailabilityBadge({
  availability,
}: {
  availability: 'true' | 'false' | 'loading' | 'null';
}) {
  // Fixed slot so the chip appearing does not shift the Username label.
  return (
    <div className="flex h-5 min-w-[6.75rem] items-center">
      {availability === 'null' ? null : (
        <Badge
          className={cn({
            // Neon / Paper & Ink `--up` — only for this success chip, not primary blue.
            'border-transparent bg-up-soft text-up opacity-100':
              availability === 'true',
            'opacity-100': availability === 'false',
            'opacity-50': availability === 'loading',
          })}
          variant={
            availability === 'true'
              ? 'outline'
              : availability === 'loading'
                ? 'outline'
                : 'destructive'
          }
        >
          <TextMorph>
            {availability === 'loading'
              ? 'Loading'
              : availability === 'true'
                ? 'Available'
                : 'Unavailable'}
          </TextMorph>
        </Badge>
      )}
    </div>
  );
}
