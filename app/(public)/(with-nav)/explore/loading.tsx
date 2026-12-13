import { Skeleton } from '@/components/ui/skeleton';

export default function ExploreLoading() {
  return (
    <div className="flex flex-col gap-6 py-6 md:gap-8 md:py-8">
      <div className="page-grid">
        <div className="border-border bg-card col-span-4 flex flex-col gap-4 rounded-md border p-5 md:col-span-8 lg:col-span-12 lg:p-6">
          <Skeleton className="h-3.5 w-20" />
          <Skeleton className="h-8 w-44" />
          <div className="flex flex-wrap gap-3">
            <Skeleton className="h-10 w-full max-w-md" />
            <Skeleton className="h-8 w-36" />
            <Skeleton className="h-8 w-28" />
          </div>
        </div>
      </div>

      <div className="page-grid gap-y-6 md:gap-y-8">
        <div className="border-border bg-card col-span-4 flex flex-col gap-3 rounded-md border p-5 md:col-span-4 lg:col-span-4 lg:p-6">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-6 w-36" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
        </div>
        <div className="border-border bg-card col-span-4 flex flex-col gap-3 rounded-md border p-5 md:col-span-4 lg:col-span-4 lg:p-6">
          <Skeleton className="h-3.5 w-20" />
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
        </div>
        <div className="border-border bg-card col-span-4 flex flex-col gap-3 rounded-md border p-5 md:col-span-8 lg:col-span-4 lg:p-6">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-6 w-36" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
        </div>
      </div>

      <div className="page-grid">
        <div className="border-border bg-card col-span-4 flex flex-col gap-3 rounded-md border p-5 md:col-span-8 lg:col-span-12 lg:p-6">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      </div>
    </div>
  );
}
