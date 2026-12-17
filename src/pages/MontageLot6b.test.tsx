import { useRef } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FilmAssemblySection } from "../components/film/FilmAssemblySection";
import { TimelinePanel } from "../components/montage/TimelinePanel";
import type { EpisodeDetailResponse } from "../contracts/companionSchemas";
import { useAudioTrackGain } from "../hooks/useAudioTrackGain";
import { StudioProvider } from "../hooks/useStudioStore";
import { EP01_ID, FIXTURE_EPISODE_DETAILS } from "../lib/fixtureData";

function AudioGainHarness({ volume }: { volume: number }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  useAudioTrackGain(audioRef, volume);
  return <audio ref={audioRef} aria-label="Piste audio test" />;
}

describe("Lot 6b — Correctifs v1.2.2 (Son audio sans AudioContext, Bloqueurs QC assemblage & frise)", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/?fixture=1");
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    cleanup();
  });

  it("1. useAudioTrackGain n'installe aucun AudioContext et pilote audioEl.volume avec une courbe perceptive croissante", () => {
    const audioContextSpy = vi.fn(() => {
      throw new Error("AudioContext ne doit pas être instancié");
    });
    const win = window as Window & {
      AudioContext?: unknown;
      webkitAudioContext?: unknown;
    };
    const prevAudioContext = win.AudioContext;
    const prevWebkitAudioContext = win.webkitAudioContext;
    win.AudioContext = audioContextSpy;
    win.webkitAudioContext = audioContextSpy;

    try {
      const { rerender } = render(<AudioGainHarness volume={0} />);
      const audioEl = screen.getByLabelText("Piste audio test") as HTMLAudioElement;

      expect(audioContextSpy).toHaveBeenCalledTimes(0);
      expect(audioEl.volume).toBe(0);
      expect(audioEl.muted).toBe(false);

      rerender(<AudioGainHarness volume={44} />);
      const vol44 = audioEl.volume;
      expect(vol44).toBeCloseTo(Math.pow(0.44, 1.6), 4);
      expect(vol44).toBeGreaterThan(0);

      rerender(<AudioGainHarness volume={65} />);
      const vol65 = audioEl.volume;
      expect(vol65).toBeCloseTo(Math.pow(0.65, 1.6), 4);
      expect(vol65).toBeGreaterThan(vol44);

      rerender(<AudioGainHarness volume={100} />);
      const vol100 = audioEl.volume;
      expect(vol100).toBe(1);
      expect(vol100).toBeGreaterThan(vol65);

      fireEvent.loadedMetadata(audioEl);
      fireEvent.play(audioEl);
      expect(audioEl.volume).toBe(1);
      expect(audioEl.muted).toBe(false);
      expect(audioContextSpy).toHaveBeenCalledTimes(0);
    } finally {
      win.AudioContext = prevAudioContext;
      win.webkitAudioContext = prevWebkitAudioContext;
    }
  });

  it("2. FilmAssemblySection masque 'Prêt pour le film final', affiche les bloqueurs QC dans role='alert' et désactive 'Assembler le film final'", () => {
    const blockerText =
      "C005 : vidéo synchronisée trop courte (1,56 s pour 1,86 s de voix) — relancez la synchronisation labiale.";

    render(
      <MemoryRouter>
        <FilmAssemblySection
          filmState={null}
          episodeDetail={{ assembly_blockers_fr: [blockerText] }}
          jobs={[]}
          isFixture={false}
          localMediaMissing={false}
          lastRenderBlockedError={null}
          onStartPreview={async () => null}
          onStartFinal={async () => null}
          onCancelJob={async () => undefined}
          onResolveFixtureBlocking={() => undefined}
          onClearBlockedError={() => undefined}
        />
      </MemoryRouter>,
    );

    expect(screen.queryByText(/Prêt pour le film final/i)).toBeNull();
    expect(screen.getByText("Bloqueurs qualité (1)")).toBeInTheDocument();

    const alertBox = screen.getByRole("alert");
    expect(alertBox.textContent).toContain(blockerText);

    const finalButton = screen.getByRole("button", { name: /Assembler le film final/i });
    expect(finalButton).toBeDisabled();

    const previewButton = screen.getByRole("button", { name: /Créer un aperçu rapide/i });
    expect(previewButton).toBeEnabled();
  });

  it("3. TimelinePanel affiche le badge 'Durée à corriger' avec info-bulle quand qc_blocker_reason_fr est présent", () => {
    const baseDetail = FIXTURE_EPISODE_DETAILS[EP01_ID]!;
    const blockerReason =
      "C001 : vidéo synchronisée trop courte (1,56 s pour 1,86 s de voix)";
    const activePlans = baseDetail.plans
      .filter((p) => !p.is_cut)
      .map((plan, idx) =>
        idx === 0 ? { ...plan, qc_blocker_reason_fr: blockerReason } : plan,
      );
    const detailWithBlocker: EpisodeDetailResponse = {
      ...baseDetail,
      plans: activePlans,
    };

    render(
      <StudioProvider>
        <TimelinePanel
          episodeDetail={detailWithBlocker}
          activePlans={activePlans}
          selectedPlanId={activePlans[0]!.plan_id}
          previewedDiscarded={null}
          readOnly={false}
          onSelectPlan={() => undefined}
          onSelectAudioTrack={() => undefined}
        />
      </StudioProvider>,
    );

    const badge = screen.getByText("Durée à corriger");
    expect(badge).toBeInTheDocument();
    const badgeWrapper = badge.closest("span[title]");
    expect(badgeWrapper).toHaveAttribute("title", blockerReason);
  });
});
