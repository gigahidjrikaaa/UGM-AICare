// Wellbeing trajectory API — per-point risk/screening series plus the
// aggregate direction from the early-warning engine.
// Backend: app/services/screening_trajectory_service.py build_trajectory_series,
// served by GET /screening/trajectory (student) and
// GET /counselor/patients/{user_hash}/trajectory (counselor).
import apiClient from "./api";

export interface TrajectoryPoint {
  date: string;
  /** 0-4 scale: conversation risk level or 4 * total/max of a formal instrument. */
  value: number;
  kind: "conversation_risk" | "formal_screening";
  label: string;
  severity_band?: string | null;
  instrument?: string | null;
}

export interface TrajectoryAggregate {
  direction: "improving" | "stable" | "worsening" | "insufficient";
  delta: number;
  slope_per_week: number;
  n: number;
}

export interface TrajectoryData {
  points: TrajectoryPoint[];
  trajectory: TrajectoryAggregate;
}

export async function fetchMyTrajectory(days = 90): Promise<TrajectoryData> {
  const response = await apiClient.get<TrajectoryData>("/screening/trajectory", {
    params: { days },
  });
  return response.data;
}

export async function fetchPatientTrajectory(
  userHash: string,
  days = 90
): Promise<TrajectoryData> {
  const response = await apiClient.get<TrajectoryData>(
    `/counselor/patients/${userHash}/trajectory`,
    { params: { days } }
  );
  return response.data;
}
