import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import TrajectoryCard from "./TrajectoryCard";
import type { TrajectoryData } from "@/services/trajectoryApi";

const fetchMyTrajectoryMock = vi.fn<(days?: number) => Promise<TrajectoryData>>();

vi.mock("@/services/trajectoryApi", () => ({
  fetchMyTrajectory: (days?: number) => fetchMyTrajectoryMock(days),
}));

describe("TrajectoryCard", () => {
  beforeEach(() => {
    fetchMyTrajectoryMock.mockReset();
  });

  it("renders loading state before trajectory data resolves", () => {
    fetchMyTrajectoryMock.mockReturnValue(new Promise(() => {}));

    render(<TrajectoryCard />);

    expect(
      screen.getByRole("heading", { name: "Perjalanan kondisimu" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Memuat…")).toBeInTheDocument();
    expect(fetchMyTrajectoryMock).toHaveBeenCalledWith(90);
  });

  it("renders empty state when no trajectory points exist", async () => {
    fetchMyTrajectoryMock.mockResolvedValue({
      points: [],
      trajectory: {
        direction: "insufficient",
        delta: 0,
        slope_per_week: 0,
        n: 0,
      },
    });

    render(<TrajectoryCard />);

    await waitFor(() => {
      expect(
        screen.getByText(/Belum ada data untuk digrafikkan/i),
      ).toBeInTheDocument();
    });
    expect(screen.getByText("Belum cukup data")).toBeInTheDocument();
  });

  it("renders populated trajectory summary chip, legend, and chart container", async () => {
    fetchMyTrajectoryMock.mockResolvedValue({
      points: [
        {
          date: "2026-10-01T10:00:00Z",
          value: 2.5,
          kind: "conversation_risk",
          label: "Risiko sedang",
        },
        {
          date: "2026-10-08T10:00:00Z",
          value: 2.0,
          kind: "formal_screening",
          label: "PHQ-9",
          instrument: "phq9",
        },
        {
          date: "2026-10-15T10:00:00Z",
          value: 1.5,
          kind: "conversation_risk",
          label: "Risiko ringan",
        },
        {
          date: "2026-10-22T10:00:00Z",
          value: 1.0,
          kind: "formal_screening",
          label: "PHQ-9",
          instrument: "phq9",
        },
      ],
      trajectory: {
        direction: "improving",
        delta: -1.5,
        slope_per_week: -0.5,
        n: 4,
      },
    });

    const { container } = render(<TrajectoryCard />);

    await waitFor(() => {
      expect(screen.getByText("Membaik")).toBeInTheDocument();
    });
    expect(screen.getByText("Risiko percakapan")).toBeInTheDocument();
    expect(screen.getByText("Instrumen formal")).toBeInTheDocument();
    expect(
      screen.queryByText(/Minimal 4 titik data/i),
    ).not.toBeInTheDocument();
    expect(container.querySelector(".recharts-responsive-container")).toBeInTheDocument();
  });
});
