import type { SanctuaryTone } from "@/components/ui/SanctuaryPrimitives";

export interface DsrStage {
  stage: string;
  title: string;
  description: string;
  tone: Extract<SanctuaryTone, "mist" | "sage" | "gold" | "terracotta">;
}

export const DSR_STAGES: DsrStage[] = [
  {
    stage: "1",
    title: "Problem Identification",
    description:
      "Reactive mental health services, under-resourced staff, and limited data visibility at UGM.",
    tone: "terracotta",
  },
  {
    stage: "2",
    title: "Solution Objectives",
    description:
      "Build the AI Safety Agent Suite for proactive crisis detection, structured support, and privacy-preserving insights.",
    tone: "gold",
  },
  {
    stage: "3",
    title: "Design & Development",
    description:
      "LangGraph-orchestrated agents with CBT-informed coaching and differential privacy analytics.",
    tone: "mist",
  },
  {
    stage: "4",
    title: "Demonstration",
    description:
      "Pilot deployment with UGM students, evaluation of intervention strategies, and usability studies.",
    tone: "sage",
  },
  {
    stage: "5",
    title: "Evaluation",
    description:
      "Measure sensitivity and specificity of crisis detection, orchestration reliability, and coaching quality.",
    tone: "mist",
  },
  {
    stage: "6",
    title: "Communication",
    description:
      "Publish findings, open-source the code, and present at peer-reviewed venues.",
    tone: "gold",
  },
];

export interface ResearchQuestion {
  id: string;
  question: string;
  hypothesis: string;
  methods: string[];
}

export const RESEARCH_QUESTIONS: ResearchQuestion[] = [
  {
    id: "RQ1",
    question:
      "What is the sensitivity and specificity of AI-powered crisis detection in a university setting?",
    hypothesis:
      "The Safety Triage Agent can detect crisis indicators with >90% sensitivity while maintaining low false-positive rates.",
    methods: [
      "Ground truth labeling by licensed counselors",
      "ROC curve analysis",
      "Comparison with baseline keyword detection",
    ],
  },
  {
    id: "RQ2",
    question:
      "How reliable is LangGraph-based agent orchestration for mental health workflows?",
    hypothesis:
      "Multi-agent orchestration improves response appropriateness compared to single-agent systems.",
    methods: [
      "Workflow success rate tracking",
      "Inter-agent coordination metrics",
      "Escalation timing analysis",
    ],
  },
  {
    id: "RQ3",
    question:
      "Does CBT-informed coaching improve student mental health outcomes?",
    hypothesis:
      "Students receiving structured CBT interventions show measurable improvements in PAD-derived affective indicators over 4 weeks.",
    methods: [
      "Pre/post PHQ-9 and GAD-7 assessments",
      "Longitudinal PAD signal tracking",
      "Control group comparison",
    ],
  },
  {
    id: "RQ4",
    question:
      "Can differential privacy provide actionable insights while protecting individual privacy?",
    hypothesis:
      "ε-δ differential privacy (ε=0.1) maintains k≥5 anonymity while surfacing statistically significant trends.",
    methods: [
      "Privacy budget analysis",
      "Re-identification attack simulations",
      "Information utility metrics",
    ],
  },
];

export const IRB_ITEMS = [
  "Informed consent protocols",
  "Risk mitigation strategies",
  "Data protection measures",
  "Vulnerable population safeguards",
];

export const CLINICAL_OVERSIGHT_ITEMS = [
  "Weekly case review meetings",
  "Intervention quality scoring",
  "Crisis escalation audits",
  "Professional approval logging",
];

export const HARM_MITIGATION_LEFT = [
  "Immediate human escalation for crisis cases",
  "24/7 emergency hotline availability",
  "Opt-out mechanisms at any stage",
];

export const HARM_MITIGATION_RIGHT = [
  "Regular safety audits by external reviewers",
  "Student advisory board feedback",
  "Continuous monitoring of adverse events",
];

export const OPEN_SOURCE_COMPONENTS = [
  "Safety Agent Suite",
  "LangGraph Orchestration",
  "Differential Privacy Tools",
  "CBT Module Framework",
];
