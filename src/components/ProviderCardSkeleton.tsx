import React from 'react';

interface ProviderCardSkeletonProps {
  count?: number;
}

export const ProviderCardSkeleton: React.FC<ProviderCardSkeletonProps> = ({ count = 1 }) => {
  return (
    <>
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-[#FAF9F5] rounded-2xl border border-stone-300/80 p-5 flex flex-col justify-between animate-pulse shadow-2xs min-h-[220px]"
          aria-hidden="true"
        >
          <div>
            {/* Top Kicker Row: Verified Badge & Rating Skeleton */}
            <div className="flex items-center justify-between gap-2 mb-3.5">
              <div className="flex items-center gap-2">
                <div className="h-3.5 w-24 bg-stone-200/90 rounded-md" />
                <div className="h-3 w-1.5 bg-stone-200 rounded-full" />
                <div className="h-3.5 w-28 bg-stone-200/70 rounded-md hidden sm:block" />
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3.5 h-3.5 bg-amber-200/80 rounded" />
                <div className="h-3.5 w-10 bg-stone-200/90 rounded-md" />
              </div>
            </div>

            {/* Provider Identity Row: Avatar & Name/Specialty/Location */}
            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-stone-200/90 shrink-0" />
              <div className="min-w-0 flex-1 space-y-2 pt-0.5">
                <div className="h-4 w-3/5 bg-stone-300/80 rounded-md" />
                <div className="h-3 w-4/5 bg-stone-200/80 rounded-md" />
                <div className="h-2.5 w-1/2 bg-stone-200/60 rounded-md" />
              </div>
            </div>

            {/* Bio line skeleton */}
            <div className="mt-3.5 space-y-1.5">
              <div className="h-3 w-full bg-stone-200/70 rounded-md" />
              <div className="h-3 w-4/5 bg-stone-200/60 rounded-md" />
            </div>

            {/* Services row skeleton */}
            <div className="mt-3.5 pt-3 border-t border-stone-200/60 flex items-center gap-2">
              <div className="h-2.5 w-14 bg-stone-300/70 rounded-md" />
              <div className="h-2.5 w-32 bg-stone-200/70 rounded-md" />
            </div>
          </div>

          {/* Bottom Action Bar: Price & Buttons */}
          <div className="mt-4 pt-3.5 border-t border-stone-200/80 flex items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="h-2.5 w-16 bg-stone-200/70 rounded-md" />
              <div className="h-4 w-20 bg-stone-300/90 rounded-md" />
            </div>
            <div className="flex items-center gap-2">
              <div className="h-9 w-14 bg-stone-200/80 rounded-xl" />
              <div className="h-9 w-20 bg-stone-300/80 rounded-xl" />
            </div>
          </div>
        </div>
      ))}
    </>
  );
};
