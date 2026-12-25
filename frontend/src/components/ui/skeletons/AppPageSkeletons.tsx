"use client";

import { motion } from "framer-motion";
import { SkeletonBox, SkeletonCircle, SkeletonText } from "./primitives";

export function DefaultPageSkeleton() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="grow min-h-screen bg-linear-to-b from-[#001D58] to-[#00308F]"
    >
      <div className="h-[80vh] flex items-center justify-center px-4">
        <div className="max-w-4xl mx-auto text-center w-full">
          <SkeletonBox className="h-16 w-16 sm:h-20 sm:w-20 mx-auto mb-6 rounded-xl" />
          <SkeletonText width="w-3/4 sm:w-1/2" className="mx-auto mb-3 h-6 sm:h-8" />
          <SkeletonText width="w-full sm:w-2/3" className="mx-auto mb-2 h-4" />
          <SkeletonText width="w-5/6 sm:w-1/2" className="mx-auto mb-8 h-4" />
          <SkeletonBox className="h-12 w-32 sm:w-40 mx-auto rounded-full" />
        </div>
      </div>
    </motion.div>
  );
}

export function AikaPageSkeleton() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="grow bg-linear-to-b from-[#001D58] to-[#00308F] min-h-screen"
    >
      <div className="pt-20 pb-4 px-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <SkeletonCircle className="h-10 w-10 sm:h-12 sm:w-12" />
            <div>
              <SkeletonText width="w-24 sm:w-32" className="mb-1 h-5" />
              <SkeletonText width="w-16 sm:w-20" className="h-3" />
            </div>
          </div>
          <div className="flex gap-2">
            <SkeletonBox className="h-8 w-8 sm:h-10 sm:w-10 rounded-lg" />
            <SkeletonBox className="h-8 w-8 sm:h-10 sm:w-10 rounded-lg" />
          </div>
        </div>
      </div>

      <div className="flex-1 px-4 pb-4">
        <div className="max-w-4xl mx-auto space-y-4">
          <div className="flex justify-start">
            <div className="flex gap-3 max-w-[85%] sm:max-w-[70%]">
              <SkeletonCircle className="h-8 w-8 shrink-0" />
              <div className="flex-1">
                <SkeletonBox className="h-20 sm:h-24 rounded-2xl rounded-tl-sm" />
              </div>
            </div>
          </div>
          <div className="flex justify-end">
            <SkeletonBox className="h-12 w-[60%] sm:w-[50%] rounded-2xl rounded-tr-sm" />
          </div>
          <div className="flex justify-start">
            <div className="flex gap-3 max-w-[85%] sm:max-w-[70%]">
              <SkeletonCircle className="h-8 w-8 shrink-0" />
              <div className="flex-1">
                <SkeletonBox className="h-32 sm:h-40 rounded-2xl rounded-tl-sm" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 p-4 bg-linear-to-t from-[#00308F] to-transparent">
        <div className="max-w-4xl mx-auto">
          <SkeletonBox className="h-12 sm:h-14 w-full rounded-xl" />
        </div>
      </div>
    </motion.div>
  );
}

export function AdminPageSkeleton() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="grow bg-[#001D58] min-h-screen p-4 sm:p-6"
    >
      <div className="max-w-7xl mx-auto pt-16 sm:pt-20">
        <div className="mb-6 sm:mb-8">
          <SkeletonText width="w-48 sm:w-64" className="h-6 sm:h-8 mb-2" />
          <SkeletonText width="w-64 sm:w-96" className="h-4" />
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6 sm:mb-8">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white/5 rounded-xl p-3 sm:p-4">
              <SkeletonText width="w-16 sm:w-24" className="h-3 mb-2" />
              <SkeletonText width="w-12 sm:w-16" className="h-6 sm:h-8" />
            </div>
          ))}
        </div>

        <div className="bg-white/5 rounded-xl overflow-hidden">
          <div className="hidden sm:grid grid-cols-5 gap-4 p-4 border-b border-white/10">
            {[...Array(5)].map((_, i) => (
              <SkeletonText key={i} width="w-20" className="h-4" />
            ))}
          </div>
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="grid grid-cols-2 sm:grid-cols-5 gap-2 sm:gap-4 p-3 sm:p-4 border-b border-white/5"
            >
              {[...Array(5)].map((_, j) => (
                <SkeletonText
                  key={j}
                  width={j === 0 ? "w-full" : "w-16"}
                  className={`h-4 ${j > 1 ? "hidden sm:block" : ""}`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

export function DashboardPageSkeleton() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen bg-linear-to-b from-[#001D58] to-[#00308F]"
    >
      <div className="max-w-6xl mx-auto px-4 pt-20 sm:pt-24 pb-12 space-y-6 sm:space-y-10">
        <SkeletonBox className="h-28 sm:h-32 rounded-3xl" />

        <div className="grid gap-3 sm:gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white/3 rounded-xl sm:rounded-2xl p-3 sm:p-4">
              <SkeletonCircle className="h-10 w-10 sm:h-12 sm:w-12 mb-2" />
              <SkeletonText width="w-16" className="h-3 mb-1" />
              <SkeletonText width="w-12" className="h-5" />
            </div>
          ))}
        </div>

        <div className="rounded-2xl sm:rounded-3xl border border-white/10 bg-white/3 p-4 sm:p-8">
          <div className="space-y-4 sm:space-y-6">
            <SkeletonText width="w-24" className="h-3" />
            <SkeletonText width="w-full sm:w-3/4" className="h-6 sm:h-8" />
            <SkeletonText width="w-full sm:w-2/3" className="h-4" />
            <div className="flex flex-col sm:flex-row gap-3">
              <SkeletonBox className="h-10 sm:h-12 w-full sm:w-40 rounded-full" />
              <SkeletonBox className="h-10 sm:h-12 w-full sm:w-36 rounded-full" />
            </div>
            <SkeletonBox className="h-16 rounded-2xl" />
          </div>
        </div>

        <SkeletonBox className="h-56 rounded-3xl" />

        <div className="grid gap-6 lg:grid-cols-12">
          <SkeletonBox className="h-64 rounded-3xl lg:col-span-7" />
          <SkeletonBox className="h-64 rounded-3xl lg:col-span-5" />
          <SkeletonBox className="h-72 rounded-3xl lg:col-span-7" />
          <div className="space-y-6 lg:col-span-5">
            <SkeletonBox className="h-40 rounded-3xl" />
            <SkeletonBox className="h-48 rounded-3xl" />
          </div>
        </div>
      </div>
    </motion.div>
  );
}
