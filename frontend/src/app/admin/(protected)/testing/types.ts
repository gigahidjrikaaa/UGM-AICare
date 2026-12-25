export type TabKey = 'core' | 'chat' | 'research' | 'autopilot' | 'logs';

export type TerminalEntry = {
  id: string;
  time: string;
  level: 'info' | 'success' | 'error';
  message: string;
};

export type AutopilotScenario =
  | 'attestation_pipeline'
  | 'case_management'
  | 'mixed_operations';

export type AutopilotActionType =
  | 'publish_attestation'
  | 'mint_badge'
  | 'create_checkin'
  | 'create_case';

export type AutopilotRisk = 'none' | 'low' | 'moderate' | 'high' | 'critical';

export type TestUser = {
  id: number;
  email: string;
  name: string;
  role: string;
};

export const SCENARIO_PRESETS: Record<
  AutopilotScenario,
  {
    label: string;
    description: string;
    actionAType: AutopilotActionType;
    actionARisk: AutopilotRisk;
    actionBType: AutopilotActionType;
    actionBRisk: AutopilotRisk;
  }
> = {
  attestation_pipeline: {
    label: 'Attestation Pipeline',
    description:
      'Simulates attestation publishing with one auto-allowed action and one approval-gated action.',
    actionAType: 'publish_attestation',
    actionARisk: 'low',
    actionBType: 'publish_attestation',
    actionBRisk: 'high',
  },
  case_management: {
    label: 'Case Management',
    description:
      'Simulates urgent case creation plus high-risk follow-up check-in requiring governance review.',
    actionAType: 'create_case',
    actionARisk: 'high',
    actionBType: 'create_checkin',
    actionBRisk: 'high',
  },
  mixed_operations: {
    label: 'Mixed Operations',
    description:
      'Simulates badge minting and attestation publishing in one replay run.',
    actionAType: 'mint_badge',
    actionARisk: 'low',
    actionBType: 'publish_attestation',
    actionBRisk: 'moderate',
  },
};

export function nowTime(): string {
  return new Date().toLocaleTimeString();
}

export function stringify(value: unknown): string {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

export function parseTestUsers(raw: Array<Record<string, unknown>>): TestUser[] {
  return raw
    .map((item) => ({
      id: Number(item.id),
      email: String(item.email ?? ''),
      name: String(item.name ?? ''),
      role: String(item.role ?? 'user'),
    }))
    .filter(
      (item) =>
        Number.isFinite(item.id) && item.id > 0 && item.email.length > 0,
    );
}
