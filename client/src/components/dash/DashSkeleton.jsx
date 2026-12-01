import { SkeletonLine } from "../Skeleton";

// What a dashboard looks like while it loads: the same blocks, as grey shapes,
// so nothing jumps when the real numbers arrive.
export default function DashSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-md border border-slate-200 bg-white p-5">
            <SkeletonLine className="h-10 w-10" />
            <SkeletonLine className="mt-4 h-8 w-20" />
            <SkeletonLine className="mt-2 h-4 w-32" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-md border border-slate-200 bg-white p-5 lg:col-span-2">
          <SkeletonLine className="h-5 w-40" />
          <SkeletonLine className="mt-4 h-56 w-full" />
        </div>
        <div className="rounded-md border border-slate-200 bg-white p-5">
          <SkeletonLine className="h-5 w-28" />
          <SkeletonLine className="mt-4 h-56 w-full" />
        </div>
      </div>
    </div>
  );
}
