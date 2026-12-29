export default function CounselorDashboardLoading() {
  return (
    <div className="space-y-6">
      <div>
        <div className="h-8 w-56 animate-pulse motion-reduce:animate-none rounded-lg bg-white/[0.06]" />
        <div className="mt-2 h-4 w-full max-w-2xl animate-pulse motion-reduce:animate-none rounded-lg bg-white/[0.06]" />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="rounded-2xl border border-white/10 bg-[#04112E]/90 p-5">
            <div className="h-3 w-20 animate-pulse motion-reduce:animate-none rounded bg-white/[0.06]" />
            <div className="mt-3 h-7 w-14 animate-pulse motion-reduce:animate-none rounded bg-white/[0.08]" />
            <div className="mt-2 h-3 w-24 animate-pulse motion-reduce:animate-none rounded bg-white/[0.05]" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2 space-y-6">
          <div className="rounded-2xl border border-white/10 bg-[#04112E]/90 p-6">
            <div className="h-6 w-52 animate-pulse motion-reduce:animate-none rounded bg-white/[0.06]" />
            <div className="mt-2 h-4 w-48 animate-pulse motion-reduce:animate-none rounded bg-white/[0.05]" />
            <div className="mt-5 space-y-3">
              <div className="h-24 animate-pulse motion-reduce:animate-none rounded-xl bg-[#021029]/80" />
              <div className="h-24 animate-pulse motion-reduce:animate-none rounded-xl bg-[#021029]/80" />
              <div className="h-24 animate-pulse motion-reduce:animate-none rounded-xl bg-[#021029]/80" />
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#04112E]/90 p-6">
            <div className="h-6 w-40 animate-pulse motion-reduce:animate-none rounded bg-white/[0.06]" />
            <div className="mt-4 h-16 animate-pulse motion-reduce:animate-none rounded-xl border border-[#E88D72]/20 bg-[#E88D72]/10" />
            <div className="mt-3 h-16 animate-pulse motion-reduce:animate-none rounded-xl border border-[#E88D72]/20 bg-[#E88D72]/10" />
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-white/10 bg-[#04112E]/90 p-6">
            <div className="h-6 w-36 animate-pulse motion-reduce:animate-none rounded bg-white/[0.06]" />
            <div className="mt-4 space-y-3">
              <div className="h-10 animate-pulse motion-reduce:animate-none rounded-xl bg-[#021029]/80" />
              <div className="h-10 animate-pulse motion-reduce:animate-none rounded-xl bg-[#021029]/80" />
              <div className="h-10 animate-pulse motion-reduce:animate-none rounded-xl bg-[#021029]/80" />
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#04112E]/90 p-6">
            <div className="h-6 w-32 animate-pulse motion-reduce:animate-none rounded bg-white/[0.06]" />
            <div className="mt-4 space-y-2">
              {Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="h-11 animate-pulse motion-reduce:animate-none rounded-xl bg-[#021029]/80" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
