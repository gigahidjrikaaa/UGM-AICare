"use client";

import { motion } from "framer-motion";
import { SkeletonBox, SkeletonCircle, SkeletonText } from "./primitives";

export function AppointmentsPageSkeleton() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen bg-linear-to-b from-[#001D58] to-[#00308F] pt-20 sm:pt-24 pb-10 px-4 sm:px-6"
    >
      <div className="max-w-7xl mx-auto">
        <div className="mb-6 sm:mb-8">
          <SkeletonText width="w-48 sm:w-64" className="h-7 sm:h-9 mb-2" />
          <SkeletonText width="w-64 sm:w-96" className="h-4" />
        </div>

        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <SkeletonBox className="h-10 w-full sm:w-80 rounded-lg" />
          <div className="flex gap-3">
            <SkeletonBox className="h-10 w-28 sm:w-32 rounded-lg" />
            <SkeletonBox className="h-10 w-28 sm:w-32 rounded-lg" />
          </div>
        </div>

        <div className="flex gap-2 mb-6">
          {[...Array(3)].map((_, i) => (
            <SkeletonBox key={i} className="h-10 w-24 sm:w-28 rounded-lg" />
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white/5 rounded-xl p-4 sm:p-5">
              <div className="flex items-start gap-3 sm:gap-4">
                <SkeletonCircle className="h-12 w-12 sm:h-14 sm:w-14" />
                <div className="flex-1">
                  <SkeletonText width="w-32 sm:w-40" className="h-5 mb-2" />
                  <SkeletonText width="w-24 sm:w-32" className="h-3 mb-3" />
                  <div className="flex gap-2">
                    <SkeletonBox className="h-6 w-20 rounded-full" />
                    <SkeletonBox className="h-6 w-16 rounded-full" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

export function ResourcesPageSkeleton() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen bg-linear-to-b from-[#001D58] to-[#00308F] pt-20 sm:pt-24 pb-10 px-4 sm:px-6"
    >
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-8 sm:mb-12">
          <SkeletonText width="w-48 sm:w-64" className="h-8 sm:h-10 mx-auto mb-3" />
          <SkeletonText width="w-64 sm:w-96" className="h-4 mx-auto" />
        </div>

        <SkeletonBox className="h-20 sm:h-24 rounded-xl mb-8" />
        <SkeletonText width="w-40 sm:w-56" className="h-6 mb-4" />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-10">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-white/5 rounded-xl p-4 sm:p-5">
              <div className="flex items-center gap-3 mb-3">
                <SkeletonBox className="h-10 w-10 rounded-lg" />
                <SkeletonText width="w-24 sm:w-32" className="h-5" />
              </div>
              <SkeletonText width="w-full" className="h-3 mb-2" />
              <SkeletonText width="w-3/4" className="h-3" />
            </div>
          ))}
        </div>

        <SkeletonText width="w-48" className="h-6 mb-4" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
            <SkeletonBox key={i} className="h-48 sm:h-56 rounded-xl" />
          ))}
        </div>
      </div>
    </motion.div>
  );
}

export function ProfilePageSkeleton() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen bg-linear-to-b from-[#001D58] to-[#00308F] pt-20 sm:pt-24 pb-10 px-4 sm:px-6"
    >
      <div className="max-w-4xl mx-auto">
        <div className="bg-white/5 rounded-2xl sm:rounded-3xl p-4 sm:p-8 mb-6">
          <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
            <SkeletonCircle className="h-20 w-20 sm:h-24 sm:w-24" />
            <div className="text-center sm:text-left flex-1">
              <SkeletonText width="w-40 sm:w-48" className="h-6 sm:h-7 mb-2 mx-auto sm:mx-0" />
              <SkeletonText width="w-32 sm:w-40" className="h-4 mx-auto sm:mx-0" />
            </div>
            <SkeletonBox className="h-10 w-24 rounded-lg" />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mb-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white/5 rounded-xl p-3 sm:p-4 text-center">
              <SkeletonText width="w-12" className="h-6 mx-auto mb-1" />
              <SkeletonText width="w-16" className="h-3 mx-auto" />
            </div>
          ))}
        </div>

        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          {[...Array(4)].map((_, i) => (
            <SkeletonBox key={i} className="h-10 w-24 sm:w-28 rounded-lg shrink-0" />
          ))}
        </div>

        <SkeletonBox className="h-64 sm:h-80 rounded-xl" />
      </div>
    </motion.div>
  );
}

export function JournalingPageSkeleton() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen bg-linear-to-b from-[#001D58] to-[#00308F] pt-20 sm:pt-24 pb-10 px-4 sm:px-6"
    >
      <div className="max-w-4xl mx-auto">
        <div className="mb-6 sm:mb-8">
          <SkeletonText width="w-40 sm:w-48" className="h-7 sm:h-8 mb-2" />
          <SkeletonText width="w-64 sm:w-80" className="h-4" />
        </div>

        <SkeletonBox className="h-12 w-full sm:w-48 rounded-xl mb-6" />

        <div className="space-y-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white/5 rounded-xl p-4 sm:p-5">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <SkeletonText width="w-32 sm:w-40" className="h-5 mb-1" />
                  <SkeletonText width="w-20 sm:w-24" className="h-3" />
                </div>
                <SkeletonBox className="h-6 w-16 rounded-full" />
              </div>
              <SkeletonText width="w-full" className="h-3 mb-2" />
              <SkeletonText width="w-5/6" className="h-3 mb-2" />
              <SkeletonText width="w-2/3" className="h-3" />
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
