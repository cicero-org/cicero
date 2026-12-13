import { Skeleton } from '@/components/ui/skeleton';

export default function Loading() {
  return (
    <div className="flex flex-col gap-5 py-4 md:gap-6 md:py-5 lg:gap-6 lg:py-6">
      <section className="page-grid">
        <div className="border-border col-span-4 flex items-start gap-3 border-b pb-4 md:col-span-8 md:gap-4 lg:col-span-12">
          <Skeleton className="size-16 shrink-0 rounded-full md:size-32" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-7 w-40" />
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-4 w-36" />
          </div>
          <Skeleton className="size-10 shrink-0 rounded-sm" />
        </div>
      </section>

      <section className="page-grid gap-y-5">
        <Skeleton className="col-span-4 h-[120px] rounded-md md:col-span-8 md:h-[140px] lg:col-span-8" />
        <Skeleton className="col-span-4 h-28 rounded-md md:col-span-8 lg:col-span-4" />
      </section>

      <section className="page-grid">
        <Skeleton className="col-span-4 h-24 rounded-md md:col-span-8 lg:col-span-12" />
      </section>
    </div>
  );
}
