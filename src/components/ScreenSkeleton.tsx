export type SkeletonPage =
  | 'dashboard'
  | 'models'
  | 'chat'
  | 'topup'
  | 'profile'
  | 'docs'
  | 'apikeys'
  | 'auth'
  | 'admin'
  | 'legal'
  | 'reset'
  | 'notfound';

interface ScreenSkeletonProps {
  variant?: 'fullscreen' | 'content';
  page?: SkeletonPage;
  label?: string;
}

function StatusBadge({ label }: { label?: string }) {
  if (!label) {
    return (
      <div className="flex items-center rounded-full border border-[#E2E4EC] bg-[#F7F7FF] px-3 py-1.5">
        <div className="cerra-skeleton-shimmer h-2.5 w-16 rounded-full" />
      </div>
    );
  }
  return (
    <div className="flex items-center rounded-full border border-[#E2E4EC] bg-[#F7F7FF] px-3 py-1.5">
      <span className="text-xs font-medium text-[#0D1F18]">{label}</span>
    </div>
  );
}

/** Matches ModelsView 4-column dark model cards */
export function ModelsGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="flex h-[252px] flex-col justify-between rounded-2xl bg-[#070D14] p-5"
        >
          <div>
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 flex-1 items-start gap-2.5">
                <div className="cerra-skeleton-shimmer-dark h-10 w-10 shrink-0 rounded-xl" />
                <div className="min-w-0 flex-1 space-y-2 pt-0.5">
                  <div className="cerra-skeleton-shimmer-dark h-3.5 w-4/5 rounded-full" />
                  <div className="cerra-skeleton-shimmer-dark h-2.5 w-1/2 rounded-full" />
                </div>
              </div>
              <div className="cerra-skeleton-shimmer-dark h-5 w-12 shrink-0 rounded-full" />
            </div>

            <div className="mt-5 space-y-2">
              <div className="cerra-skeleton-shimmer-dark h-3 w-full rounded-full" />
              <div className="cerra-skeleton-shimmer-dark h-3 w-5/6 rounded-full" />
              <div className="cerra-skeleton-shimmer-dark h-3 w-2/3 rounded-full" />
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-white/10 pt-3">
            <div className="cerra-skeleton-shimmer-dark h-3 w-16 rounded-full" />
            <div className="cerra-skeleton-shimmer-dark h-3.5 w-20 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Matches ApiKeysView 2-column key cards */
export function ApiKeysListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="flex flex-col justify-between rounded-2xl border border-[#E2E4EC] bg-white p-5"
        >
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-2">
                <div className="cerra-skeleton-shimmer h-4 w-36 rounded-full" />
                <div className="cerra-skeleton-shimmer h-6 w-44 rounded-lg" />
              </div>
              <div className="cerra-skeleton-shimmer h-6 w-14 shrink-0 rounded-full" />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-[#F7F7FF] p-3.5">
              <div className="space-y-1.5">
                <div className="cerra-skeleton-shimmer h-3 w-20 rounded-full" />
                <div className="cerra-skeleton-shimmer h-4 w-16 rounded-full" />
              </div>
              <div className="space-y-1.5">
                <div className="cerra-skeleton-shimmer h-3 w-20 rounded-full" />
                <div className="cerra-skeleton-shimmer h-4 w-14 rounded-full" />
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#ECEEF3] pt-3.5">
            <div className="cerra-skeleton-shimmer h-3 w-28 rounded-full" />
            <div className="flex items-center gap-2">
              <div className="cerra-skeleton-shimmer h-8 w-16 rounded-full" />
              <div className="cerra-skeleton-shimmer h-8 w-8 rounded-full" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/** Matches DashboardView layout */
function DashboardContentSkeleton({ label }: { label?: string }) {
  return (
    <div className="relative space-y-5">
      {/* Wallet Hero Card */}
      <div className="rounded-3xl border border-[#E2E4EC] bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2.5">
            <div className="cerra-skeleton-shimmer h-3 w-28 rounded-full" />
            <div className="cerra-skeleton-shimmer h-9 w-44 rounded-xl" />
            <div className="cerra-skeleton-shimmer h-3.5 w-36 rounded-full" />
          </div>
          <StatusBadge label={label} />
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

      {/* Telegram Verification Card */}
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

      {/* 30-Day Spend Chart Card */}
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

      {/* Two-Column Bottom Cards */}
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

/** Matches ModelsView header filter bar + grouped dark cards */
function ModelsContentSkeleton() {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#E2E4EC] bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="cerra-skeleton-shimmer h-5 w-44 rounded-full" />
            <div className="cerra-skeleton-shimmer h-3 w-64 rounded-full" />
          </div>
          <div className="cerra-skeleton-shimmer h-9 w-28 rounded-full" />
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="cerra-skeleton-shimmer h-10 rounded-xl sm:col-span-6" />
          <div className="cerra-skeleton-shimmer h-10 rounded-xl sm:col-span-4" />
          <div className="cerra-skeleton-shimmer h-10 rounded-xl sm:col-span-2" />
        </div>
      </div>

      <div className="space-y-3.5">
        <div className="flex items-center justify-between border-b border-[#E2E4EC] pb-2.5">
          <div className="flex items-center gap-2.5">
            <div className="cerra-skeleton-shimmer h-6 w-6 rounded-lg" />
            <div className="cerra-skeleton-shimmer h-4 w-28 rounded-full" />
          </div>
          <div className="cerra-skeleton-shimmer h-3.5 w-14 rounded-full" />
        </div>
        <ModelsGridSkeleton count={8} />
      </div>
    </div>
  );
}

/** Matches TopupView summary cards + chart + deposit history table */
function TopupContentSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex gap-2">
        <div className="cerra-skeleton-shimmer h-10 w-28 rounded-full" />
        <div className="cerra-skeleton-shimmer h-10 w-28 rounded-full" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col justify-between rounded-2xl bg-[#064734]/90 p-6">
          <div className="cerra-skeleton-shimmer-dark h-3 w-28 rounded-full" />
          <div className="mt-6 flex items-end justify-between gap-4">
            <div className="cerra-skeleton-shimmer-dark h-8 w-40 rounded-xl" />
            <div className="cerra-skeleton-shimmer-dark h-9 w-24 rounded-full" />
          </div>
        </div>
        <div className="flex flex-col justify-between rounded-2xl border border-[#E2E4EC] bg-white p-6">
          <div className="cerra-skeleton-shimmer h-3 w-28 rounded-full" />
          <div className="mt-6 space-y-2">
            <div className="cerra-skeleton-shimmer h-8 w-36 rounded-xl" />
            <div className="cerra-skeleton-shimmer h-3 w-24 rounded-full" />
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-[#E2E4EC] bg-white p-5 sm:p-6">
        <div className="mb-5 flex items-center justify-between">
          <div className="cerra-skeleton-shimmer h-4 w-44 rounded-full" />
          <div className="cerra-skeleton-shimmer h-4 w-20 rounded-full" />
        </div>
        <div className="flex h-48 items-end gap-2 sm:gap-3">
          {[28, 42, 35, 68, 49, 76, 40, 62, 82, 50, 66, 44].map((pct, idx) => (
            <div
              key={idx}
              className="cerra-skeleton-shimmer flex-1 rounded-t-lg"
              style={{ height: `${pct}%` }}
            />
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-[#E2E4EC] bg-white p-5 sm:p-6">
        <div className="cerra-skeleton-shimmer mb-4 h-4 w-36 rounded-full" />
        <div className="space-y-3">
          {[0, 1, 2, 3].map((row) => (
            <div key={row} className="flex items-center justify-between gap-4 border-b border-[#ECEEF3] pb-3 last:border-b-0 last:pb-0">
              <div className="cerra-skeleton-shimmer h-3.5 w-32 rounded-full" />
              <div className="cerra-skeleton-shimmer h-3.5 w-24 rounded-full" />
              <div className="cerra-skeleton-shimmer h-3.5 w-16 rounded-full" />
              <div className="cerra-skeleton-shimmer h-6 w-20 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Matches ProfileView avatar + form + account & security cards */
function ProfileContentSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E2E4EC] bg-white p-6 lg:col-span-4">
          <div className="cerra-skeleton-shimmer h-20 w-20 rounded-full" />
          <div className="cerra-skeleton-shimmer mt-4 h-4 w-32 rounded-full" />
          <div className="cerra-skeleton-shimmer mt-2 h-3 w-24 rounded-full" />
        </div>

        <div className="flex flex-col justify-between gap-5 rounded-2xl border border-[#E2E4EC] bg-white p-6 lg:col-span-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <div className="cerra-skeleton-shimmer h-3 w-20 rounded-full" />
              <div className="cerra-skeleton-shimmer h-12 w-full rounded-xl" />
            </div>
            <div className="space-y-2">
              <div className="cerra-skeleton-shimmer h-3 w-24 rounded-full" />
              <div className="cerra-skeleton-shimmer h-12 w-full rounded-xl" />
            </div>
          </div>
          <div className="flex justify-end">
            <div className="cerra-skeleton-shimmer h-11 w-36 rounded-full" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {[0, 1].map((card) => (
          <div key={card} className="space-y-4 rounded-2xl border border-[#E2E4EC] bg-white p-6">
            <div className="cerra-skeleton-shimmer h-4 w-36 rounded-full" />
            <div className="space-y-2">
              <div className="cerra-skeleton-shimmer h-3 w-24 rounded-full" />
              <div className="cerra-skeleton-shimmer h-11 w-full rounded-xl" />
            </div>
            <div className="space-y-2">
              <div className="cerra-skeleton-shimmer h-3 w-28 rounded-full" />
              <div className="cerra-skeleton-shimmer h-11 w-full rounded-xl" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Matches DocsView base URL + tabbed code snippet + parameters table */
function DocsContentSkeleton() {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#E2E4EC] bg-white p-6">
        <div className="cerra-skeleton-shimmer h-5 w-48 rounded-full" />
        <div className="cerra-skeleton-shimmer mt-2.5 h-3.5 w-full max-w-xl rounded-full" />
        <div className="cerra-skeleton-shimmer mt-4 h-11 w-full max-w-md rounded-xl" />
      </div>

      <div className="rounded-2xl border border-[#E2E4EC] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="cerra-skeleton-shimmer h-4 w-40 rounded-full" />
          <div className="flex gap-2">
            <div className="cerra-skeleton-shimmer h-8 w-16 rounded-full" />
            <div className="cerra-skeleton-shimmer h-8 w-20 rounded-full" />
            <div className="cerra-skeleton-shimmer h-8 w-16 rounded-full" />
          </div>
        </div>
        <div className="mt-4 space-y-2.5 rounded-2xl bg-[#071510] p-5">
          <div className="cerra-skeleton-shimmer-dark h-3 w-3/4 rounded-full" />
          <div className="cerra-skeleton-shimmer-dark h-3 w-2/3 rounded-full" />
          <div className="cerra-skeleton-shimmer-dark h-3 w-5/6 rounded-full" />
          <div className="cerra-skeleton-shimmer-dark h-3 w-1/2 rounded-full" />
        </div>
      </div>

      <div className="rounded-2xl border border-[#E2E4EC] bg-white p-6">
        <div className="cerra-skeleton-shimmer mb-4 h-4 w-44 rounded-full" />
        <div className="space-y-3">
          {[0, 1, 2, 3].map((row) => (
            <div key={row} className="grid grid-cols-12 items-center gap-3 border-b border-[#ECEEF3] pb-3 last:border-b-0 last:pb-0">
              <div className="cerra-skeleton-shimmer col-span-3 h-3.5 rounded-full" />
              <div className="cerra-skeleton-shimmer col-span-2 h-3.5 rounded-full" />
              <div className="cerra-skeleton-shimmer col-span-7 h-3.5 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Matches full-screen ApiKeysView header + 2-column key cards */
function ApiKeysScreenSkeleton({ label }: { label?: string }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F7F7FF] text-[#0D1F18]" aria-busy="true" aria-live="polite">
      <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-[#E2E4EC] bg-white/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="cerra-skeleton-shimmer h-9 w-9 rounded-full" />
          <div className="space-y-1.5">
            <div className="cerra-skeleton-shimmer h-4 w-24 rounded-full" />
            <div className="cerra-skeleton-shimmer h-2.5 w-36 rounded-full" />
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          {label && <StatusBadge label={label} />}
          <div className="cerra-skeleton-shimmer h-10 w-32 rounded-full" />
        </div>
      </header>

      <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl">
          <ApiKeysListSkeleton count={4} />
        </div>
      </main>
    </div>
  );
}

/** Matches full-screen CerraAIView sidebar + empty/chat stage + bottom composer */
function ChatScreenSkeleton({ label }: { label?: string }) {
  return (
    <div className="flex h-screen overflow-hidden bg-[#F7F7FF] text-[#0D1F18]" aria-busy="true" aria-live="polite">
      {/* Left Conversation History Sidebar */}
      <aside className="hidden w-[272px] shrink-0 flex-col border-r border-[#E2E4EC] bg-white lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-[#ECEEF3] px-4">
          <div className="flex items-center gap-2.5">
            <div className="cerra-skeleton-shimmer h-8 w-8 rounded-xl" />
            <div className="cerra-skeleton-shimmer h-4 w-24 rounded-full" />
          </div>
          <div className="cerra-skeleton-shimmer h-8 w-8 rounded-lg" />
        </div>

        <div className="p-3">
          <div className="cerra-skeleton-shimmer h-10 w-full rounded-full" />
        </div>

        <div className="flex-1 space-y-2 px-3 pt-2">
          <div className="cerra-skeleton-shimmer mb-3 h-3 w-16 rounded-full" />
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="cerra-skeleton-shimmer h-9 w-full rounded-xl" />
          ))}
        </div>

        <div className="flex items-center gap-2.5 border-t border-[#ECEEF3] p-3">
          <div className="cerra-skeleton-shimmer h-9 w-9 shrink-0 rounded-full" />
          <div className="flex-1 space-y-1.5">
            <div className="cerra-skeleton-shimmer h-3 w-24 rounded-full" />
            <div className="cerra-skeleton-shimmer h-2.5 w-32 rounded-full" />
          </div>
        </div>
      </aside>

      {/* Main Chat Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-[#E2E4EC]/80 bg-[#F7F7FF]/95 px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="cerra-skeleton-shimmer h-9 w-9 rounded-xl lg:hidden" />
            <div className="cerra-skeleton-shimmer h-9 w-40 rounded-full" />
          </div>
          <div className="flex items-center gap-2">
            {label && <StatusBadge label={label} />}
            <div className="cerra-skeleton-shimmer h-9 w-9 rounded-full" />
            <div className="cerra-skeleton-shimmer h-9 w-24 rounded-full" />
          </div>
        </header>

        <div className="flex flex-1 flex-col items-center justify-center px-4">
          <div className="w-full max-w-2xl space-y-6 text-center">
            <div className="cerra-skeleton-shimmer mx-auto h-12 w-12 rounded-2xl" />
            <div className="space-y-2.5">
              <div className="cerra-skeleton-shimmer mx-auto h-7 w-64 rounded-xl" />
              <div className="cerra-skeleton-shimmer mx-auto h-3.5 w-80 max-w-full rounded-full" />
            </div>
            <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="rounded-2xl border border-[#E2E4EC] bg-white p-4 text-left">
                  <div className="cerra-skeleton-shimmer h-4 w-24 rounded-full" />
                  <div className="cerra-skeleton-shimmer mt-2.5 h-3 w-full rounded-full" />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mx-auto w-full max-w-3xl px-4 pb-6">
          <div className="rounded-3xl border border-[#E2E4EC] bg-white p-3.5 shadow-sm">
            <div className="cerra-skeleton-shimmer h-5 w-48 rounded-full" />
            <div className="mt-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="cerra-skeleton-shimmer h-8 w-8 rounded-full" />
                <div className="cerra-skeleton-shimmer h-8 w-24 rounded-full" />
              </div>
              <div className="cerra-skeleton-shimmer h-9 w-9 rounded-full" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Matches AuthPage split screen (form left + rounded cloudscape card right) */
function AuthScreenSkeleton({ label }: { label?: string }) {
  return (
    <div className="flex min-h-screen w-full bg-white text-[#0D1F18]" aria-busy="true" aria-live="polite">
      <div className="relative flex w-full flex-col px-6 py-10 sm:px-12 lg:w-1/2">
        <div className="mb-8 flex items-center justify-between">
          <div className="cerra-skeleton-shimmer h-9 w-24 rounded-full" />
          <div className="cerra-skeleton-shimmer h-6 w-28 rounded-full" />
        </div>

        <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center">
          <div className="mb-6 flex flex-col items-center space-y-2.5 text-center">
            {label && <StatusBadge label={label} />}
            <div className="cerra-skeleton-shimmer h-8 w-52 rounded-xl" />
            <div className="cerra-skeleton-shimmer h-3.5 w-64 rounded-full" />
          </div>

          <div className="cerra-skeleton-shimmer mb-5 h-12 w-full rounded-full" />

          <div className="mb-5 flex items-center gap-4">
            <div className="h-px flex-1 bg-neutral-200" />
            <div className="cerra-skeleton-shimmer h-3 w-6 rounded-full" />
            <div className="h-px flex-1 bg-neutral-200" />
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <div className="cerra-skeleton-shimmer h-3.5 w-16 rounded-full" />
              <div className="cerra-skeleton-shimmer h-12 w-full rounded-full" />
            </div>
            <div className="space-y-2">
              <div className="cerra-skeleton-shimmer h-3.5 w-20 rounded-full" />
              <div className="cerra-skeleton-shimmer h-12 w-full rounded-full" />
            </div>
            <div className="cerra-skeleton-shimmer mt-2 h-12 w-full rounded-full" />
          </div>
        </div>
      </div>

      <div className="hidden p-4 lg:block lg:w-1/2">
        <div className="cerra-skeleton-shimmer h-full w-full rounded-[2rem]" />
      </div>
    </div>
  );
}

/** Matches AdminDashboardView sidebar + KPIs + health/traffic/table cards */
function AdminScreenSkeleton({ label }: { label?: string }) {
  return (
    <div className="min-h-screen bg-[#F7F7FF] text-[#0D1F18]" aria-busy="true" aria-live="polite">
      <aside className="fixed inset-y-0 left-0 z-10 hidden w-64 flex-col border-r border-[#E2E4EC] bg-white lg:flex">
        <div className="flex items-center gap-3 border-b border-[#ECEEF3] px-5 py-5">
          <div className="cerra-skeleton-shimmer h-9 w-9 rounded-xl" />
          <div className="space-y-1.5">
            <div className="cerra-skeleton-shimmer h-3.5 w-24 rounded-full" />
            <div className="cerra-skeleton-shimmer h-2.5 w-16 rounded-full" />
          </div>
        </div>

        <div className="flex-1 space-y-2 px-3 py-5">
          {[0, 1, 2, 3, 4].map((idx) => (
            <div key={idx} className="flex items-center gap-3 rounded-2xl px-3.5 py-2.5">
              <div className="cerra-skeleton-shimmer h-9 w-9 shrink-0 rounded-xl" />
              <div className="flex-1 space-y-1.5">
                <div className="cerra-skeleton-shimmer h-3.5 w-28 rounded-full" />
                <div className="cerra-skeleton-shimmer h-2.5 w-20 rounded-full" />
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-2.5 border-t border-[#ECEEF3] p-4">
          <div className="flex gap-2">
            <div className="cerra-skeleton-shimmer h-9 flex-1 rounded-full" />
            <div className="cerra-skeleton-shimmer h-9 w-9 rounded-full" />
          </div>
          <div className="cerra-skeleton-shimmer h-14 w-full rounded-2xl" />
          <div className="cerra-skeleton-shimmer h-10 w-full rounded-full" />
        </div>
      </aside>

      <div className="min-h-screen lg:pl-64">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E2E4EC] bg-white/95 px-4 py-3 lg:hidden">
          <div className="cerra-skeleton-shimmer h-9 w-9 rounded-xl" />
          <div className="cerra-skeleton-shimmer h-4 w-24 rounded-full" />
          <div className="h-9 w-9" />
        </div>

        <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="cerra-skeleton-shimmer h-6 w-44 rounded-xl" />
              <div className="cerra-skeleton-shimmer h-3 w-64 rounded-full" />
            </div>
            <StatusBadge label={label} />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((k) => (
              <div key={k} className="rounded-2xl border border-[#E2E4EC] bg-white p-5">
                <div className="cerra-skeleton-shimmer h-3 w-24 rounded-full" />
                <div className="cerra-skeleton-shimmer mt-3 h-7 w-28 rounded-lg" />
                <div className="cerra-skeleton-shimmer mt-2 h-2.5 w-20 rounded-full" />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {[0, 1].map((panel) => (
              <div key={panel} className="rounded-2xl border border-[#E2E4EC] bg-white p-5">
                <div className="cerra-skeleton-shimmer h-4 w-40 rounded-full" />
                <div className="mt-4 space-y-3">
                  {[0, 1, 2, 3].map((r) => (
                    <div key={r} className="flex items-center justify-between">
                      <div className="cerra-skeleton-shimmer h-3 w-36 rounded-full" />
                      <div className="cerra-skeleton-shimmer h-5 w-16 rounded-full" />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-[#E2E4EC] bg-white p-5">
            <div className="cerra-skeleton-shimmer mb-4 h-4 w-36 rounded-full" />
            <div className="space-y-3">
              {[0, 1, 2].map((r) => (
                <div key={r} className="flex items-center justify-between gap-4 border-b border-[#ECEEF3] pb-3 last:border-b-0 last:pb-0">
                  <div className="cerra-skeleton-shimmer h-3.5 w-44 rounded-full" />
                  <div className="cerra-skeleton-shimmer h-3.5 w-24 rounded-full" />
                  <div className="cerra-skeleton-shimmer h-6 w-20 rounded-full" />
                </div>
              ))}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

/** Matches LegalPage article layout */
function LegalScreenSkeleton() {
  return (
    <div className="min-h-screen bg-[#F7F7FF] text-[#0D1F18]" aria-busy="true" aria-live="polite">
      <header className="sticky top-0 z-10 h-16 border-b border-[#E2E4EC] bg-white/95 px-4 sm:px-6">
        <div className="mx-auto flex h-full max-w-4xl items-center justify-between">
          <div className="cerra-skeleton-shimmer h-9 w-24 rounded-full" />
          <div className="cerra-skeleton-shimmer h-4 w-28 rounded-full" />
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="space-y-5 rounded-3xl border border-[#E2E4EC] bg-white p-6 sm:p-10">
          <div className="cerra-skeleton-shimmer h-7 w-64 rounded-xl" />
          <div className="cerra-skeleton-shimmer h-3.5 w-40 rounded-full" />
          <div className="space-y-2.5 pt-4">
            <div className="cerra-skeleton-shimmer h-4 w-48 rounded-full" />
            <div className="cerra-skeleton-shimmer h-3.5 w-full rounded-full" />
            <div className="cerra-skeleton-shimmer h-3.5 w-11/12 rounded-full" />
            <div className="cerra-skeleton-shimmer h-3.5 w-4/5 rounded-full" />
          </div>
          <div className="space-y-2.5 pt-3">
            <div className="cerra-skeleton-shimmer h-4 w-44 rounded-full" />
            <div className="cerra-skeleton-shimmer h-3.5 w-full rounded-full" />
            <div className="cerra-skeleton-shimmer h-3.5 w-5/6 rounded-full" />
          </div>
        </div>
      </main>
    </div>
  );
}

/** Matches centered card pages (ResetPasswordPage) */
function CenteredCardScreenSkeleton({ label }: { label?: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F7F7FF] px-4 py-12 text-[#0D1F18]" aria-busy="true" aria-live="polite">
      <div className="w-full max-w-md space-y-5 rounded-3xl border border-[#E2E4EC] bg-white p-8">
        <div className="flex items-center justify-between">
          <div className="cerra-skeleton-shimmer h-12 w-12 rounded-2xl" />
          {label && <StatusBadge label={label} />}
        </div>
        <div className="space-y-2">
          <div className="cerra-skeleton-shimmer h-6 w-48 rounded-xl" />
          <div className="cerra-skeleton-shimmer h-3.5 w-64 rounded-full" />
        </div>
        <div className="space-y-3 pt-2">
          <div className="cerra-skeleton-shimmer h-11 w-full rounded-full" />
          <div className="cerra-skeleton-shimmer h-11 w-full rounded-full" />
        </div>
        <div className="cerra-skeleton-shimmer h-11 w-full rounded-full" />
      </div>
    </div>
  );
}

/** Matches full-screen NotFoundPage with sticky header and centered 404 stage */
function NotFoundScreenSkeleton() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F7F7FF] text-[#0D1F18]" aria-busy="true" aria-live="polite">
      <header className="sticky top-0 z-10 h-16 shrink-0 border-b border-[#E2E4EC]/80 bg-[#F7F7FF]/90">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <div className="cerra-skeleton-shimmer h-8 w-8 rounded-lg" />
            <div className="cerra-skeleton-shimmer h-4 w-24 rounded-full" />
          </div>
          <div className="cerra-skeleton-shimmer h-9 w-24 rounded-full" />
        </div>
      </header>
      <main className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <div className="cerra-skeleton-shimmer h-32 w-72 rounded-3xl sm:h-44 sm:w-[440px]" />
        <div className="cerra-skeleton-shimmer mt-7 h-7 w-60 rounded-xl" />
        <div className="cerra-skeleton-shimmer mt-3 h-4 w-80 max-w-full rounded-full" />
        <div className="cerra-skeleton-shimmer mt-8 h-11 w-32 rounded-full" />
      </main>
    </div>
  );
}

function renderContentForPage(page: SkeletonPage, label?: string) {
  switch (page) {
    case 'models':
      return <ModelsContentSkeleton />;
    case 'topup':
      return <TopupContentSkeleton />;
    case 'profile':
      return <ProfileContentSkeleton />;
    case 'docs':
      return <DocsContentSkeleton />;
    case 'dashboard':
    default:
      return <DashboardContentSkeleton label={label} />;
  }
}

export function ScreenSkeleton({
  variant = 'fullscreen',
  page = 'dashboard',
  label,
}: ScreenSkeletonProps) {
  if (variant === 'content') {
    return renderContentForPage(page, label);
  }

  if (page === 'auth') {
    return <AuthScreenSkeleton label={label} />;
  }
  if (page === 'admin') {
    return <AdminScreenSkeleton label={label} />;
  }
  if (page === 'chat') {
    return <ChatScreenSkeleton label={label} />;
  }
  if (page === 'apikeys') {
    return <ApiKeysScreenSkeleton label={label} />;
  }
  if (page === 'legal') {
    return <LegalScreenSkeleton />;
  }
  if (page === 'notfound') {
    return <NotFoundScreenSkeleton />;
  }
  if (page === 'reset') {
    return <CenteredCardScreenSkeleton label={label} />;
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
          {renderContentForPage(page, label)}
        </main>
      </div>
    </div>
  );
}
