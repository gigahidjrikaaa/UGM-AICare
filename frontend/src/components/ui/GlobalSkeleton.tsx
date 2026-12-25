"use client";

import { usePathname } from "next/navigation";
import { Shimmer, SkeletonBox, SkeletonCircle, SkeletonText } from "./skeletons/primitives";
import {
  AdminPageSkeleton,
  AikaPageSkeleton,
  DashboardPageSkeleton,
  DefaultPageSkeleton,
} from "./skeletons/AppPageSkeletons";
import {
  AppointmentsPageSkeleton,
  JournalingPageSkeleton,
  ProfilePageSkeleton,
  ResourcesPageSkeleton,
} from "./skeletons/PortalPageSkeletons";

export function GlobalSkeleton() {
  const pathname = usePathname();

  if (pathname?.startsWith("/aika")) {
    return <AikaPageSkeleton />;
  }
  if (pathname?.startsWith("/admin")) {
    return <AdminPageSkeleton />;
  }
  if (pathname?.startsWith("/dashboard")) {
    return <DashboardPageSkeleton />;
  }
  if (pathname?.startsWith("/appointments")) {
    return <AppointmentsPageSkeleton />;
  }
  if (pathname?.startsWith("/resources")) {
    return <ResourcesPageSkeleton />;
  }
  if (pathname?.startsWith("/profile")) {
    return <ProfilePageSkeleton />;
  }
  if (pathname?.startsWith("/journaling")) {
    return <JournalingPageSkeleton />;
  }
  return <DefaultPageSkeleton />;
}

export default GlobalSkeleton;

export {
  AikaPageSkeleton,
  AdminPageSkeleton,
  DashboardPageSkeleton,
  AppointmentsPageSkeleton,
  ResourcesPageSkeleton,
  ProfilePageSkeleton,
  JournalingPageSkeleton,
  DefaultPageSkeleton,
  SkeletonBox,
  SkeletonCircle,
  SkeletonText,
  Shimmer,
};
