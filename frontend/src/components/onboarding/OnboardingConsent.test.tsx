import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import ConsentSwitch from "@/components/ui/ConsentSwitch";
import OnboardingPrivacyStep from "./OnboardingPrivacyStep";
import OnboardingSupportStep from "./OnboardingSupportStep";
import { DEFAULT_ONBOARDING_CHOICES } from "./choices";

describe("ConsentSwitch", () => {
  it("renders with role=switch and accurate aria-checked state", () => {
    const { rerender } = render(
      <ConsentSwitch
        checked={false}
        onChange={vi.fn()}
        label="Izinkan pengingat"
        description="Deskripsi singkat"
      />,
    );

    const toggle = screen.getByRole("switch", { name: "Izinkan pengingat" });
    expect(toggle).toHaveAttribute("aria-checked", "false");
    expect(screen.getByText("Deskripsi singkat")).toBeInTheDocument();

    rerender(
      <ConsentSwitch
        checked={true}
        onChange={vi.fn()}
        label="Izinkan pengingat"
        description="Deskripsi singkat"
      />,
    );

    expect(toggle).toHaveAttribute("aria-checked", "true");
  });

  it("toggles via click and Space keyboard interaction", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    const { rerender } = render(
      <ConsentSwitch
        checked={false}
        onChange={onChange}
        label="Konteks pribadi"
      />,
    );

    const toggle = screen.getByRole("switch", { name: "Konteks pribadi" });
    await user.click(toggle);
    expect(onChange).toHaveBeenCalledWith(true);

    onChange.mockClear();
    toggle.focus();
    await user.keyboard(" ");
    expect(onChange).toHaveBeenCalledWith(true);

    onChange.mockClear();
    rerender(
      <ConsentSwitch
        checked={true}
        onChange={onChange}
        label="Konteks pribadi"
      />,
    );
    toggle.focus();
    await user.keyboard(" ");
    expect(onChange).toHaveBeenCalledWith(false);
  });

  it("does not invoke onChange when disabled", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <ConsentSwitch
        checked={false}
        onChange={onChange}
        label="Dinonaktifkan"
        disabled
      />,
    );

    const toggle = screen.getByRole("switch", { name: "Dinonaktifkan" });
    expect(toggle).toBeDisabled();
    await user.click(toggle);
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("OnboardingPrivacyStep", () => {
  it("renders heading, privacy switches, and calls toggle and navigation handlers", async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();
    const onNext = vi.fn();
    const onBack = vi.fn();

    render(
      <OnboardingPrivacyStep
        choices={DEFAULT_ONBOARDING_CHOICES}
        onToggle={onToggle}
        onNext={onNext}
        onBack={onBack}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Privasi & data kamu" }),
    ).toBeInTheDocument();

    const aiMemorySwitch = screen.getByRole("switch", {
      name: "Izinkan Aika mengingat konteks pribadi",
    });
    const researchSwitch = screen.getByRole("switch", {
      name: "Ikut mendukung penelitian pengembangan platform",
    });
    const dataSharingSwitch = screen.getByRole("switch", {
      name: "Berbagi data anonim dengan tim riset UGM",
    });

    expect(aiMemorySwitch).toHaveAttribute("aria-checked", "false");
    expect(researchSwitch).toHaveAttribute("aria-checked", "false");
    expect(dataSharingSwitch).toHaveAttribute("aria-checked", "false");

    await user.click(aiMemorySwitch);
    expect(onToggle).toHaveBeenCalledWith("consent_ai_memory", true);

    await user.click(researchSwitch);
    expect(onToggle).toHaveBeenCalledWith("consent_research", true);

    await user.click(dataSharingSwitch);
    expect(onToggle).toHaveBeenCalledWith("consent_data_sharing", true);

    await user.click(screen.getByRole("button", { name: /Kembali/i }));
    expect(onBack).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: /Lanjut/i }));
    expect(onNext).toHaveBeenCalledTimes(1);
  });
});

describe("OnboardingSupportStep", () => {
  it("renders heading, support switches, and calls toggle and navigation handlers", async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();
    const onNext = vi.fn();
    const onBack = vi.fn();

    render(
      <OnboardingSupportStep
        choices={{
          ...DEFAULT_ONBOARDING_CHOICES,
          consent_proactive_chat: true,
        }}
        onToggle={onToggle}
        onNext={onNext}
        onBack={onBack}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Dukungan & notifikasi" }),
    ).toBeInTheDocument();

    const proactiveSwitch = screen.getByRole("switch", {
      name: "Izinkan Aika mengobrol duluan",
    });
    const emailSwitch = screen.getByRole("switch", {
      name: "Email check-in berkala",
    });
    const peerSwitch = screen.getByRole("switch", {
      name: "Ikut program peer support",
    });

    expect(proactiveSwitch).toHaveAttribute("aria-checked", "true");
    expect(emailSwitch).toHaveAttribute("aria-checked", "false");
    expect(peerSwitch).toHaveAttribute("aria-checked", "false");

    await user.click(proactiveSwitch);
    expect(onToggle).toHaveBeenCalledWith("consent_proactive_chat", false);

    await user.click(emailSwitch);
    expect(onToggle).toHaveBeenCalledWith("allow_email_checkins", true);

    await user.click(peerSwitch);
    expect(onToggle).toHaveBeenCalledWith("consent_peer_support", true);

    await user.click(screen.getByRole("button", { name: /Kembali/i }));
    expect(onBack).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: /Lihat ringkasan/i }));
    expect(onNext).toHaveBeenCalledTimes(1);
  });
});
