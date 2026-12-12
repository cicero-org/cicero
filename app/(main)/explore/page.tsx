import Players from '@/components/explore/players';
import { ExploreTableSkeleton } from '@/components/layout/skeletons';
import { Suspense } from 'react';
import Search from '@/components/explore/search';

export default async function Page() {
  return (
    <div className="flex flex-col gap-4">
      <div className="w-full space-y-3 text-center">
        <h1 className="font-display text-6xl">Explore</h1>
        <h3 className="font-display text-xl">
          Search players and users, or browse the active roster.
        </h3>
        <div className="w-full justify-end">
          <Search />
        </div>
      </div>

      <Suspense fallback={<ExploreTableSkeleton />}>
        <Players />
      </Suspense>
    </div>
  );
}
