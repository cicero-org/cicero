import { Skeleton } from '@/components/ui/skeleton';

export default function Loading() {
  return (
    <div className="flex flex-col gap-8 py-6 md:gap-10 md:py-8 lg:gap-12 lg:py-10">
      <section className="page-grid">
        <div className="border-border col-span-4 flex items-center gap-4 border-b pb-5 md:col-span-8 lg:col-span-12">
          <Skeleton className="size-16 shrink-0 rounded-full md:size-20" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-32" />
          </div>
          <Skeleton className="h-10 w-24" />
        </div>
      </section>

      <section className="page-grid gap-y-6">
        <Skeleton className="col-span-4 h-56 rounded-xl md:col-span-8 lg:col-span-4" />
        <Skeleton className="col-span-4 h-56 rounded-xl md:col-span-8 lg:col-span-8" />
      </section>

      <section className="page-grid">
        <div className="col-span-4 grid grid-cols-2 gap-3 md:col-span-8 md:grid-cols-4 lg:col-span-12 lg:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      </section>

      <section className="page-grid gap-y-6">
        <Skeleton className="col-span-4 h-64 rounded-xl md:col-span-8 lg:col-span-8" />
        <Skeleton className="col-span-4 h-40 rounded-xl md:col-span-8 lg:col-span-4" />
      </section>
    </div>
  );
}
