// Tests ciblés Lot 2b : Son naturel 2 bus, Garde Flow anti-doublon & Coupe non destructive unifiée (REX-PV-61, REX-PV-65 / CD-20 / T-29, T-30, T-36)
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { AudioTracksPanel } from "./components/montage/AudioTracksPanel";
import { ClipVideoPanel } from "./components/montage/ClipVideoPanel";
import { StudioProvider } from "./hooks/useStudioStore";
import {
  CompanionHttpError,
  normalizeClipTrimHttpError,
  normalizeClipUpdateHttpError,
} from "./lib/companionClient";
import { EP01_ID, FIXTURE_EPISODE_DETAILS } from "./lib/fixtureData";

function renderMontageFixtureApp(initialEntry = "/montage") {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <StudioProvider>
        <App />
      </StudioProvider>
    </MemoryRouter>,
  );
}

describe("Lot 2b — Son naturel 2 bus, garde-fou Flow & coupe non destructive", () => {
  beforeEach(() => {
    window.history.replaceState({}, "", "/?fixture=1#/montage");
    window.localStorage.clear();
    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new Error("Network forbidden in fixture mode"))));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    window.history.replaceState({}, "", "/");
  });

  it("permet de distinguer Ambiance continue / Bruitage ponctuel et persiste offset_sec sur portée clip (0 jargon technique)", async () => {
    renderMontageFixtureApp("/montage");

    const sfxTab = await screen.findByRole("tab", { name: /Bruitages/i });
    fireEvent.mouseDown(sfxTab);
    fireEvent.click(sfxTab);

    // Zero jargon technique exposé en Niveau 1
    const bodyText = document.body.textContent ?? "";
    expect(bodyText).not.toMatch(/\bamb_bus\b|\bsfx_spot_bus\b|\bsidechain\b|\btrim_start_sec\b/i);

    // Formulaire d'ajout : sélectionner portée "Ce clip" -> type par défaut "Bruitage ponctuel" + Décalage (s)
    const scopeSelect = await screen.findByLabelText(/^Portée$/i);
    fireEvent.change(scopeSelect, { target: { value: "clip" } });
    const categorySelect = screen.getByLabelText(/^Type sonore$/i) as HTMLSelectElement;
    expect(categorySelect.value).toBe("ponctuel");

    const offsetInputs = screen.getAllByLabelText(/Décalage \(s\)/i);
    const offsetInput = offsetInputs[offsetInputs.length - 1] as HTMLInputElement;
    fireEvent.change(offsetInput, { target: { value: "1.2" } });
    fireEvent.click(screen.getByRole("button", { name: /Placer sur l'épisode/i }));

    await waitFor(() => {
      expect(screen.getByText(/Décalage 1\.2 s/i)).toBeInTheDocument();
      expect(screen.getAllByText(/Bruitage ponctuel/i).length).toBeGreaterThanOrEqual(2);
    });

    // Bascule sur la carte placée vers Ambiance continue
    const cardOffsetInputs = screen.getAllByLabelText(/Décalage \(s\)/i);
    const clipCard = cardOffsetInputs[0]?.closest("article");
    expect(clipCard).not.toBeNull();
    fireEvent.click(within(clipCard!).getByRole("button", { name: /Ambiance continue/i }));

    await waitFor(() => {
      expect(
        within(clipCard!).getByRole("button", { name: /Ambiance continue/i }),
      ).toHaveAttribute("aria-pressed", "true");
    });
  });

  it("désactive Son natif Google Flow sur un plan parlant (négatif) et affiche l'alerte ambre anti-doublon sur un plan non parlé avec SFX", async () => {
    renderMontageFixtureApp("/montage");

    // Plan parlant : C004
    fireEvent.click((await screen.findAllByRole("button", { name: /C004/i }))[0]!);
    fireEvent.click(screen.getByRole("tab", { name: /Fiche & réglages/i }));

    const spokenSlider = screen.getByLabelText(/Son natif Google Flow/i) as HTMLInputElement;
    expect(spokenSlider).toBeDisabled();
    expect(spokenSlider.value).toBe("0");
    expect(
      screen.getByText(/Désactivé sur les plans parlés pour préserver la netteté de la voix\./i),
    ).toBeInTheDocument();

    // Plan non parlé : C001 (scène SC01 couverte par le SFX multi-scènes sfx_01)
    fireEvent.click(screen.getAllByRole("button", { name: /C001/i })[0]!);
    fireEvent.click(screen.getByRole("tab", { name: /Fiche & réglages/i }));

    const silentSlider = screen.getByLabelText(/Son natif Google Flow/i) as HTMLInputElement;
    expect(silentSlider).not.toBeDisabled();
    fireEvent.change(silentSlider, { target: { value: "30" } });

    await waitFor(() => {
      const warning = screen.getByText(
        /Attention : le son d'origine de la vidéo et un bruitage ajouté sont tous deux actifs sur ce plan\./i,
      );
      expect(warning).toHaveAttribute("role", "status");
    });
  });

  it("gère la coupe non destructive unifiée : rejet < fin_voix + 0,18 s, sauvegarde sans altérer les versions ni stale_lipsync, puis réinitialisation", async () => {
    renderMontageFixtureApp("/montage");

    fireEvent.click((await screen.findAllByRole("button", { name: /C004/i }))[0]!);
    fireEvent.click(screen.getByRole("tab", { name: /Vidéo & Flow/i }));

    // Accordéon replié par défaut
    const toggleBtn = screen.getByRole("button", { name: /Rognage vidéo/i });
    expect(toggleBtn).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggleBtn);

    expect(
      screen.getByText(/Coupe non destructive \(le rush d'origine reste intact\)/i),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/5,14 s/i).length).toBeGreaterThanOrEqual(1);

    // Cas négatif : coupe tronquant la voix (< 4,96 + 0,18 = 5,14 s)
    fireEvent.change(screen.getByLabelText(/Début \(s\)/i), { target: { value: "0.0" } });
    fireEvent.change(screen.getByLabelText(/Fin \(s\)/i), { target: { value: "4.8" } });
    fireEvent.click(screen.getByRole("button", { name: /Rogner la vidéo/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/tronquerait la voix/i);
    expect(screen.getByText("Vidéo 2 / 2")).toBeInTheDocument();

    // Cas positif : coupe valide (0.0 – 5.5) -> non destructive, reste Vidéo 2 / 2
    fireEvent.change(screen.getByLabelText(/Fin \(s\)/i), { target: { value: "5.5" } });
    fireEvent.click(screen.getByRole("button", { name: /Rogner la vidéo/i }));

    await waitFor(() => {
      expect(screen.getByText(/Coupe non destructive enregistrée/i)).toBeInTheDocument();
      expect(screen.getByText("Vidéo 2 / 2")).toBeInTheDocument();
      expect(screen.getAllByText(/0\.0 s – 5\.5 s/i).length).toBeGreaterThanOrEqual(1);
    });

    // Réinitialisation
    fireEvent.click(screen.getByRole("button", { name: /Réinitialiser la coupe/i }));
    await waitFor(() => {
      expect(screen.getByText(/Coupe réinitialisée/i)).toBeInTheDocument();
    });
  });

  it("masque tous les contrôles d'édition Lot 2b en mode consultation_drive (readOnly = true)", () => {
    const detail = FIXTURE_EPISODE_DETAILS[EP01_ID]!;
    const activePlans = detail.plans.filter((p) => !p.is_cut);
    const plan = activePlans.find((p) => p.has_flow_rush)!;

    render(
      <MemoryRouter>
        <StudioProvider>
          <AudioTracksPanel
            episodeDetail={detail}
            activePlans={activePlans}
            selectedPlanId={plan.plan_id}
            activeTab="sfx"
            onTabChange={() => {}}
            readOnly={true}
            canLoadCompanionMedia={false}
          />
          <ClipVideoPanel
            projectId={detail.project_id}
            episodeId={detail.episode_id}
            aspectRatio="16:9"
            plan={plan}
            readOnly={true}
            canLoadCompanionMedia={false}
            compareMode="after"
            onCompareModeChange={() => {}}
          />
        </StudioProvider>
      </MemoryRouter>,
    );

    expect(screen.queryByLabelText(/^Type sonore$/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Décalage \(s\)/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Rognage vidéo/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Réinitialiser la coupe/i })).not.toBeInTheDocument();
  });

  it("intercepte les erreurs HTTP 400 backend (son natif sur plan parlé & coupe voix) en français naturel sans code technique", () => {
    const spokenErr = normalizeClipUpdateHttpError(
      new CompanionHttpError(400, "audio_natif_volume > 0 interdit sur un plan parlant"),
    );
    expect(spokenErr).toBeInstanceOf(CompanionHttpError);
    expect(spokenErr.message).toMatch(/désactivé sur les plans parlés/i);
    expect(spokenErr.message).not.toMatch(/audio_natif_volume/i);

    const trimErr = normalizeClipTrimHttpError(
      new CompanionHttpError(400, "trim_end_sec tronque la voix (marge 0.18s)"),
    );
    expect(trimErr).toBeInstanceOf(CompanionHttpError);
    expect(trimErr.message).toMatch(/tronquerait la voix/i);
    expect(trimErr.message).not.toMatch(/trim_end_sec/i);
  });

  it("v1.3.1-fix-b: borne la lecture du lecteur vidéo dans ClipVideoPanel sur trim_start_sec / trim_end_sec", () => {
    window.history.replaceState({}, "", "/#/montage");
    const detail = FIXTURE_EPISODE_DETAILS[EP01_ID]!;
    const basePlan = detail.plans.find((p) => !p.is_cut && p.has_flow_rush)!;
    const trimmedPlan = {
      ...basePlan,
      has_before_after: true,
      has_lipsync: true,
      lipsync_url: "https://example.test/lipsync.mp4",
      lipsync_media_url: "https://example.test/lipsync.mp4",
      video_source_url: "https://example.test/rush.mp4",
      trim_start_sec: 1.0,
      trim_end_sec: 3.0,
    };

    render(
      <MemoryRouter>
        <StudioProvider>
          <ClipVideoPanel
            projectId={detail.project_id}
            episodeId={detail.episode_id}
            aspectRatio="16:9"
            plan={trimmedPlan}
            readOnly={false}
            canLoadCompanionMedia={true}
            compareMode="split"
            onCompareModeChange={() => {}}
          />
        </StudioProvider>
      </MemoryRouter>,
    );

    expect(
      screen.getAllByText("Lecture bornée : 1,0 s – 3,0 s (2,0 s)").length,
    ).toBeGreaterThanOrEqual(1);

    const video = document.querySelector("video") as HTMLVideoElement | null;
    expect(video).not.toBeNull();
    const pauseSpy = vi.spyOn(video!, "pause").mockImplementation(() => undefined);

    // onLoadedMetadata quand currentTime < trim_start_sec -> cale sur 1.0
    video!.currentTime = 0;
    fireEvent.loadedMetadata(video!);
    expect(video!.currentTime).toBe(1.0);

    // onPlay quand currentTime >= trim_end_sec -> cale sur 1.0
    video!.currentTime = 4.2;
    fireEvent.play(video!);
    expect(video!.currentTime).toBe(1.0);

    // onTimeUpdate à l'intérieur de la plage -> ne met pas en pause
    video!.currentTime = 2.0;
    fireEvent.timeUpdate(video!);
    expect(pauseSpy).not.toHaveBeenCalled();

    // onTimeUpdate >= trim_end_sec -> pause + cale sur trim_end_sec
    video!.currentTime = 3.2;
    fireEvent.timeUpdate(video!);
    expect(pauseSpy).toHaveBeenCalledTimes(1);
    expect(video!.currentTime).toBe(3.0);
  });
});
