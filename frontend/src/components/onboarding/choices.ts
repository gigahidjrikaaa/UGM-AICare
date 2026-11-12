// Shared shape of the wizard's consent choices (mirrors the backend
// OnboardingCompleteRequest in backend/app/routes/onboarding.py).
export interface OnboardingChoices {
  consent_ai_memory: boolean;
  consent_proactive_chat: boolean;
  consent_peer_support: boolean;
  consent_research: boolean;
  consent_data_sharing: boolean;
  allow_email_checkins: boolean;
}

export const DEFAULT_ONBOARDING_CHOICES: OnboardingChoices = {
  consent_ai_memory: false,
  consent_proactive_chat: false,
  consent_peer_support: false,
  consent_research: false,
  consent_data_sharing: false,
  allow_email_checkins: false,
};
