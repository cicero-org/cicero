import { Skeleton } from '@/components/ui/skeleton';

export default function Loading() {
  return (
    <div className="flex flex-col gap-8 py-6 md:gap-10 md:py-8 lg:gap-12 lg:py-10">
      <section className="page-grid">
        <div className="border-border col-span-4 flex items-center gap-4 border-b pb-5 md:col-span-8 lg:col-span-12">
          <Skeleton className="size-20 shrink-0 rounded-full md:size-24" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-64 max-w-full" />
          </div>
          <Skeleton className="hidden h-10 w-28 md:block" />
        </div>
      </section>

      <section className="page-grid gap-y-6">
        <Skeleton className="col-span-4 h-56 rounded-md md:col-span-8 lg:col-span-8" />
        <Skeleton className="col-span-4 h-40 rounded-md md:col-span-8 lg:col-span-4" />
      </section>

      <section className="page-grid">
        <Skeleton className="col-span-4 h-48 rounded-md md:col-span-8 lg:col-span-12" />
      </section>
    </div>
  );
}
