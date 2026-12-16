import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import { FilmAssemblySection } from "../components/film/FilmAssemblySection";
import { ClipVideoPanel } from "../components/montage/ClipVideoPanel";
import { MontageHeader } from "../components/montage/MontageHeader";
import fixtureDump from "../contracts/__fixtures__/companion_contract_dump.json";
import type { EpisodeDetailResponse, EpisodePlan, Job } from "../contracts/companionSchemas";
import { StudioProvider } from "../hooks/useStudioStore";
import * as companionClient from "../lib/companionClient";
import { FIXTURE_EPISODE_DETAILS, EP01_ID } from "../lib/fixtureData";

function renderLot3bApp(initialRoute = "/montage") {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <StudioProvider>
        <App />
      </StudioProvider>
    </MemoryRouter>,
  );
}

describe("Lot 3b — Studio Vidéo v1.2 (Voix, Casting, Musique/SFX, Debounce, Film Final & rattrapage Lot 2b)", () => {
  let fetchSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState({}, "", "/?fixture=1#/montage");
    fetchSpy = vi.fn(() => Promise.reject(new Error("Network forbidden in fixture mode")));
    vi.stubGlobal("fetch", fetchSpy);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    window.history.replaceState({}, "", "/");
  });

  it("Rattrapage Lot 2b : désactive les boutons synchro labiale quand can_lipsync=false et eligible_lipsync_count=0", () => {
    const baseDetail = FIXTURE_EPISODE_DETAILS[EP01_ID]!;
    const basePlan = (fixtureDump.episode_detail as unknown as EpisodeDetailResponse).plans[0]!;
    const ineligiblePlan: EpisodePlan = {
      ...basePlan,
      niveau_fabrication: "LIPSYNC_LOCAL",
      lipsync_required: true,
      has_lipsync: false,
      can_lipsync: false,
      lipsync_disabled_reason_fr: "Voix manquante : générez d'abord la piste vocale.",
    };
    const blockedDetail: EpisodeDetailResponse = {
      ...baseDetail,
      eligible_lipsync_count: 0,
      video_readiness: {
        ...baseDetail.video_readiness,
        missing_lipsync: 1,
        stale_lipsync: 0,
        eligible_lipsync_count: 0,
      },
      plans: [ineligiblePlan],
    };

    render(
      <MemoryRouter>
        <StudioProvider>
          <MontageHeader
            episodeDetail={blockedDetail}
            activeCount={1}
            discardedPlans={[]}
            readOnly={false}
            onPreviewDiscarded={() => undefined}
            onRestoredClip={() => undefined}
          />
          <ClipVideoPanel
            projectId="chasse-brume"
            episodeId={EP01_ID}
            plan={ineligiblePlan}
            aspectRatio="9:16"
            readOnly={false}
            canLoadCompanionMedia={false}
          />
        </StudioProvider>
      </MemoryRouter>,
    );

    const batchBtn = screen.getByRole("button", { name: /Synchroniser 1 visage à faire/i });
    expect(batchBtn).toBeDisabled();
    const singleBtn = screen.getByRole("button", { name: /Synchroniser le visage sur ce clip/i });
    expect(singleBtn).toBeDisabled();
  });

  it("REX-PV-41/44 : zéro fausse onde verte pour C021 (Voix à générer), encart Voix non encore générée, et badge Secours", async () => {
    renderLot3bApp("/montage");
    await screen.findByText(/Clip 1 \(C001\)/i);

    // Piste Voix & dialogues : C021 affiche "Voix à générer" sans WaveformTrack verte
    const voiceLaneBtn = screen.getByRole("button", { name: /C021 ·/i });
    expect(within(voiceLaneBtn).getByText("Voix à générer")).toBeInTheDocument();
    expect(within(voiceLaneBtn).queryByRole("img", { name: /Forme d'onde voix C021/i })).toBeNull();

    // Sélectionner C021 -> onglet Image & Voix : encart "Voix non encore générée" sans lecteur audio + bouton "Générer la voix"
    fireEvent.click(screen.getAllByRole("button", { name: /C021/i })[0]!);
    fireEvent.click(screen.getByRole("tab", { name: /Image & Voix/i }));
    expect(screen.getByText("Voix non encore générée")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Générer la voix$/i })).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: /Écouter la voix/i })).toBeNull();

    // Sélectionner C004 (voix générée) -> bouton "Régénérer la voix" + lecteur audio
    fireEvent.click(screen.getAllByRole("button", { name: /C004/i })[0]!);
    expect(screen.getByRole("button", { name: /Régénérer la voix/i })).toBeInTheDocument();
    expect(screen.getByText(/Claire · Voix : Aoede/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Écouter la voix/i)).toBeInTheDocument();

    // Sélectionner C009 (Thomas en fallback) -> badge d'alerte "Secours"
    fireEvent.click(screen.getAllByRole("button", { name: /C009/i })[0]!);
    expect(screen.getByText(/Thomas · Voix : Charon/i)).toBeInTheDocument();
    expect(screen.getByText("Secours")).toBeInTheDocument();
  });

  it("Casting vocal fusionné (Bible verrouillée vs Épisode éditable PATCH) + batch Générer les voix manquantes", async () => {
    renderLot3bApp("/montage");
    await screen.findByText(/Clip 1 \(C001\)/i);

    // Ouvrir le casting vocal rapide depuis MontageHeader
    fireEvent.click(screen.getByRole("button", { name: /Casting vocal/i }));
    const dialog = await screen.findByRole("dialog");

    // Claire (Bible) est verrouillée sans <select>
    expect(within(dialog).getByText("Claire")).toBeInTheDocument();
    expect(within(dialog).queryByLabelText("Voix pour Claire")).toBeNull();

    // Veilleur Mole (Épisode) est modifiable et déclenche la sauvegarde
    const veilleurSelect = within(dialog).getByLabelText("Voix pour Veilleur Mole") as HTMLSelectElement;
    expect(veilleurSelect.value).toBe("Orus");
    fireEvent.change(veilleurSelect, { target: { value: "Puck" } });
    await waitFor(() => {
      expect(within(dialog).getByText(/Voix de Veilleur Mole enregistrée \(Puck\)/i)).toBeInTheDocument();
    });

    // Thomas (Secours) affiche le badge Secours
    expect(within(dialog).getByText("Secours")).toBeInTheDocument();

    // Fermer la modale et lancer le batch "Générer les voix manquantes"
    fireEvent.click(within(dialog).getByRole("button", { name: /Fermer le casting vocal/i }));
    const genMissingBtn = screen.getByRole("button", { name: /Générer les voix manquantes \(1\)/i });
    expect(genMissingBtn).toBeEnabled();
    fireEvent.click(genMissingBtn);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /^Générer les voix manquantes$/i })).toBeDisabled();
    });
    expect(screen.getByText("Toutes les voix parlées sont déjà générées.")).toBeInTheDocument();
  });

  it("REX-PV-45/46/51 : Musique durée cible + alerte durée + libellés clarifiés, SFX Suggéré, et debounce slider", async () => {
    renderLot3bApp("/montage");
    await screen.findByText(/Clip 1 \(C001\)/i);

    // Onglet Musiques multi-scènes
    expect(screen.getByText("Durée cible : 60 s")).toBeInTheDocument();
    expect(screen.getByText(/La prise actuelle dure 42 s pour une durée cible de 60 s/i)).toBeInTheDocument();
    expect(screen.getByLabelText("Nom du segment")).toBeInTheDocument();
    expect(screen.getAllByLabelText("Consigne musicale envoyée à l'IA").length).toBeGreaterThanOrEqual(2);

    // Onglet Bruitages -> badge Suggéré sur sfx_02
    fireEvent.click(screen.getByRole("tab", { name: /Bruitages/i }));
    expect(screen.getAllByText("Suggéré").length).toBeGreaterThanOrEqual(1);

    // Retour Musiques et test debounce sur slider volume
    fireEvent.click(screen.getByRole("tab", { name: /Musiques multi-scènes/i }));
    const spyUpdateMusic = vi.spyOn(companionClient, "updateMusicSegment");
    const slider = screen.getByLabelText(/Volume musique/i) as HTMLInputElement;

    vi.useFakeTimers();
    for (const val of ["20", "35", "50", "65", "80"]) {
      fireEvent.change(slider, { target: { value: val } });
    }
    expect(slider.value).toBe("80");
    // Avant 350ms, aucun appel réseau ne doit partir
    expect(spyUpdateMusic).not.toHaveBeenCalled();

    await act(async () => {
      vi.advanceTimersByTime(400);
    });
    // En mode fixture, le store met à jour sans appel réseau HTTP, mais le slider doit avoir stabilisé à 80 %
    expect(screen.getByText("80 %")).toBeInTheDocument();
    vi.useRealTimers();
  });

  it("REX-PV-51 : debounce effectif en mode connecté (1 seul PATCH après 5 déplacements rapides)", async () => {
    vi.useFakeTimers();
    const { useKeyedDebounce } = await import("../hooks/useDebouncedCallback");
    const patchSpy = vi.fn();

    function DebounceProbe() {
      const { schedule } = useKeyedDebounce(350);
      return (
        <input
          type="range"
          aria-label="Volume test"
          min={0}
          max={100}
          defaultValue={50}
          onChange={(e) => schedule("vol", patchSpy, Number(e.target.value))}
        />
      );
    }

    render(<DebounceProbe />);
    const input = screen.getByLabelText("Volume test");
    for (const v of ["10", "20", "30", "40", "75"]) {
      fireEvent.change(input, { target: { value: v } });
    }
    expect(patchSpy).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(360);
    });
    expect(patchSpy).toHaveBeenCalledTimes(1);
    expect(patchSpy).toHaveBeenCalledWith(75);
  });

  it("REX-PV-52/53 : FilmFinalPage affiche progression réelle et efface le bandeau vert sur erreur Ingest QC FR sans chemin Windows", async () => {
    const runningJob: Job = {
      job_id: "job_render_final_1",
      action: "render_final",
      kind: "render_final",
      status: "RUNNING",
      resumable: false,
      cancellable: true,
      exit_code: null,
      created_at: "2026-12-16T20:00:00Z",
      started_at: "2026-12-16T20:00:00Z",
      finished_at: null,
      lines: ["Contrôle qualité avant assemblage"],
      next_line: 1,
      result: null,
      error: null,
      metadata: {
        progress_pct: 45,
        stage_label: "Scène 2/3 (SC02)",
      },
    };

    const { rerender } = render(
      <MemoryRouter>
        <FilmAssemblySection
          filmState={null}
          jobs={[runningJob]}
          isFixture={false}
          localMediaMissing={false}
          lastRenderBlockedError={null}
          onStartPreview={async () => runningJob}
          onStartFinal={async () => runningJob}
          onCancelJob={async () => undefined}
          onResolveFixtureBlocking={() => undefined}
          onClearBlockedError={() => undefined}
        />
      </MemoryRouter>,
    );

    const progress = screen.getByRole("progressbar");
    expect(progress).toHaveAttribute("aria-valuenow", "45");
    expect(screen.getByText("Scène 2/3 (SC02)")).toBeInTheDocument();

    const failedJob: Job = {
      ...runningJob,
      status: "FAILED",
      finished_at: "2026-12-16T20:00:12Z",
      exit_code: 2,
      error: "Process exited with code 2 C:\\Users\\test\\video.mp4",
    };

    rerender(
      <MemoryRouter>
        <FilmAssemblySection
          filmState={null}
          jobs={[failedJob]}
          isFixture={false}
          localMediaMissing={false}
          lastRenderBlockedError={null}
          onStartPreview={async () => runningJob}
          onStartFinal={async () => runningJob}
          onCancelJob={async () => undefined}
          onResolveFixtureBlocking={() => undefined}
          onClearBlockedError={() => undefined}
        />
      </MemoryRouter>,
    );

    expect(screen.queryByText(/Assemblage du film final lancé/i)).toBeNull();
    const alertBox = screen.getByRole("alert");
    expect(alertBox.textContent).toContain("Contrôle qualité bloquant avant assemblage");
    expect(alertBox.textContent).not.toContain("Process exited with code 2");
    expect(alertBox.textContent).not.toContain("C:\\");
  });
});
