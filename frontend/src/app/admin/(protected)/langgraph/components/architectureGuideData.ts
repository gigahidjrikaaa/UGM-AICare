export interface CaseScenario {
  id: string;
  emoji: string;
  title: string;
  trigger: string;
  triggerColor: string;
  borderColor: string;
  bgColor: string;
  badgeColor: string;
  example: string;
  steps: Array<{
    node: string;
    detail: string;
    color: string;
  }>;
  agentsFired: string[];
  agentsSilent: string[];
  note?: string;
}

export const CASE_SCENARIOS: CaseScenario[] = [
  {
    id: 'direct',
    emoji: '💬',
    title: 'Casual Chat / Greeting',
    trigger: 'risk = none · needs_agents = false',
    triggerColor: 'text-slate-400',
    borderColor: 'border-slate-500/20',
    bgColor: 'bg-slate-500/5',
    badgeColor: 'bg-slate-700 text-slate-300',
    example: '"Halo Aika! Gimana kabarmu?"',
    steps: [
      {
        node: 'Aika Decision',
        detail: 'intent = casual_chat · next_step = none',
        color: 'bg-blue-500/20 text-blue-300',
      },
      {
        node: 'END (direct)',
        detail: 'aika_direct_response set in decision node — no agents invoked',
        color: 'bg-slate-500/20 text-slate-300',
      },
    ],
    agentsFired: [],
    agentsSilent: ['TCA', 'CMA', 'IA', 'STA'],
  },
  {
    id: 'moderate',
    emoji: '🟡',
    title: 'Moderate Distress',
    trigger: 'risk = moderate · next_step = tca',
    triggerColor: 'text-yellow-400',
    borderColor: 'border-yellow-500/20',
    bgColor: 'bg-yellow-500/5',
    badgeColor: 'bg-yellow-900/40 text-yellow-300',
    example: '"Aku merasa overwhelmed banget akhir-akhir ini, susah fokus."',
    steps: [
      {
        node: 'Aika Decision',
        detail: 'intent = emotional_support · immediate_risk = moderate',
        color: 'bg-blue-500/20 text-blue-300',
      },
      {
        node: 'TCA (execute_sca)',
        detail: 'CBT-informed coping plan generated for moderate risk',
        color: 'bg-yellow-500/20 text-yellow-300',
      },
      {
        node: 'Synthesize',
        detail: 'Final empathetic response assembled from TCA output',
        color: 'bg-blue-500/20 text-blue-300',
      },
    ],
    agentsFired: ['TCA'],
    agentsSilent: ['CMA', 'IA', 'STA'],
  },
  {
    id: 'crisis',
    emoji: '🔴',
    title: 'High / Critical Crisis',
    trigger: 'risk = high | critical · parallel_crisis fan-out',
    triggerColor: 'text-red-400',
    borderColor: 'border-red-500/30',
    bgColor: 'bg-red-500/5',
    badgeColor: 'bg-red-900/40 text-red-300',
    example: '"Aku udah gak kuat lagi, pengen menyakiti diriku sendiri…"',
    steps: [
      {
        node: 'Aika Decision',
        detail: 'immediate_risk = high · holding message set instantly for user',
        color: 'bg-blue-500/20 text-blue-300',
      },
      {
        node: 'Parallel Crisis',
        detail: 'asyncio.gather → TCA ∥ CMA run concurrently (max latency, not sum)',
        color: 'bg-red-500/20 text-red-300',
      },
      {
        node: 'TCA (parallel)',
        detail: 'CBT crisis plan + immediate coping strategies',
        color: 'bg-yellow-500/20 text-yellow-300',
      },
      {
        node: 'CMA (parallel)',
        detail: 'Case created, counselor auto-assigned, SLA clock started',
        color: 'bg-orange-500/20 text-orange-300',
      },
      {
        node: 'Synthesize',
        detail: 'Merges TCA + CMA outputs into a single crisis-aware response',
        color: 'bg-blue-500/20 text-blue-300',
      },
    ],
    agentsFired: ['TCA', 'CMA'],
    agentsSilent: ['IA', 'STA'],
  },
  {
    id: 'analytics',
    emoji: '📊',
    title: 'Analytics Query (Admin / Counselor)',
    trigger: 'intent = analytics_query · role = admin | counselor',
    triggerColor: 'text-purple-400',
    borderColor: 'border-purple-500/20',
    bgColor: 'bg-purple-500/5',
    badgeColor: 'bg-purple-900/40 text-purple-300',
    example: '"Topik apa yang paling sering muncul minggu ini?"',
    steps: [
      {
        node: 'Aika Decision',
        detail: 'intent = analytics_query · next_step = ia',
        color: 'bg-blue-500/20 text-blue-300',
      },
      {
        node: 'IA (execute_ia)',
        detail: 'k-anonymity (k≥5) + differential privacy applied to aggregate query',
        color: 'bg-purple-500/20 text-purple-300',
      },
      {
        node: 'Synthesize',
        detail: 'Privacy-preserving trend report formatted for counselor dashboard',
        color: 'bg-blue-500/20 text-blue-300',
      },
    ],
    agentsFired: ['IA'],
    agentsSilent: ['TCA', 'CMA', 'STA'],
  },
  {
    id: 'sta_bg',
    emoji: '🔍',
    title: 'Post-Conversation Screening',
    trigger: 'conversation_ended = true · background task (NOT a graph node)',
    triggerColor: 'text-indigo-400',
    borderColor: 'border-indigo-500/20',
    bgColor: 'bg-indigo-500/5',
    badgeColor: 'bg-indigo-900/40 text-indigo-300',
    example: '"sampai jumpa" / 5 minutes of inactivity / explicit session end',
    steps: [
      {
        node: 'Aika Decision',
        detail: 'conversation_ended flag set; asyncio.create_task fires background job',
        color: 'bg-blue-500/20 text-blue-300',
      },
      {
        node: 'STA Background',
        detail: 'Analyzes full conversation history — PHQ-9, GAD-7, DASS-21 extraction',
        color: 'bg-indigo-500/20 text-indigo-300',
      },
      {
        node: 'DB Persist',
        detail: 'ConversationRiskAssessment upserted; screening profile updated',
        color: 'bg-slate-500/20 text-slate-300',
      },
    ],
    agentsFired: ['STA (background)'],
    agentsSilent: ['TCA', 'CMA', 'IA'],
    note: 'STA runs asynchronously and does not block or modify the user-facing response path.',
  },
];

export const AGENT_BDI = [
  {
    id: 'aika',
    name: 'AIKA Meta-Agent',
    role: 'Unified Orchestrator',
    icon: '🤖',
    bdi: {
      belief:
        'User intent, role (student/counselor/admin), current risk level, conversation history, screening profile.',
      desire:
        'Route each message to the correct agent path with minimal latency; ensure safety is never bypassed.',
      intention:
        'Run Gemini decision call → evaluate conditional edge → invoke zero, one, or two sub-agents in parallel.',
    },
    description:
      'The entry point for all messages. Aika runs a single Gemini JSON decision call, evaluates the routing condition, and dispatches downstream. For direct responses it uses a ReAct tool loop.',
  },
  {
    id: 'tca',
    name: 'Therapeutic Coach Agent (TCA)',
    role: 'Support Provider',
    icon: '🧠',
    bdi: {
      belief:
        'User is experiencing distress at moderate severity; crisis keywords absent or mild.',
      desire:
        'Alleviate distress through cognitive restructuring without over-escalating.',
      intention:
        'Generate a personalized CBT-informed intervention plan with actionable coping steps.',
    },
    description:
      'Invoked for moderate risk or structured support requests. Also runs as one branch of the parallel_crisis fan-out for high/critical cases.',
  },
  {
    id: 'cma',
    name: 'Case Management Agent (CMA)',
    role: 'Crisis Escalation',
    icon: '📋',
    bdi: {
      belief:
        'Risk level is high or critical; situation exceeds automated support capability.',
      desire: 'Connect the user with a human counselor within SLA bounds.',
      intention:
        'Create a formal case, auto-assign the best-available counselor, start SLA monitoring.',
    },
    description:
      'Only fires via the parallel_crisis node. Never invoked for moderate risk or analytics. Runs concurrently with TCA during high/critical events.',
  },
  {
    id: 'ia',
    name: 'Insights Agent (IA)',
    role: 'Privacy Analytics',
    icon: '📊',
    bdi: {
      belief:
        'Requester is admin or counselor with a well-formed analytics intent.',
      desire:
        'Surface population-level trends without exposing any individual record.',
      intention:
        'Execute aggregate DB query, apply k-anonymity (k≥5), interpret with Gemini, return anonymized report.',
    },
    description:
      'Invoked exclusively for analytics queries from privileged roles. Never fires for student messages.',
  },
  {
    id: 'sta',
    name: 'Safety Triage Agent (STA)',
    role: 'Background Analyst',
    icon: '🔍',
    bdi: {
      belief:
        'A conversation has ended; its full arc may reveal longitudinal risk patterns not visible in a single message.',
      desire:
        'Maintain an up-to-date clinical screening profile without interrupting the live response path.',
      intention:
        'Analyze the full conversation history for PHQ-9, GAD-7, DASS-21 signals; persist the assessment.',
    },
    description:
      'STA is NOT a live graph node. It runs as a fire-and-forget asyncio background task triggered at conversation end, or manually via the trigger_conversation_analysis tool available to counselors and admins.',
  },
] as const;

export const BDI_COLUMNS = [
  {
    titleClass: 'text-blue-400',
    dotClass: 'bg-blue-400',
    icon: '🧠',
    title: 'Beliefs (Information)',
    sub: "The agent's knowledge about the world and current state.",
    items: [
      'User Profile & Screening History',
      'Current Conversation Context',
      'Clinical Guidelines (JUKNIS UGM)',
    ],
  },
  {
    titleClass: 'text-pink-400',
    dotClass: 'bg-pink-400',
    icon: '❤️',
    title: 'Desires (Objectives)',
    sub: 'The goals the agent wants to accomplish based on its beliefs.',
    items: [
      'Ensure User Safety (Priority #1)',
      'Provide Empathetic Support',
      'Maintain Data Privacy (k-anonymity)',
    ],
  },
  {
    titleClass: 'text-yellow-400',
    dotClass: 'bg-yellow-400',
    icon: '⚡',
    title: 'Intentions (Actions)',
    sub: 'The specific actions the agent has committed to executing.',
    items: [
      'Route via should_invoke_agents()',
      'Fan-out parallel_crisis (TCA ∥ CMA)',
      'Trigger background STA analysis',
    ],
  },
] as const;

export const THEORY_ITEMS = [
  {
    tag: 'AikaOrchestratorState',
    badgeClass: 'bg-blue-500/20 text-blue-400',
    title: 'The Environment',
    body: 'TypedDict holding shared state (Beliefs) visible to all nodes — risk level, intent, agent outputs, screening profile.',
  },
  {
    tag: 'Nodes',
    badgeClass: 'bg-purple-500/20 text-purple-400',
    title: 'The Agents',
    body: 'Async functions that process state. Each node may call Gemini, a DB, or an external subgraph.',
  },
  {
    tag: 'Conditional Edges',
    badgeClass: 'bg-yellow-500/20 text-yellow-400',
    title: 'Control Flow',
    body: 'should_invoke_agents() maps risk level to the correct path: parallel_crisis, TCA, IA, or END.',
  },
  {
    tag: 'asyncio.gather',
    badgeClass: 'bg-red-500/20 text-red-400',
    title: 'Parallelism',
    body: 'parallel_crisis_node() runs TCA and CMA concurrently. Latency = max(TCA, CMA) instead of their sum.',
  },
] as const;

export const ORCHESTRATOR_CODE_SNIPPET = `# AikaOrchestratorState (LangGraph TypedDict)
class AikaOrchestratorState(TypedDict):
    message: str
    immediate_risk_level: str   # none/low/moderate/high/critical
    needs_agents: bool
    next_step: str
    final_response: str
    # ... screening profile, tool_calls, etc.

workflow = StateGraph(AikaOrchestratorState)

# Graph Nodes
workflow.add_node("aika_decision",   aika_decision_node)
workflow.add_node("parallel_crisis", parallel_crisis_node)  # TCA ∥ CMA
workflow.add_node("execute_sca",     execute_sca_subgraph)  # TCA only
workflow.add_node("execute_ia",      execute_ia_subgraph)   # IA
workflow.add_node("synthesize",      synthesize_final_response)

# Single conditional edge from Aika
workflow.add_conditional_edges(
    "aika_decision",
    should_invoke_agents,
    {
        "invoke_crisis_parallel": "parallel_crisis",
        "invoke_tca":             "execute_sca",
        "invoke_ia":              "execute_ia",
        "end":                     END,
    }
)

# Direct edges — no further branching after this
workflow.add_edge("execute_sca",     "synthesize")
workflow.add_edge("parallel_crisis", "synthesize")
workflow.add_edge("execute_ia",      "synthesize")
workflow.add_edge("synthesize",       END)

# STA is NOT a node — it's a background task:
# asyncio.create_task(trigger_sta_conversation_analysis_background(...))
# fired inside aika_decision_node on conversation_ended=True`;
