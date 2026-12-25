import type {
  AikaMetadata,
  AikaRiskAssessment,
  AikaStreamEventPayload,
  ReasoningTrace,
  UseAikaOptions,
} from './types';

const SSE_DATA_PREFIX = 'data: ';
const MAX_BUFFER_SIZE = 2 * 1024 * 1024; // 2 MB

export function buildAikaEndpoint(): string {
  const apiOrigin = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
  return apiOrigin ? `${apiOrigin}/api/v1/aika` : '/api/v1/aika';
}

export function splitSseFrames(buffer: string): { frames: string[]; remainder: string } {
  const chunks = buffer.split('\n\n');
  return {
    frames: chunks.slice(0, -1),
    remainder: chunks[chunks.length - 1] || '',
  };
}

export function parseSseFrame(frame: string): AikaStreamEventPayload | null {
  if (!frame.startsWith(SSE_DATA_PREFIX)) {
    return null;
  }

  const jsonRaw = frame.slice(SSE_DATA_PREFIX.length).trim();
  if (!jsonRaw) {
    return null;
  }

  return JSON.parse(jsonRaw) as AikaStreamEventPayload;
}

export function buildReasoningTrace(event: AikaStreamEventPayload): ReasoningTrace {
  const reasoningData = (event.data || {}) as Record<string, unknown>;

  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    stage: String(reasoningData.stage || 'unknown'),
    summary: String(reasoningData.summary || event.message || 'Reasoning update'),
    sourceNode: String(reasoningData.source_node || 'unknown'),
    timestamp: String(reasoningData.timestamp || new Date().toISOString()),
    intent: typeof reasoningData.intent === 'string' ? reasoningData.intent : undefined,
    confidence: typeof reasoningData.confidence === 'number' ? reasoningData.confidence : undefined,
    needsAgents: typeof reasoningData.needs_agents === 'boolean' ? reasoningData.needs_agents : undefined,
    riskLevel: typeof reasoningData.risk_level === 'string' ? reasoningData.risk_level : undefined,
  };
}

export function buildAikaMetadataFromComplete(
  metadata: Record<string, unknown> | undefined,
  invokedAgents: Set<string>
): AikaMetadata | null {
  if (!metadata) {
    return null;
  }

  return {
    session_id: typeof metadata.session_id === 'string' ? metadata.session_id : '',
    user_role: (metadata.user_role as 'user' | 'admin' | 'counselor' | 'peer_supporter') || 'user',
    intent: typeof metadata.intent === 'string' ? metadata.intent : 'unknown',
    agents_invoked: (metadata.agents_invoked as string[]) || Array.from(invokedAgents),
    actions_taken: (metadata.actions_taken as string[]) || [],
    processing_time_ms: typeof metadata.processing_time_ms === 'number' ? metadata.processing_time_ms : 0,
    risk_assessment: metadata.risk_assessment as AikaRiskAssessment | undefined,
    escalation_triggered: Boolean(metadata.escalation_triggered),
    case_id: metadata.case_id as string | undefined,
    activity_logs: metadata.activity_logs as unknown[] | undefined,
    llm_prompt_id: metadata.llm_prompt_id as string | undefined,
    llm_request_count: metadata.llm_request_count as number | undefined,
    llm_requests_by_model: metadata.llm_requests_by_model as Record<string, number> | undefined,
    tools_used: metadata.tools_used as string[] | undefined,
    is_fallback: Boolean(metadata.is_fallback),
    fallback_type: metadata.fallback_type as 'rate_limit' | 'model_error' | undefined,
    retry_after_ms: typeof metadata.retry_after_ms === 'number' ? metadata.retry_after_ms : 0,
  };
}

interface StreamCallbacks {
  onAgentActivity?: UseAikaOptions['onAgentActivity'];
  onAgentActivityData?: UseAikaOptions['onAgentActivityData'];
  onInterventionPlan?: UseAikaOptions['onInterventionPlan'];
  onAppointment?: UseAikaOptions['onAppointment'];
  onPartialResponse?: UseAikaOptions['onPartialResponse'];
  onToolEvent?: UseAikaOptions['onToolEvent'];
  onStatusUpdate?: UseAikaOptions['onStatusUpdate'];
  onReasoning?: UseAikaOptions['onReasoning'];
  onMetadata?: (metadata: AikaMetadata) => void;
}

export async function consumeAikaStream(
  body: ReadableStream<Uint8Array>,
  callbacks: StreamCallbacks
): Promise<{ finalResponse: string; finalMetadata: AikaMetadata }> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let finalResponse = '';
  let finalMetadata: AikaMetadata | null = null;
  const invokedAgents = new Set<string>();

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const decoded = decoder.decode(value, { stream: true });
    if (buffer.length + decoded.length <= MAX_BUFFER_SIZE) {
      buffer += decoded;
    }

    const { frames, remainder } = splitSseFrames(buffer);
    buffer = remainder;

    for (const frame of frames) {
      try {
        const event = parseSseFrame(frame);
        if (!event) continue;

        switch (event.type) {
          case 'agent': {
            if (!event.agent) break;
            invokedAgents.add(event.agent);
            callbacks.onAgentActivity?.(Array.from(invokedAgents));
            break;
          }
          case 'tool_start':
            if (event.tool) {
              callbacks.onToolEvent?.({
                type: 'tool_start',
                tool: event.tool,
                timestamp: new Date().toISOString(),
              });
            }
            break;
          case 'tool_end':
            if (event.tool) {
              callbacks.onToolEvent?.({
                type: 'tool_end',
                tool: event.tool,
                timestamp: new Date().toISOString(),
              });
            }
            break;
          case 'tool_use':
            callbacks.onToolEvent?.({
              type: 'tool_use',
              tools: event.tools,
              timestamp: new Date().toISOString(),
            });
            break;
          case 'text_chunk':
            if (typeof event.text === 'string') {
              callbacks.onPartialResponse?.(event.text);
            }
            break;
          case 'status':
            if (typeof event.message === 'string') {
              callbacks.onStatusUpdate?.(event.message);
            }
            break;
          case 'thinking':
            if (typeof event.message === 'string') {
              callbacks.onStatusUpdate?.(`Thinking: ${event.message}`);
            }
            break;
          case 'reasoning': {
            const trace = buildReasoningTrace(event);
            callbacks.onReasoning?.(trace);
            callbacks.onStatusUpdate?.(`Reasoning: ${trace.summary}`);
            break;
          }
          case 'agent_activity':
            if (event.data) callbacks.onAgentActivityData?.(event.data);
            break;
          case 'intervention_plan':
            if (event.data) callbacks.onInterventionPlan?.(event.data);
            break;
          case 'appointment':
            if (event.data) callbacks.onAppointment?.(event.data);
            break;
          case 'complete': {
            finalResponse = event.response || finalResponse;
            const mapped = buildAikaMetadataFromComplete(event.metadata, invokedAgents);
            if (mapped) {
              finalMetadata = mapped;
              callbacks.onMetadata?.(mapped);
            }
            break;
          }
          case 'error':
            throw new Error(event.message || event.error || 'Unknown error');
        }
      } catch (parseOrEventError) {
        if (parseOrEventError instanceof SyntaxError) {
          console.error('Error parsing SSE frame:', parseOrEventError, 'Raw frame:', frame);
        } else {
          throw parseOrEventError;
        }
      }
    }
  }

  if (!finalMetadata) {
    throw new Error('Incomplete response from Aika');
  }

  return { finalResponse, finalMetadata };
}
