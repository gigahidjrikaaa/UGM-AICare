/**
 * useAika Hook
 *
 * React hook for interacting with the Aika Meta-Agent orchestrator.
 * This replaces direct agent calls with a unified LangGraph-orchestrated interface.
 */

import { useState, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import toast from 'react-hot-toast';
import { buildAikaEndpoint, consumeAikaStream } from './aika/sseStream';
import type {
  AikaMessage,
  AikaMetadata,
  AikaRequest,
  AikaResponse,
  AikaRiskAssessment,
  ReasoningTrace,
  ToolEvent,
  UseAikaOptions,
} from './aika/types';

export type {
  AikaMessage,
  AikaRiskAssessment,
  AikaMetadata,
  AikaResponse,
  AikaRequest,
  ToolEvent,
  ReasoningTrace,
  UseAikaOptions,
};

const AGENT_NAMES: Record<string, string> = {
  STA: 'Safety Triage',
  TCA: 'Therapeutic Coach',
  CMA: 'Case Management',
  IA: 'Insights',
};

export function useAika(options: UseAikaOptions = {}) {
  const { data: session } = useSession();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastMetadata, setLastMetadata] = useState<AikaMetadata | null>(null);

  const {
    onAgentActivity,
    onAgentActivityData,
    onRiskDetected,
    onEscalation,
    onInterventionPlan,
    onAppointment,
    onPartialResponse,
    onToolEvent,
    onStatusUpdate,
    onReasoning,
    showToasts = true,
  } = options;

  /**
   * Send a message to Aika Meta-Agent over an SSE stream.
   */
  const sendMessage = useCallback(async (
    message: string,
    conversationHistory: AikaMessage[] = [],
    role: 'user' | 'admin' | 'counselor' | 'peer_supporter' = 'user',
    preferredModel?: string,
    sessionId?: string,
  ): Promise<AikaResponse | null> => {
    if (!session?.user?.id) {
      const errorMsg = 'User not authenticated';
      setError(errorMsg);
      if (showToasts) {
        toast.error('Anda harus login terlebih dahulu');
      }
      return null;
    }

    setLoading(true);
    setError(null);

    try {
      const endpoint = buildAikaEndpoint();

      const requestBody: AikaRequest = {
        user_id: parseInt(session.user.id, 10),
        role,
        message,
        conversation_history: conversationHistory.slice(-10),
        ...(sessionId ? { session_id: sessionId } : {}),
      };

      if (preferredModel && preferredModel.trim().length > 0) {
        requestBody.preferred_model = preferredModel;
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(session?.accessToken ? { Authorization: `Bearer ${session.accessToken}` } : {}),
        },
        credentials: 'include',
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }

      if (!response.body) {
        throw new Error('Response body is empty');
      }

      const { finalResponse, finalMetadata } = await consumeAikaStream(response.body, {
        onAgentActivity,
        onAgentActivityData,
        onInterventionPlan,
        onAppointment,
        onPartialResponse,
        onToolEvent,
        onStatusUpdate,
        onReasoning,
        onMetadata: setLastMetadata,
      });

      const result: AikaResponse = {
        success: true,
        response: finalResponse,
        metadata: finalMetadata,
        isFallback: finalMetadata.is_fallback === true,
      };

      if (finalMetadata.risk_assessment) {
        const { risk_level } = finalMetadata.risk_assessment;
        onRiskDetected?.(finalMetadata.risk_assessment);

        if (showToasts) {
          if (risk_level === 'critical') {
            toast.error('🚨 Tim profesional kami telah dihubungi untuk membantu Anda.', { duration: 6000 });
          } else if (risk_level === 'high') {
            toast('⚠️ Keselamatanmu penting. Pertimbangkan untuk menghubungi layanan dukungan.', {
              duration: 5000,
              icon: '⚠️',
              style: {
                background: '#FEF3C7',
                color: '#92400E',
                border: '1px solid #FCD34D',
              },
            });
          }
        }
      }

      if (finalMetadata.escalation_triggered && finalMetadata.case_id) {
        onEscalation?.(finalMetadata.case_id);
        if (showToasts) {
          toast.success('✅ Kasusmu telah disampaikan ke konselor profesional.', { duration: 5000 });
        }
      }

      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      setError(errorMessage);

      if (showToasts) {
        toast.error(`Terjadi kesalahan: ${errorMessage}`);
      }

      console.error('Aika API Error:', err);
      return null;
    } finally {
      setLoading(false);
    }
  }, [
    session,
    onAgentActivity,
    onAgentActivityData,
    onEscalation,
    onInterventionPlan,
    onAppointment,
    onPartialResponse,
    onReasoning,
    onRiskDetected,
    onStatusUpdate,
    onToolEvent,
    showToasts,
  ]);

  const getRiskLevelColor = useCallback((riskLevel: string): string => {
    switch (riskLevel) {
      case 'critical':
        return 'text-red-500 bg-red-500/10 border-red-500/30';
      case 'high':
        return 'text-orange-500 bg-orange-500/10 border-orange-500/30';
      case 'moderate':
        return 'text-yellow-500 bg-yellow-500/10 border-yellow-500/30';
      case 'low':
        return 'text-green-500 bg-green-500/10 border-green-500/30';
      default:
        return 'text-gray-500 bg-gray-500/10 border-gray-500/30';
    }
  }, []);

  const getAgentDisplayName = useCallback((agentCode: string): string => {
    return AGENT_NAMES[agentCode] || agentCode;
  }, []);

  return {
    sendMessage,
    loading,
    error,
    lastMetadata,
    getRiskLevelColor,
    getAgentDisplayName,
  };
}
