// Onboarding & consent wizard API.
// Backend: app/routes/onboarding.py (GET /onboarding/status, POST /onboarding/complete).
// Detection is ledger-based: a user needs onboarding until a UserConsentLedger
// row with consent_method="onboarding" exists for them.
import apiClient from "./api";

export interface OnboardingConsentCurrent {
  consent_ai_memory: boolean;
  consent_proactive_chat: boolean;
  consent_peer_support: boolean;
  consent_research: boolean;
  consent_data_sharing: boolean;
  allow_email_checkins: boolean;
}

export interface OnboardingStatus {
  needs_onboarding: boolean;
  current: OnboardingConsentCurrent;
}

export interface OnboardingCompletePayload {
  consent_ai_memory: boolean;
  consent_proactive_chat: boolean;
  consent_peer_support: boolean;
  consent_research: boolean;
  consent_data_sharing: boolean;
  allow_email_checkins: boolean;
}

export async function getOnboardingStatus(): Promise<OnboardingStatus> {
  const response = await apiClient.get<OnboardingStatus>("/onboarding/status");
  return response.data;
}

export async function completeOnboarding(
  payload: OnboardingCompletePayload
): Promise<OnboardingStatus> {
  const response = await apiClient.post<
    { message: string; current: OnboardingConsentCurrent }
  >("/onboarding/complete", payload);
  return { needs_onboarding: false, current: response.data.current };
}
