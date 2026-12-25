"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/Button";
import { FiMessageCircle as ChatIcon } from "@/icons";
import { apiCall, authenticatedFetch } from "@/utils/adminApi";
import { SessionChatTimeline } from "./components/SessionChatTimeline";
import { SessionFlagDrawer } from "./components/SessionFlagDrawer";
import { SessionHeader } from "./components/SessionHeader";
import { SessionInsightsAndFlags } from "./components/SessionInsightsAndFlags";
import { SessionRiskAssessmentSection } from "./components/SessionRiskAssessmentSection";
import type {
  ConversationDetail,
  FlagResponse,
  RiskAssessment,
  RiskAssessmentListResponse,
  SessionDetailResponse,
} from "./components/sessionTypes";

export default function SessionDetailPage() {
  const router = useRouter();
  const params = useParams<{ sessionId: string }>();
  const sessionId = Array.isArray(params?.sessionId)
    ? params.sessionId[0]
    : (params?.sessionId as string);

  const [data, setData] = useState<SessionDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState("");

  const [flagOpen, setFlagOpen] = useState(false);
  const [flagReason, setFlagReason] = useState("");
  const [flagTags, setFlagTags] = useState("");
  const [flagNotes, setFlagNotes] = useState("");
  const [flagStatus, setFlagStatus] = useState<string>("open");
  const [sessionFlags, setSessionFlags] = useState<FlagResponse[]>([]);
  const activeFlag = useMemo(() => sessionFlags[0] || null, [sessionFlags]);
  const [editingFlagId, setEditingFlagId] = useState<number | null>(null);

  const [assessment, setAssessment] = useState<RiskAssessment | null>(null);
  const [assessmentLoading, setAssessmentLoading] = useState(false);
  const [triggeringAssessment, setTriggeringAssessment] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiCall<SessionDetailResponse>(
        `/api/v1/admin/conversation-session/${sessionId}`,
      );
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load session");
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    void load();
  }, [load]);

  const loadFlags = useCallback(async () => {
    try {
      const allFlags = await apiCall<FlagResponse[]>("/api/v1/admin/flags");
      const filtered = allFlags
        .filter((f) => f.session_id === sessionId)
        .sort((a, b) => {
          if (a.status !== b.status) return a.status === "open" ? -1 : 1;
          return (
            new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
          );
        });
      setSessionFlags(filtered);
      if (filtered[0]) {
        setFlagReason(filtered[0].reason || "");
        setFlagNotes(filtered[0].notes || "");
        setFlagStatus(filtered[0].status || "open");
        setFlagTags((filtered[0].tags || []).join(", "));
      }
    } catch (err) {
      console.warn("Failed to load flags", err);
    }
  }, [sessionId]);

  useEffect(() => {
    void loadFlags();
  }, [loadFlags]);

  const loadAssessment = useCallback(async () => {
    if (!data || data.conversations.length === 0) return;
    setAssessmentLoading(true);
    try {
      const assessmentResponse = await apiCall<RiskAssessmentListResponse>(
        `/api/v1/admin/conversation-assessments?session_id=${sessionId}`,
      );
      const assessments = assessmentResponse.assessments || [];
      if (assessments.length > 0) {
        const sorted = [...assessments].sort(
          (a, b) =>
            new Date(b.analysis_timestamp).getTime() -
            new Date(a.analysis_timestamp).getTime(),
        );
        setAssessment(sorted[0]);
      } else {
        try {
          const convAssessment = await apiCall<RiskAssessment>(
            `/api/v1/admin/conversation-assessments/${data.conversations[0].conversation_id}`,
          );
          setAssessment(convAssessment);
        } catch {
          setAssessment(null);
        }
      }
    } catch {
      setAssessment(null);
    } finally {
      setAssessmentLoading(false);
    }
  }, [data, sessionId]);

  useEffect(() => {
    void loadAssessment();
  }, [loadAssessment]);

  const triggerAssessment = useCallback(async () => {
    if (!data || data.conversations.length === 0) return;
    setTriggeringAssessment(true);
    try {
      const convId =
        data.conversations[data.conversations.length - 1].conversation_id;
      await apiCall(`/api/v1/admin/conversation-assessments/${convId}/trigger`, {
        method: "POST",
      });
      toast.success("STA analysis triggered. Refreshing...");
      setTimeout(async () => {
        await loadAssessment();
        setTriggeringAssessment(false);
      }, 3000);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to trigger analysis",
      );
      setTriggeringAssessment(false);
    }
  }, [data, loadAssessment]);

  const filteredConversations = useMemo(() => {
    if (!data) return [] as ConversationDetail[];
    if (!filter.trim()) return data.conversations;
    const q = filter.toLowerCase();
    return data.conversations.filter(
      (c) =>
        (c.message && c.message.toLowerCase().includes(q)) ||
        (c.response && c.response.toLowerCase().includes(q)),
    );
  }, [data, filter]);

  const doExport = useCallback(
    async (kind: "txt" | "csv") => {
      try {
        const base = process.env.NEXT_PUBLIC_API_URL || "";
        const path = kind === "csv" ? "export.csv" : "export";
        const url = `${base}/api/v1/admin/conversation-session/${sessionId}/${path}`;
        const resp = await authenticatedFetch(url, { method: "GET" });
        if (!resp.ok) throw new Error(`Export failed (${resp.status})`);
        const blob = await resp.blob();
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `session_${sessionId}.${kind}`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        toast.success("Export downloaded");
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Export failed");
      }
    },
    [sessionId],
  );

  const openNewFlag = useCallback(() => {
    setEditingFlagId(null);
    setFlagStatus("open");
    setFlagReason("");
    setFlagTags("");
    setFlagNotes("");
    setFlagOpen(true);
  }, []);

  const openEditFlag = useCallback((flag: FlagResponse) => {
    setEditingFlagId(flag.id);
    setFlagStatus(flag.status);
    setFlagReason(flag.reason || "");
    setFlagTags((flag.tags || []).join(", "));
    setFlagNotes(flag.notes || "");
    setFlagOpen(true);
  }, []);

  const submitFlag = useCallback(async () => {
    try {
      const tags = flagTags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      if (editingFlagId || activeFlag) {
        const id = editingFlagId || (activeFlag as FlagResponse).id;
        await apiCall(`/api/v1/admin/flags/${id}`, {
          method: "PUT",
          body: JSON.stringify({
            status: flagStatus,
            reason: flagReason,
            tags,
            notes: flagNotes || undefined,
          }),
        });
      } else {
        await apiCall(`/api/v1/admin/conversations/session/${sessionId}/flag`, {
          method: "POST",
          body: JSON.stringify({
            reason: flagReason || undefined,
            tags: tags.length ? tags : undefined,
          }),
        });
      }
      setFlagOpen(false);
      setEditingFlagId(null);
      setFlagReason("");
      setFlagTags("");
      setFlagNotes("");
      toast.success(activeFlag ? "Flag updated" : "Session flagged");
      await loadFlags();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to flag session");
    }
  }, [
    activeFlag,
    editingFlagId,
    flagNotes,
    flagReason,
    flagStatus,
    flagTags,
    loadFlags,
    sessionId,
  ]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <ChatIcon className="h-6 w-6 text-[#FFCA40]" />
          <h1 className="text-xl font-semibold text-white">Loading session...</h1>
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-20 animate-pulse rounded-xl border border-white/10 bg-white/5"
            />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-100 items-center justify-center">
        <div className="max-w-md rounded-xl border border-red-500/30 bg-red-500/10 p-6 text-center">
          <span className="text-sm text-red-400">
            {error || "Failed to load session"}
          </span>
          <div className="mt-4">
            <Button
              variant="outline"
              onClick={() => router.push("/admin/conversations")}
            >
              Back
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const shortId = data.session_id.slice(-8);

  return (
    <div className="max-w-400 space-y-5">
      <SessionHeader
        data={data}
        shortId={shortId}
        activeFlag={activeFlag}
        onBack={() => router.push("/admin/conversations")}
        onNewFlag={openNewFlag}
        onManageFlag={openEditFlag}
        onExport={(kind) => void doExport(kind)}
      />

      <SessionRiskAssessmentSection
        assessment={assessment}
        assessmentLoading={assessmentLoading}
        triggeringAssessment={triggeringAssessment}
        onTriggerAssessment={() => void triggerAssessment()}
      />

      <SessionInsightsAndFlags
        data={data}
        filter={filter}
        filteredCount={filteredConversations.length}
        sessionFlags={sessionFlags}
        onFilterChange={setFilter}
        onNewFlag={openNewFlag}
        onEditFlag={openEditFlag}
      />

      <SessionChatTimeline conversations={filteredConversations} />

      <SessionFlagDrawer
        isOpen={flagOpen}
        shortId={shortId}
        editingFlagId={editingFlagId}
        activeFlagId={activeFlag?.id ?? null}
        flagStatus={flagStatus}
        flagReason={flagReason}
        flagTags={flagTags}
        flagNotes={flagNotes}
        onClose={() => setFlagOpen(false)}
        onSubmit={() => void submitFlag()}
        onFlagStatusChange={setFlagStatus}
        onFlagReasonChange={setFlagReason}
        onFlagTagsChange={setFlagTags}
        onFlagNotesChange={setFlagNotes}
      />
    </div>
  );
}
