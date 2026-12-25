"use client";

export const Shimmer = ({ className = "" }: { className?: string }) => (
  <div className={`relative overflow-hidden ${className}`}>
    <div className="absolute inset-0 -translate-x-full animate-[shimmer_1.5s_infinite] bg-linear-to-r from-transparent via-white/10 to-transparent" />
  </div>
);

export const SkeletonBox = ({ className = "" }: { className?: string }) => (
  <div className={`bg-white/5 rounded-lg ${className}`}>
    <Shimmer className="h-full w-full rounded-lg" />
  </div>
);

export const SkeletonCircle = ({ className = "" }: { className?: string }) => (
  <div className={`bg-white/5 rounded-full ${className}`}>
    <Shimmer className="h-full w-full rounded-full" />
  </div>
);

export const SkeletonText = ({
  width = "w-full",
  className = "",
}: {
  width?: string;
  className?: string;
}) => (
  <div className={`bg-white/5 h-4 rounded ${width} ${className}`}>
    <Shimmer className="h-full w-full rounded" />
  </div>
);
