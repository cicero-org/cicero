export default function ExploreCategoryLoading() {
  return (
    <div className="flex flex-col gap-6 py-6 md:gap-8 md:py-8">
      <div className="page-grid">
        <div className="border-border bg-card col-span-4 flex flex-col gap-3 rounded-md border p-5 md:col-span-8 lg:col-span-12 lg:p-6">
          <div className="bg-muted h-4 w-28 animate-pulse rounded-sm" />
          <div className="bg-muted h-7 w-56 animate-pulse rounded-sm" />
          <div className="bg-muted h-4 w-full max-w-xl animate-pulse rounded-sm" />
        </div>
      </div>

      <div className="page-grid">
        <div className="border-border bg-card col-span-4 flex flex-col gap-3 rounded-md border p-5 md:col-span-8 lg:col-span-12 lg:p-6">
          <div className="bg-muted h-6 w-44 animate-pulse rounded-sm" />
          {Array.from({ length: 10 }).map((_, index) => (
            <div
              key={index}
              className="bg-muted h-11 w-full animate-pulse rounded-sm"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
