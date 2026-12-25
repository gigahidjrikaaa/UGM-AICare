import { describe, expect, it } from "vitest";

import * as useAikaChatMod from "@/hooks/useAikaChat";
import * as useLiveTalkMod from "@/hooks/useLiveTalk";
import * as useAikaMod from "@/hooks/useAika";
import * as appointmentsApiMod from "@/lib/appointments-api";
import * as langGraphApiMod from "@/services/langGraphApi";
import * as adminSseContextMod from "@/contexts/AdminSSEContext";
import * as messageBubbleMod from "@/components/features/chat/MessageBubble";
import * as activityLogPanelMod from "@/components/features/aika/ActivityLogPanel";
import * as globalSkeletonMod from "@/components/ui/GlobalSkeleton";
import * as conversationsByUserViewMod from "@/components/conversations/ConversationsByUserView";
import * as campaignFormModalMod from "@/components/admin/campaigns/CampaignFormModal";
import * as reportDetailClientMod from "@/app/admin/(protected)/insights/reports/[reportId]/ReportDetailClient";
import * as architectureGuideMod from "@/app/admin/(protected)/langgraph/components/ArchitectureGuide";

describe("Decomposition public export contracts", () => {
  it("preserves hooks exports", () => {
    expect(typeof useAikaChatMod.useAikaChat).toBe("function");
    expect(typeof useLiveTalkMod.useLiveTalk).toBe("function");
    expect(typeof useAikaMod.useAika).toBe("function");
  });

  it("preserves appointments-api exports", () => {
    const expectedFunctions = [
      "getCounselorOptions",
      "getCounselorById",
      "getPublicCounselor",
      "getAppointmentTypes",
      "getAppointmentType",
      "getMyAppointments",
      "getMyAppointmentStats",
      "getAppointment",
      "createAppointment",
      "updateAppointment",
      "updateAppointmentNotes",
      "cancelAppointment",
      "listCounselors",
      "getAdminCounselor",
      "createCounselor",
      "updateCounselor",
      "toggleCounselorAvailabilityAdmin",
      "getCounselorUsers",
      "deleteCounselor",
      "getCounselorStatsAdmin",
      "getCounselorProfile",
      "updateCounselorProfile",
      "toggleCounselorAvailability",
      "getCounselorAppointments",
      "getCounselorAppointment",
      "getCounselorStats",
      "getTodayAppointments",
    ] as const;

    for (const name of expectedFunctions) {
      expect(typeof appointmentsApiMod[name], `Missing export ${name}`).toBe("function");
    }
  });

  it("preserves langGraphApi exports", () => {
    const expectedFunctions = [
      "executeSTA",
      "executeCMA",
      "executeTCA",
      "executeOrchestrator",
      "executeIA",
      "getGraphHealth",
      "getAnalyticsOverview",
      "getExecutionHistory",
      "getExecutionDetails",
      "getPerformanceBottlenecks",
      "getAlerts",
      "resolveAlert",
      "getMetricsTrends",
    ] as const;

    for (const name of expectedFunctions) {
      expect(typeof langGraphApiMod[name], `Missing export ${name}`).toBe("function");
    }
    expect(langGraphApiMod.langGraphApi).toBeDefined();
    expect(langGraphApiMod.default).toBe(langGraphApiMod.langGraphApi);
  });

  it("preserves AdminSSEContext exports", () => {
    expect(typeof adminSseContextMod.AdminSSEProvider).toBe("function");
    expect(typeof adminSseContextMod.useAdminSSE).toBe("function");
    expect(typeof adminSseContextMod.useSSESubscription).toBe("function");
    expect(typeof adminSseContextMod.useSSEEventHandler).toBe("function");
  });

  it("preserves shared chat, aika, skeleton, and admin component exports", () => {
    expect(messageBubbleMod.MessageBubble).toBeDefined();
    expect(typeof activityLogPanelMod.ActivityLogPanel).toBe("function");
    expect(typeof activityLogPanelMod.ActivityIndicator).toBe("function");

    expect(typeof globalSkeletonMod.default).toBe("function");
    const expectedSkeletons = [
      "AikaPageSkeleton",
      "AdminPageSkeleton",
      "DashboardPageSkeleton",
      "AppointmentsPageSkeleton",
      "ResourcesPageSkeleton",
      "ProfilePageSkeleton",
      "JournalingPageSkeleton",
      "DefaultPageSkeleton",
      "SkeletonBox",
      "SkeletonCircle",
      "SkeletonText",
      "Shimmer",
    ] as const;
    for (const name of expectedSkeletons) {
      expect(typeof globalSkeletonMod[name], `Missing skeleton export ${name}`).toBe("function");
    }

    expect(typeof conversationsByUserViewMod.ConversationsByUserView).toBe("function");
    expect(typeof campaignFormModalMod.CampaignFormModal).toBe("function");
    expect(typeof reportDetailClientMod.ReportDetailClient).toBe("function");
    expect(typeof architectureGuideMod.ArchitectureGuide).toBe("function");
  });
});
