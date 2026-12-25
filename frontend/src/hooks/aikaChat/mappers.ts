import type { Appointment, InterventionPlan, Message } from '@/types/chat';

export function mapInterventionPlan(payload: Record<string, unknown>): InterventionPlan | null {
  const rawSteps = Array.isArray(payload.plan_steps) ? payload.plan_steps : [];
  const rawResources = Array.isArray(payload.resource_cards) ? payload.resource_cards : [];

  const planSteps = rawSteps
    .map((step, index) => {
      if (!step || typeof step !== 'object') {
        return null;
      }

      const obj = step as Record<string, unknown>;
      const label =
        (typeof obj.label === 'string' && obj.label.trim()) ||
        (typeof obj.title === 'string' && obj.title.trim()) ||
        (typeof obj.description === 'string' && obj.description.trim()) ||
        '';

      if (!label) {
        return null;
      }

      return {
        id: typeof obj.id === 'string' && obj.id.trim() ? obj.id : `step-${index + 1}`,
        label,
        duration_min: typeof obj.duration_min === 'number' ? obj.duration_min : undefined,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const resourceCards = rawResources
    .map((resource, index) => {
      if (!resource || typeof resource !== 'object') {
        return null;
      }

      const obj = resource as Record<string, unknown>;
      const title = typeof obj.title === 'string' ? obj.title : '';
      const summary =
        typeof obj.summary === 'string'
          ? obj.summary
          : typeof obj.description === 'string'
            ? obj.description
            : '';

      if (!title || !summary) {
        return null;
      }

      return {
        resource_id:
          typeof obj.resource_id === 'string' && obj.resource_id.trim()
            ? obj.resource_id
            : `resource-${index + 1}`,
        title,
        summary,
        url: typeof obj.url === 'string' ? obj.url : undefined,
        resource_type:
          typeof obj.resource_type === 'string'
            ? (obj.resource_type as 'link' | 'activity' | 'video' | 'article')
            : undefined,
        activity_id: typeof obj.activity_id === 'string' ? obj.activity_id : undefined,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  if (planSteps.length === 0 && resourceCards.length === 0) {
    return null;
  }

  return {
    plan_steps: planSteps,
    resource_cards: resourceCards,
    next_check_in: typeof payload.next_check_in === 'string' ? payload.next_check_in : undefined,
    intervention_reason:
      typeof payload.intervention_reason === 'string' ? payload.intervention_reason : undefined,
  };
}

export function mapAppointment(payload: Record<string, unknown>): Appointment | null {
  if (typeof payload.id !== 'number' || typeof payload.appointment_datetime !== 'string') {
    return null;
  }

  const counselor = payload.counselor;
  const appointmentType = payload.appointment_type;

  return {
    id: payload.id,
    student_id: typeof payload.student_id === 'number' ? payload.student_id : 0,
    counselor_id: typeof payload.counselor_id === 'number' ? payload.counselor_id : 0,
    appointment_datetime: payload.appointment_datetime,
    appointment_type_id:
      typeof payload.appointment_type_id === 'number' ? payload.appointment_type_id : 0,
    status: (typeof payload.status === 'string' ? payload.status : 'scheduled') as Appointment['status'],
    notes: typeof payload.notes === 'string' ? payload.notes : undefined,
    location: typeof payload.location === 'string' ? payload.location : undefined,
    counselor:
      counselor && typeof counselor === 'object'
        ? {
            id:
              typeof (counselor as Record<string, unknown>).id === 'number'
                ? ((counselor as Record<string, unknown>).id as number)
                : 0,
            full_name:
              typeof (counselor as Record<string, unknown>).full_name === 'string'
                ? ((counselor as Record<string, unknown>).full_name as string)
                : 'Psikolog',
            specialization: Array.isArray((counselor as Record<string, unknown>).specialization)
              ? ((counselor as Record<string, unknown>).specialization as string[])
              : undefined,
            languages: Array.isArray((counselor as Record<string, unknown>).languages)
              ? ((counselor as Record<string, unknown>).languages as string[])
              : undefined,
          }
        : undefined,
    appointment_type:
      appointmentType && typeof appointmentType === 'object'
        ? {
            id:
              typeof (appointmentType as Record<string, unknown>).id === 'number'
                ? ((appointmentType as Record<string, unknown>).id as number)
                : 0,
            name:
              typeof (appointmentType as Record<string, unknown>).name === 'string'
                ? ((appointmentType as Record<string, unknown>).name as string)
                : 'Konseling',
            description:
              typeof (appointmentType as Record<string, unknown>).description === 'string'
                ? ((appointmentType as Record<string, unknown>).description as string)
                : undefined,
          }
        : undefined,
  };
}

export function mapAgentActivity(payload: Record<string, unknown>): Message['agentActivity'] {
  return {
    execution_path: Array.isArray(payload.execution_path)
      ? (payload.execution_path as string[])
      : [],
    agents_invoked: Array.isArray(payload.agents_invoked)
      ? (payload.agents_invoked as string[])
      : [],
    intent: typeof payload.intent === 'string' ? payload.intent : 'unknown',
    intent_confidence: typeof payload.intent_confidence === 'number' ? payload.intent_confidence : 0,
    needs_agents: Boolean(payload.needs_agents),
    agent_reasoning: typeof payload.agent_reasoning === 'string' ? payload.agent_reasoning : '',
    response_source: typeof payload.response_source === 'string' ? payload.response_source : 'unknown',
    processing_time_ms:
      typeof payload.processing_time_ms === 'number' ? payload.processing_time_ms : 0,
    risk_level: typeof payload.risk_level === 'string' ? payload.risk_level : undefined,
    risk_score: typeof payload.risk_score === 'number' ? payload.risk_score : undefined,
  };
}
