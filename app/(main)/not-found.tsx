import { Link } from 'next-view-transitions';
import { Frown } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="w-full items-center">
      <h2 className="text-6xl font-semibold">
        404 Not Found <Frown className="inline" size={64} />
      </h2>

      <Button asChild>
        <Link href="/">Go Home</Link>
      </Button>
    </div>
  );
}
