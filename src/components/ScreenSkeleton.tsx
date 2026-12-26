interface ScreenSkeletonProps {
  variant?: 'fullscreen' | 'content';
  label?: string;
}

function SkeletonWorkspace({ label }: { label?: string }) {
  return (
    <div className="relative space-y-5">
      {/* Wallet Hero Card Skeleton */}
      <div className="rounded-3xl border border-[#E2E4EC] bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2.5">
            <div className="cerra-skeleton-shimmer h-3 w-28 rounded-full" />
            <div className="cerra-skeleton-shimmer h-9 w-44 rounded-xl" />
            <div className="cerra-skeleton-shimmer h-3.5 w-36 rounded-full" />
          </div>
          <div className="flex items-center gap-2 rounded-full border border-[#E2E4EC] bg-[#F7F7FF] px-3 py-1.5">
            <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-[#064734]/20 border-t-[#064734]" />
            {label ? (
              <span className="text-xs font-medium text-[#0D1F18]">{label}</span>
            ) : (
              <div className="cerra-skeleton-shimmer h-2.5 w-16 rounded-full" />
            )}
          </div>
        </div>

        <div className="mt-5 space-y-2">
          <div className="flex items-center justify-between">
            <div className="cerra-skeleton-shimmer h-3.5 w-40 rounded-full" />
            <div className="cerra-skeleton-shimmer h-3 w-24 rounded-full" />
          </div>
          <div className="cerra-skeleton-shimmer h-2.5 w-full rounded-full" />
          <div className="cerra-skeleton-shimmer h-3 w-28 rounded-full" />
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2.5 sm:gap-3">
          <div className="cerra-skeleton-shimmer h-10 rounded-full" />
          <div className="cerra-skeleton-shimmer h-10 rounded-full" />
          <div className="cerra-skeleton-shimmer h-10 rounded-full" />
        </div>
      </div>

      {/* Verification / Banner Card Skeleton */}
      <div className="rounded-3xl border border-[#E2E4EC] bg-white p-5 sm:p-6">
        <div className="flex items-start gap-3.5">
          <div className="cerra-skeleton-shimmer h-11 w-11 shrink-0 rounded-2xl" />
          <div className="flex-1 space-y-2">
            <div className="cerra-skeleton-shimmer h-4 w-44 rounded-full" />
            <div className="cerra-skeleton-shimmer h-3 w-full max-w-md rounded-full" />
            <div className="cerra-skeleton-shimmer h-3 w-3/4 max-w-xs rounded-full" />
          </div>
        </div>
        <div className="cerra-skeleton-shimmer mt-4 h-10 w-full rounded-full" />
      </div>

      {/* 30-Day Spend Chart Card Skeleton */}
      <div className="rounded-3xl border border-[#E2E4EC] bg-white p-5 sm:p-6">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="cerra-skeleton-shimmer h-4 w-40 rounded-full" />
            <div className="cerra-skeleton-shimmer h-3 w-56 rounded-full" />
          </div>
          <div className="cerra-skeleton-shimmer h-5 w-20 rounded-full" />
        </div>
        <div className="mt-6 flex h-40 items-end gap-2 sm:gap-3">
          {[32, 48, 38, 66, 54, 78, 45, 62, 86, 52, 70, 40].map((pct, idx) => (
            <div
              key={idx}
              className="cerra-skeleton-shimmer flex-1 rounded-t-lg"
              style={{ height: `${pct}%` }}
            />
          ))}
        </div>
      </div>

      {/* Bottom Two-Column Cards Skeleton */}
      <div className="grid gap-5 md:grid-cols-2">
        {[0, 1].map((card) => (
          <div key={card} className="rounded-3xl border border-[#E2E4EC] bg-white p-5 sm:p-6">
            <div className="cerra-skeleton-shimmer h-4 w-36 rounded-full" />
            <div className="mt-4 space-y-3">
              {[0, 1, 2].map((row) => (
                <div key={row} className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="cerra-skeleton-shimmer h-8 w-8 rounded-xl" />
                    <div className="space-y-1.5">
                      <div className="cerra-skeleton-shimmer h-3 w-28 rounded-full" />
                      <div className="cerra-skeleton-shimmer h-2.5 w-20 rounded-full" />
                    </div>
                  </div>
                  <div className="cerra-skeleton-shimmer h-3.5 w-16 rounded-full" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ScreenSkeleton({ variant = 'fullscreen', label }: ScreenSkeletonProps) {
  if (variant === 'content') {
    return <SkeletonWorkspace label={label} />;
  }

  return (
    <div
      className="min-h-screen bg-[#F7F7FF] text-[#0D1F18]"
      aria-busy="true"
      aria-live="polite"
    >
      {/* Desktop Sidebar Skeleton */}
      <aside className="fixed inset-y-0 left-0 z-10 hidden w-64 flex-col border-r border-[#E2E4EC]/80 bg-white p-5 lg:flex">
        <div className="flex items-center gap-3 px-1">
          <div className="cerra-skeleton-shimmer h-9 w-9 rounded-xl" />
          <div className="space-y-1.5">
            <div className="cerra-skeleton-shimmer h-3.5 w-24 rounded-full" />
            <div className="cerra-skeleton-shimmer h-2.5 w-16 rounded-full" />
          </div>
        </div>

        <div className="mt-7 space-y-2">
          {[0, 1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5"
            >
              <div className="cerra-skeleton-shimmer h-4 w-4 rounded-md" />
              <div className="cerra-skeleton-shimmer h-3.5 w-28 rounded-full" />
            </div>
          ))}
        </div>

        <div className="mt-auto flex items-center gap-3 rounded-2xl border border-[#E2E4EC]/80 p-3">
          <div className="cerra-skeleton-shimmer h-9 w-9 shrink-0 rounded-full" />
          <div className="flex-1 space-y-1.5">
            <div className="cerra-skeleton-shimmer h-3 w-24 rounded-full" />
            <div className="cerra-skeleton-shimmer h-2.5 w-32 rounded-full" />
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="min-h-screen lg:pl-64">
        <header className="fixed inset-x-0 top-0 z-10 h-16 border-b border-[#E2E4EC]/80 bg-[#F7F7FF]/92 backdrop-blur-lg lg:left-64">
          <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2.5">
              <div className="cerra-skeleton-shimmer h-9 w-9 rounded-xl lg:hidden" />
              <div className="cerra-skeleton-shimmer h-4 w-28 rounded-full" />
            </div>
            <div className="cerra-skeleton-shimmer h-9 w-24 rounded-full" />
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 pt-22 pb-12 sm:px-6 sm:pt-24 lg:px-8">
          <SkeletonWorkspace label={label} />
        </main>
      </div>
    </div>
  );
}
