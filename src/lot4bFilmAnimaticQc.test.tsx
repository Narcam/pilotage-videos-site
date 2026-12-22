import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { FilmAssemblySection } from "./components/film/FilmAssemblySection";
import { FilmPlayerSection } from "./components/film/FilmPlayerSection";
import { formatShortDateFr } from "./components/film/filmFormatters";
import type { Job } from "./contracts/companionSchemas";
import { StudioProvider, shouldClearFailedJobAlert } from "./hooks/useStudioStore";
import {
  FIXTURE_EPISODE_DETAILS,
  FIXTURE_FILM_STATES,
} from "./lib/fixtureData";

const EP01_ID = Object.keys(FIXTURE_FILM_STATES)[0] ?? "";

function renderFilmFixtureApp(initialRoute = "/film") {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <StudioProvider>
        <App />
      </StudioProvider>
    </MemoryRouter>,
  );
}

describe("Lot 4b — QC visuel 100 % local, Aperçu mono-scène & Animatique pré-Flow", () => {
  let fetchSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    window.history.replaceState({}, "", "/?fixture=1#/film");
    fetchSpy = vi.fn(() => Promise.reject(new Error("Network forbidden in fixture mode")));
    vi.stubGlobal("fetch", fetchSpy);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    window.history.replaceState({}, "", "/");
  });

  it("T-32: affiche les alertes locales lumière/contraste + bouche + planche contact sans visual-ai-review", async () => {
    const { container } = renderFilmFixtureApp("/film");

    const diagSection = await screen.findByLabelText(/Contrôle qualité informatif/i);
    expect(within(diagSection).getByText(/100 % local/i)).toBeInTheDocument();
    expect(within(diagSection).getByText(/Lumière \/ contraste/i)).toBeInTheDocument();
    expect(within(diagSection).getByText(/00:42/)).toBeInTheDocument();
    expect(within(diagSection).getByText("Clip C012")).toBeInTheDocument();
    expect(within(diagSection).getByText(/Mouvement labial discret/i)).toBeInTheDocument();
    expect(within(diagSection).getByText(/Planche de contrôle locale/i)).toBeInTheDocument();

    expect(
      within(diagSection).queryByText(/Aucun signalement visuel/i),
    ).not.toBeInTheDocument();

    const fullText = container.textContent ?? "";
    expect(fullText).not.toContain("WARN_DECOR_LUMINANCE_JUMP");
    expect(fullText).not.toContain("ANIMATIQUE_KEYFRAME");
    expect(fullText).not.toContain("qc_lipsync_report.json");
    expect(fullText).not.toContain("visual-ai-review");
    expect(
      screen.queryByRole("button", { name: /visual-ai-review|analyse ia|revue visuelle ia/i }),
    ).not.toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("T-33: affiche les avertissements inter-scènes timecodés, lance un aperçu mono-scène SC01 et masque le lancement en consultation_drive", async () => {
    renderFilmFixtureApp("/film");

    const interSection = await screen.findByLabelText(
      /Avertissements inter-scènes non bloquants/i,
    );
    expect(within(interSection).getByText("00:27")).toBeInTheDocument();
    expect(
      within(interSection).getByText(/chevauchement audio/i),
    ).toBeInTheDocument();

    const sceneSelect = screen.getByLabelText(/Scène à prévisualiser/i) as HTMLSelectElement;
    fireEvent.change(sceneSelect, { target: { value: "SC01" } });
    fireEvent.click(screen.getByRole("button", { name: /Aperçu de la scène/i }));

    await waitFor(() => {
      const versionSelect = screen.getByLabelText(/Version affichée/i) as HTMLSelectElement;
      const optionTexts = Array.from(versionSelect.options).map((opt) => opt.textContent ?? "");
      expect(optionTexts.some((t) => t.includes("Aperçu scène SC01"))).toBe(true);
    });

    const versionSelect = screen.getByLabelText(/Version affichée/i) as HTMLSelectElement;
    fireEvent.change(versionSelect, { target: { value: "scene_preview:SC01" } });
    expect(screen.getByText("Aperçu scène SC01")).toBeInTheDocument();

    // Bascule en mode consultation_drive : lancement masqué, lecture seule des aperçus conservée
    fireEvent.click(screen.getByRole("button", { name: "Paramètres" }));
    fireEvent.click(await screen.findByRole("button", { name: /^Mode Consultation$/i }));
    fireEvent.click(screen.getByRole("button", { name: /Fermer les paramètres/i }));

    await waitFor(() => {
      expect(screen.getByText(/Consultation en lecture seule/i)).toBeInTheDocument();
    });
    expect(
      screen.queryByRole("button", { name: /Aperçu de la scène/i }),
    ).not.toBeInTheDocument();
    const roVersionSelect = screen.getByLabelText(/Version affichée/i) as HTMLSelectElement;
    const roOptions = Array.from(roVersionSelect.options).map((opt) => opt.textContent ?? "");
    expect(roOptions.some((t) => t.includes("Aperçu scène SC02"))).toBe(true);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("T-38: affiche la note animatique sous l'unique bouton Créer un aperçu rapide et bloque Assembler le film final", () => {
    const baseFilmState = FIXTURE_FILM_STATES[EP01_ID];
    const baseDetail = FIXTURE_EPISODE_DETAILS[EP01_ID];
    expect(baseFilmState).toBeDefined();
    expect(baseDetail).toBeDefined();

    const filmWithAnimatic = {
      ...baseFilmState!,
      blocking_lipsync_clips: [],
      animatic_preview_summary: {
        animatic_clips_count: 2,
        animatic_clip_codes: ["C004", "C005"],
        missing_both_clip_codes: [],
      },
    };

    render(
      <MemoryRouter>
        <FilmAssemblySection
          filmState={filmWithAnimatic}
          episodeDetail={baseDetail ?? null}
          assemblyBlockersFr={[]}
          jobs={[]}
          isFixture={true}
          localMediaMissing={false}
          lastRenderBlockedError={null}
          onStartPreview={vi.fn().mockResolvedValue(null)}
          onStartFinal={vi.fn().mockResolvedValue(null)}
          onCancelJob={vi.fn().mockResolvedValue(undefined)}
          onResolveFixtureBlocking={vi.fn()}
          onClearBlockedError={vi.fn()}
        />
      </MemoryRouter>,
    );

    const previewButtons = screen.getAllByRole("button", {
      name: /Créer un aperçu rapide/i,
    });
    expect(previewButtons).toHaveLength(1);
    expect(previewButtons[0]).toBeEnabled();

    expect(
      screen.queryByRole("button", { name: /animatique/i }),
    ).not.toBeInTheDocument();

    expect(
      screen.getByText(/2 plan\(s\) sans vidéo seront assemblés en animatique/i),
    ).toBeInTheDocument();

    const finalButton = screen.getByRole("button", {
      name: /Assembler le film final/i,
    });
    expect(finalButton).toBeDisabled();
  });

  it("v1.3.1-fix-b: purge l'erreur d'assemblage après un rendu réussi ou plus récent et permet de fermer une erreur active", () => {
    const baseFilmState = FIXTURE_FILM_STATES[EP01_ID]!;
    const baseDetail = FIXTURE_EPISODE_DETAILS[EP01_ID]!;
    const oldFailedRender: Job = {
      job_id: "job_render_failed_old",
      action: "render_final",
      kind: "render_final",
      status: "FAILED",
      resumable: false,
      cancellable: false,
      exit_code: 2,
      created_at: "2026-12-22T20:00:00Z",
      started_at: "2026-12-22T20:00:01Z",
      finished_at: "2026-12-22T20:00:10Z",
      lines: ["Contrôle qualité avant assemblage"],
      next_line: 1,
      result: null,
      error: "Process exited with code 2",
      metadata: {},
    };

    const { rerender } = render(
      <MemoryRouter>
        <FilmAssemblySection
          filmState={{
            ...baseFilmState,
            preview: baseFilmState.preview
              ? { ...baseFilmState.preview, updated_at: "2026-12-22T19:00:00Z" }
              : null,
          }}
          episodeDetail={baseDetail}
          assemblyBlockersFr={[]}
          jobs={[oldFailedRender]}
          isFixture={false}
          localMediaMissing={false}
          lastRenderBlockedError={null}
          onStartPreview={vi.fn().mockResolvedValue(null)}
          onStartFinal={vi.fn().mockResolvedValue(null)}
          onCancelJob={vi.fn().mockResolvedValue(undefined)}
          onResolveFixtureBlocking={vi.fn()}
          onClearBlockedError={vi.fn()}
        />
      </MemoryRouter>,
    );

    // Erreur active visible avec bouton Fermer
    expect(screen.getByRole("alert")).toHaveTextContent(/Contrôle qualité bloquant/i);
    expect(screen.getByRole("button", { name: /Fermer l'alerte d'erreur/i })).toBeInTheDocument();

    // 1. Purge automatique dès qu'un aperçu rapide plus récent existe dans filmState
    rerender(
      <MemoryRouter>
        <FilmAssemblySection
          filmState={{
            ...baseFilmState,
            preview: baseFilmState.preview
              ? { ...baseFilmState.preview, updated_at: "2026-12-22T22:04:00Z" }
              : null,
          }}
          episodeDetail={baseDetail}
          assemblyBlockersFr={[]}
          jobs={[oldFailedRender]}
          isFixture={false}
          localMediaMissing={false}
          lastRenderBlockedError={null}
          onStartPreview={vi.fn().mockResolvedValue(null)}
          onStartFinal={vi.fn().mockResolvedValue(null)}
          onCancelJob={vi.fn().mockResolvedValue(undefined)}
          onResolveFixtureBlocking={vi.fn()}
          onClearBlockedError={vi.fn()}
        />
      </MemoryRouter>,
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    // 2. Fermeture manuelle d'une erreur encore active
    const newerFailedRender: Job = {
      ...oldFailedRender,
      job_id: "job_render_failed_new",
      finished_at: "2026-12-22T23:00:00Z",
    };
    rerender(
      <MemoryRouter>
        <FilmAssemblySection
          filmState={{
            ...baseFilmState,
            preview: baseFilmState.preview
              ? { ...baseFilmState.preview, updated_at: "2026-12-22T22:04:00Z" }
              : null,
          }}
          episodeDetail={baseDetail}
          assemblyBlockersFr={[]}
          jobs={[newerFailedRender]}
          isFixture={false}
          localMediaMissing={false}
          lastRenderBlockedError={null}
          onStartPreview={vi.fn().mockResolvedValue(null)}
          onStartFinal={vi.fn().mockResolvedValue(null)}
          onCancelJob={vi.fn().mockResolvedValue(undefined)}
          onResolveFixtureBlocking={vi.fn()}
          onClearBlockedError={vi.fn()}
        />
      </MemoryRouter>,
    );
    expect(screen.getByRole("alert")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Fermer l'alerte d'erreur/i }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    // 3. shouldClearFailedJobAlert efface une erreur de rendu dès qu'un autre rendu réussit plus tard (mais pas s'il est plus ancien)
    const renderAlert = {
      jobId: oldFailedRender.job_id,
      action: "render_final",
      planId: null,
      clipCode: null,
      message: "Échec rendu final",
      finishedAtMs: Date.parse("2026-12-22T20:00:10Z"),
    };
    const earlierPreviewDone: Job = {
      ...oldFailedRender,
      job_id: "job_preview_done_old",
      action: "render_preview",
      kind: "render_preview",
      status: "SUCCEEDED",
      finished_at: "2026-12-22T19:55:00Z",
      error: null,
    };
    const laterPreviewDone: Job = {
      ...earlierPreviewDone,
      job_id: "job_preview_done_new",
      finished_at: "2026-12-22T20:05:00Z",
    };
    expect(shouldClearFailedJobAlert(renderAlert, [earlierPreviewDone])).toBe(false);
    expect(shouldClearFailedJobAlert(renderAlert, [laterPreviewDone])).toBe(true);
  });

  it("v1.3.1-fix-b: affiche la date/heure locale FR courte dans Version affichée lorsque updated_at est présent", () => {
    const baseFilmState = FIXTURE_FILM_STATES[EP01_ID]!;
    const baseDetail = FIXTURE_EPISODE_DETAILS[EP01_ID]!;
    const isoRender = "2026-12-22T22:04:00Z";
    const isoPreview = "2026-12-22T21:15:00Z";
    const isoScene = "2026-12-22T20:30:00Z";
    const expectedRenderDate = formatShortDateFr(isoRender);
    const expectedPreviewDate = formatShortDateFr(isoPreview);
    const expectedSceneDate = formatShortDateFr(isoScene);
    expect(expectedRenderDate).toMatch(/^\d{2}\/\d{2} \d{2}:\d{2}$/);
    expect(expectedPreviewDate).toMatch(/^\d{2}\/\d{2} \d{2}:\d{2}$/);
    expect(expectedSceneDate).toMatch(/^\d{2}\/\d{2} \d{2}:\d{2}$/);

    const datedFilmState = {
      ...baseFilmState,
      renders: baseFilmState.renders.map((r, idx) =>
        idx === 0 ? { ...r, updated_at: isoRender } : r,
      ),
      preview: baseFilmState.preview
        ? { ...baseFilmState.preview, updated_at: isoPreview }
        : null,
      scene_previews: (baseFilmState.scene_previews ?? []).map((sp) => ({
        ...sp,
        updated_at: isoScene,
      })),
    };

    render(
      <MemoryRouter>
        <FilmPlayerSection
          projectId={baseDetail.project_id}
          episodeId={baseDetail.episode_id}
          episodeDetail={baseDetail}
          filmState={datedFilmState}
          isFixture={true}
          canStreamCompanion={false}
        />
      </MemoryRouter>,
    );

    const select = screen.getByLabelText(/Version affichée/i) as HTMLSelectElement;
    const options = Array.from(select.options).map((o) => o.textContent ?? "");
    expect(options.some((t) => t.includes(`Film final V2 (Dernière) · ${expectedRenderDate}`))).toBe(true);
    expect(options.some((t) => t.includes(`Aperçu rapide · ${expectedPreviewDate}`))).toBe(true);
    expect(options.some((t) => t.includes(`Aperçu scène SC02 · ${expectedSceneDate}`))).toBe(true);
  });
});
