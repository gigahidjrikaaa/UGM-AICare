export interface InterventionPlanStep {
  title: string;
  description: string;
  completed: boolean;
}

export interface InterventionResourceCard {
  title: string;
  url: string;
  description: string;
}

export interface InterventionPlan {
  id: number;
  user_id: number;
  user_name: string;
  user_email: string;
  plan_title: string;
  risk_level: number;
  status: string;
  total_steps: number;
  completed_steps: number;
  created_at: string;
  updated_at: string;
  plan_data: {
    plan_steps: InterventionPlanStep[];
    resource_cards: InterventionResourceCard[];
  };
}

export interface InterventionExecution {
  id: number;
  campaign_id: number;
  user_id: number;
  status: string;
  scheduled_at: string;
  executed_at: string | null;
  delivery_method: string | null;
  notes: string | null;
  engagement_score: number | null;
  is_manual: boolean;
  user_name: string | null;
  user_email: string | null;
  campaign_title: string | null;
  priority: string | null;
  plan_preview: Record<string, unknown> | null;
}
