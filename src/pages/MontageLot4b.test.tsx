import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import { ReadOnlyClipDetails } from "../components/montage/ReadOnlyClipDetails";
import type { EpisodeDetailResponse } from "../contracts/companionSchemas";
import { StudioProvider } from "../hooks/useStudioStore";
import {
  EP01_ID,
  FIXTURE_BIBLES,
  FIXTURE_CLOSURE_STATES,
  FIXTURE_EPISODE_DETAILS,
  FIXTURE_FILM_STATES,
  FIXTURE_PREFLIGHT,
  FIXTURE_PROJECTS,
  FIXTURE_SFX_LIBRARY,
} from "../lib/fixtureData";
import { buildFixtureMontagePlanState } from "../lib/montagePlanFixture";

function renderLot4bApp(initialRoute = "/montage") {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <StudioProvider>
        <App />
      </StudioProvider>
    </MemoryRouter>,
  );
}

function makeJsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function installConnectedPcFetchMock(options: {
  detail: EpisodeDetailResponse;
  onPatchMontagePlan?: (body: unknown) => Response;
  onAiPropose?: (body: unknown) => Response;
  onAiApply?: (body: unknown) => Response;
}) {
  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input.toString();
    const path = new URL(url).pathname;
    const method = (init?.method ?? "GET").toUpperCase();

    if (path === "/api/health") {
      return makeJsonResponse({
        status: "ok",
        service: "pilotage-videos-companion",
        version: "1.2.0",
        port: 5185,
        timestamp: "2026-12-16T10:00:00Z",
        jobs_running: 0,
      });
    }
    if (path === "/api/projects") return makeJsonResponse(FIXTURE_PROJECTS);
    if (path === "/api/preflight") return makeJsonResponse(FIXTURE_PREFLIGHT);
    if (path === "/api/jobs") return makeJsonResponse({ jobs: [] });
    if (path === "/api/sfx/library") return makeJsonResponse(FIXTURE_SFX_LIBRARY);
    if (path === "/api/flow/inbox") return makeJsonResponse({ configured: true, available: true, files: [] });
    if (path.endsWith("/episodes")) {
      return makeJsonResponse({
        project_id: "chasse-brume",
        is_draft: false,
        work_media_exists: true,
        orphan_lock: false,
        orphan_lock_episode_dir: null,
        episodes: [{
          episode_id: EP01_ID,
          episode_dir: EP01_ID,
          episode_code: "Ep01",
          title: options.detail.title,
          created_date: "2026-11-25",
          episode_status: "En cours",
          local_media_missing: false,
          has_bible_draft_dir: false,
          is_legacy_without_bible_draft: true,
          plan_count: options.detail.plans.length,
          final_video_count: 1,
          latest_final_rel_path: null,
          trial_of: null,
        }],
      });
    }
    if (path.endsWith("/bible")) return makeJsonResponse(FIXTURE_BIBLES["chasse-brume"]);
    if (path.endsWith(`/episodes/${EP01_ID}`)) return makeJsonResponse(options.detail);
    if (path.endsWith("/story")) {
      return makeJsonResponse({ project_id: "chasse-brume", episode_id: EP01_ID, documents: {}, readonly_artefacts: [] });
    }
    if (path.endsWith("/references")) {
      return makeJsonResponse({ project_id: "chasse-brume", episode_id: EP01_ID, references: [] });
    }
    if (path.endsWith("/references/variants")) {
      return makeJsonResponse({ project_id: "chasse-brume", episode_id: EP01_ID, variants_dir_rel_path: "refs", variants: [] });
    }
    if (path.endsWith("/inspirations")) {
      return makeJsonResponse({ project_id: "chasse-brume", episode_id: EP01_ID, inspirations: [] });
    }
    if (path.endsWith("/film")) {
      return makeJsonResponse(FIXTURE_FILM_STATES[EP01_ID]);
    }
    if (path.endsWith("/closure")) {
      return makeJsonResponse(FIXTURE_CLOSURE_STATES[EP01_ID]);
    }
    if (path.endsWith("/montage-plan") && method === "PATCH" && options.onPatchMontagePlan) {
      return options.onPatchMontagePlan(init?.body ? JSON.parse(String(init.body)) : {});
    }
    if (path.endsWith("/montage-plan/ai-propose") && method === "POST" && options.onAiPropose) {
      return options.onAiPropose(init?.body ? JSON.parse(String(init.body)) : {});
    }
    if (path.endsWith("/montage-plan/ai-apply") && method === "POST" && options.onAiApply) {
      return options.onAiApply(init?.body ? JSON.parse(String(init.body)) : {});
    }
    return makeJsonResponse({ error: "not_found", message: `Unhandled ${method} ${path}` }, 404);
  });
}

describe("Lot 4b — Plan de Montage déclaratif H & Consigne au monteur IA", () => {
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

  it("1. Édition manuelle H & verrous métier : scène 1 sans fondu au blanc, 1er clip désactivé, avertissement face_camera et PATCH", async () => {
    window.history.replaceState({}, "", "/#/montage");
    const detail: EpisodeDetailResponse = JSON.parse(
      JSON.stringify(FIXTURE_EPISODE_DETAILS[EP01_ID]!),
    ) as EpisodeDetailResponse;

    const patchPayloads: unknown[] = [];
    const pcFetch = installConnectedPcFetchMock({
      detail,
      onPatchMontagePlan: (body) => {
        patchPayloads.push(body);
        return makeJsonResponse({
          status: "ok",
          episode_id: EP01_ID,
          montage_plan: buildFixtureMontagePlanState(detail, [], true),
          changes: [],
          can_undo_montage_plan: true,
          warnings: [],
        });
      },
    });
    vi.stubGlobal("fetch", pcFetch);

    renderLot4bApp("/montage");
    await screen.findByText(/Clip 1 \(C001\)/i);

    fireEvent.click(screen.getByRole("tab", { name: /Fiche & réglages/i }));

    // Scène 1 : "Fondu au blanc" absent
    const sceneTrSelect = screen.getByLabelText(/Transition d'entrée de la scène/i);
    expect(within(sceneTrSelect).queryByRole("option", { name: /Fondu au blanc/i })).toBeNull();
    expect(within(sceneTrSelect).getByRole("option", { name: /Fondu au noir/i })).toBeInTheDocument();

    // 1er clip de la scène (C001) : transition avec le clip précédent désactivée
    const clipTrSelect = screen.getByLabelText(/Transition avec le clip précédent/i);
    expect(clipTrSelect).toBeDisabled();

    // Modification d'intensité musicale de la scène appelle PATCH .../montage-plan
    const intensitySelect = screen.getByLabelText(/Intensité musicale/i);
    fireEvent.change(intensitySelect, { target: { value: "forte" } });
    await waitFor(() => {
      expect(patchPayloads).toContainEqual({
        scenes: [{ scene_id: "SC01", intensite_musicale: "forte" }],
      });
    });

    // Sélectionner C004 (face_camera / LIPSYNC_LOCAL) -> note douce face caméra affichée
    fireEvent.click(screen.getAllByRole("button", { name: /C004/i })[0]!);
    expect(
      screen.getByText(/la synchro labiale reste préservée, le chevauchement s'applique aux ambiances/i),
    ).toBeInTheDocument();
  });

  it("2. Cycle complet Consigne au monteur IA : proposer sans muter -> diff lisible -> appliquer -> annuler", async () => {
    renderLot4bApp("/montage");
    await screen.findByText(/Clip 1 \(C001\)/i);

    fireEvent.click(screen.getByRole("button", { name: /Consigne au monteur IA/i }));

    const undoBtn = screen.getByRole("button", { name: /Annuler la dernière modification/i });
    expect(undoBtn).toBeDisabled();

    const textarea = screen.getByLabelText(/Décrivez l'intention souhaitée en français/i);
    fireEvent.change(textarea, {
      target: { value: "Ouvrir sur un fondu au noir avec une respiration appuyée." },
    });

    fireEvent.click(screen.getByRole("button", { name: /Proposer des réglages/i }));

    const diffRegion = await screen.findByRole("region", { name: /Aperçu des réglages proposés/i });
    expect(within(diffRegion).getByText(/Scène 1 · Plage de Galets Noirs/i)).toBeInTheDocument();
    expect(within(diffRegion).getAllByText(/Coupe franche/i).length).toBeGreaterThanOrEqual(1);
    expect(within(diffRegion).getAllByText(/Fondu au noir/i).length).toBeGreaterThanOrEqual(1);

    // Aucune mutation préalable avant clic "Appliquer"
    fireEvent.click(screen.getByRole("tab", { name: /Fiche & réglages/i }));
    expect(
      (screen.getByLabelText(/Transition d'entrée de la scène/i) as HTMLSelectElement).value,
    ).toBe("coupe_franche");
    expect(undoBtn).toBeDisabled();

    // Appliquer les réglages -> plan mis à jour + bouton Annuler activé
    fireEvent.click(screen.getByRole("button", { name: /Appliquer ces réglages/i }));
    await waitFor(() => {
      expect(
        (screen.getByLabelText(/Transition d'entrée de la scène/i) as HTMLSelectElement).value,
      ).toBe("fondu_au_noir");
      expect(undoBtn).toBeEnabled();
    });

    // Annuler -> restaure l'état précédent
    fireEvent.click(undoBtn);
    await waitFor(() => {
      expect(
        (screen.getByLabelText(/Transition d'entrée de la scène/i) as HTMLSelectElement).value,
      ).toBe("coupe_franche");
      expect(undoBtn).toBeDisabled();
    });
  });

  it("3. Refus propre hors clé API (HTTP 503, DEC-18) : alerte FR renvoyant vers sélecteurs manuels et zéro appel apply", async () => {
    window.history.replaceState({}, "", "/#/montage");
    const detail = FIXTURE_EPISODE_DETAILS[EP01_ID]!;
    const applyCalls: unknown[] = [];

    const pcFetch = installConnectedPcFetchMock({
      detail,
      onAiPropose: () =>
        makeJsonResponse(
          {
            error: "ai_unavailable",
            message: "Le monteur IA est indisponible sans clé API configurée. Utilisez les sélecteurs manuels sobres.",
          },
          503,
        ),
      onAiApply: (body) => {
        applyCalls.push(body);
        return makeJsonResponse({ error: "unexpected" }, 500);
      },
    });
    vi.stubGlobal("fetch", pcFetch);

    renderLot4bApp("/montage");
    await screen.findByText(/Clip 1 \(C001\)/i);

    fireEvent.click(screen.getByRole("button", { name: /Consigne au monteur IA/i }));
    fireEvent.change(screen.getByLabelText(/Décrivez l'intention souhaitée en français/i), {
      target: { value: "Ralentir le rythme." },
    });
    fireEvent.click(screen.getByRole("button", { name: /Proposer des réglages/i }));

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toMatch(/sélecteurs manuels/i);
    expect(applyCalls).toHaveLength(0);
  });

  it("4. Zéro jargon technique dans les libellés rendus (sélecteurs H & diff IA)", async () => {
    renderLot4bApp("/montage");
    await screen.findByText(/Clip 1 \(C001\)/i);

    fireEvent.click(screen.getByRole("tab", { name: /Fiche & réglages/i }));
    const inspector = screen.getByRole("complementary", { name: /Inspecteur du clip/i });
    const text = inspector.textContent ?? "";

    expect(text).not.toMatch(/REF_PERSO_|REF_DECOR_|SC01_PL01|fondu_enchaine|silence_appuye|heriter_scene/);
  });

  it("5. Consultation mobile lecture seule : ReadOnlyClipDetails affiche les réglages H en français sans contrôle d'édition", () => {
    const plan = FIXTURE_EPISODE_DETAILS[EP01_ID]!.plans[1]!;
    const { container } = render(
      <MemoryRouter>
        <ReadOnlyClipDetails
          projectId="chasse-brume"
          episodeId={EP01_ID}
          plan={{
            ...plan,
            transition_montage: "fondu_enchaine",
            chevauchement_sonore: "son_en_avance",
            respiration: "silence_appuye",
            accent_musical: "montee_emotionnelle",
          }}
          resolvedVoiceUrl={null}
          episodeReferenceVariants={[]}
        />
      </MemoryRouter>,
    );

    const heading = screen.getByText("Plan de montage");
    const planCard = heading.closest("div")!;
    expect(within(planCard).getByText("Fondu enchaîné")).toBeInTheDocument();
    expect(within(planCard).getByText("Son en avance")).toBeInTheDocument();
    expect(within(planCard).getByText("Silence appuyé")).toBeInTheDocument();
    expect(within(planCard).getByText("Montée émotionnelle")).toBeInTheDocument();
    expect(planCard.querySelectorAll("select, input, textarea")).toHaveLength(0);

    const rendered = container.textContent ?? "";
    expect(rendered).not.toMatch(/fondu_enchaine|son_en_avance|silence_appuye|montee_emotionnelle/);
  });
});
