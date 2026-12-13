import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import { TimelinePanel } from "../components/montage/TimelinePanel";
import fixtureDump from "../contracts/__fixtures__/companion_contract_dump.json";
import type { EpisodeDetailResponse, Job } from "../contracts/companionSchemas";
import { StudioProvider, useStudioStore } from "../hooks/useStudioStore";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function buildLot4EpisodeDetail(): EpisodeDetailResponse {
  const base = fixtureDump.episode_detail as unknown as EpisodeDetailResponse;
  const basePlan = base.plans[0]!;
  const cutPlan = base.plans[1]!;

  return {
    ...base,
    scenes: [
      {
        scene_id: "SC01",
        acte: 1,
        titre: "La Plage",
        atmosphere: "Brume froide",
      },
      {
        scene_id: "SC02",
        acte: 2,
        titre: "Le Môle",
        atmosphere: "Silence côtier",
      },
    ],
    plans: [
      {
        ...basePlan,
        index_1based: 1,
        index_c: "C001",
        clip_code: "C001",
        plan_id: "SC01_PL01",
        scene_id: "SC01",
        acte: 1,
        is_cut: false,
        statut_sync: "OK",
        has_keyframe: true,
        keyframe_rel_path: "02_KEYFRAMES/SC01_PL01_keyframe.png",
        keyframe_media_url: "/api/media/chasse-brume/ep01/02_KEYFRAMES/SC01_PL01_keyframe.png",
      },
      {
        ...basePlan,
        index_1based: 2,
        index_c: "C002",
        clip_code: "C002",
        plan_id: "SC01_PL02",
        scene_id: "SC01",
        acte: 1,
        is_cut: false,
        statut_sync: "CALIBRE_MOTS",
        description_visuelle: "Clip actif 2 sans image clé.",
        has_keyframe: false,
        keyframe_rel_path: null,
        keyframe_media_url: null,
      },
      {
        ...basePlan,
        index_1based: 3,
        index_c: "C003",
        clip_code: "C003",
        plan_id: "SC01_PL03",
        scene_id: "SC01",
        acte: 1,
        is_cut: false,
        statut_sync: "CALIBRE_MOTS",
        description_visuelle: "Clip actif 3 sans image clé.",
        has_keyframe: false,
        keyframe_rel_path: null,
        keyframe_media_url: null,
      },
      {
        ...cutPlan,
        index_1based: 4,
        index_c: "C004",
        clip_code: "C004",
        plan_id: "SC01_PL04",
        scene_id: "SC01",
        acte: 1,
        is_cut: true,
        statut_sync: "COUPE",
        description_visuelle: "Clip coupé sans image clé.",
        has_keyframe: false,
        keyframe_rel_path: null,
        keyframe_media_url: null,
      },
      {
        ...basePlan,
        index_1based: 5,
        index_c: "C005",
        clip_code: "C005",
        plan_id: "SC02_PL01",
        scene_id: "SC02",
        acte: 2,
        is_cut: false,
        statut_sync: "OK",
        description_visuelle: "Clip SC02 déjà pourvu.",
        has_keyframe: true,
        keyframe_rel_path: "02_KEYFRAMES/SC02_PL01_keyframe.png",
        keyframe_media_url: "/api/media/chasse-brume/ep01/02_KEYFRAMES/SC02_PL01_keyframe.png",
      },
    ],
  };
}

function renderMontageApp(initialRoute = "/montage") {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <StudioProvider>
        <App />
      </StudioProvider>
    </MemoryRouter>,
  );
}

describe("Lot 4 REX-PV-11 — Images clés manquantes par scène (PC mocké)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    window.history.replaceState({}, "", "/");
  });

  it("counts only active clips without keyframe (ignoring COUPE and keyframed clips), runs batch job with JobProgressCard, and hides button when 0 missing", async () => {
    window.history.replaceState({}, "", "/#/montage");

    let currentDetail = buildLot4EpisodeDetail();
    let currentJobs: Job[] = [];
    let batchPollCount = 0;
    const batchPostUrls: string[] = [];

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input.toString();
      const method = (init?.method ?? "GET").toUpperCase();

      if (url.endsWith("/api/health")) {
        return jsonResponse(fixtureDump.health);
      }
      if (url.includes("/api/preflight")) {
        return jsonResponse(fixtureDump.preflight);
      }
      if (url.endsWith("/api/projects")) {
        return jsonResponse(fixtureDump.projects);
      }
      if (url.endsWith("/episodes")) {
        return jsonResponse(fixtureDump.episodes);
      }
      if (url.includes("/episodes/") && url.endsWith("/film")) {
        return jsonResponse(fixtureDump.film_state);
      }
      if (url.includes("/episodes/") && url.endsWith("/closure")) {
        return jsonResponse(fixtureDump.closure_state);
      }
      if (url.includes("/references/variants")) {
        return jsonResponse({
          project_id: currentDetail.project_id,
          episode_id: currentDetail.episode_id,
          variants_dir_rel_path: "00_BRIEF_ET_LORE/references/variants",
          variants: [],
        });
      }
      if (url.includes("/episodes/") && method === "GET" && !url.includes("/bible")) {
        return jsonResponse(currentDetail);
      }
      if (url.endsWith("/bible")) {
        return jsonResponse(fixtureDump.bible);
      }
      if (url.endsWith("/api/sfx/library")) {
        return jsonResponse(fixtureDump.sfx_library.library);
      }
      if (url.includes("/api/flow-inbox")) {
        return jsonResponse(fixtureDump.flow_inbox);
      }
      if (url.endsWith("/api/jobs")) {
        if (currentJobs.length > 0 && currentJobs[0]?.status === "RUNNING") {
          batchPollCount += 1;
          if (batchPollCount >= 1) {
            currentJobs = [
              {
                ...(fixtureDump.scene_keyframes_batch.job as unknown as Job),
                job_id: currentJobs[0].job_id,
                status: "SUCCEEDED",
                cancellable: false,
              },
            ];
            currentDetail = {
              ...currentDetail,
              plans: currentDetail.plans.map((p) =>
                p.scene_id === "SC01" && !p.is_cut
                  ? {
                      ...p,
                      has_keyframe: true,
                      keyframe_rel_path: `02_KEYFRAMES/${p.plan_id}_keyframe.png`,
                      keyframe_media_url: `/api/media/chasse-brume/ep01/02_KEYFRAMES/${p.plan_id}_keyframe.png`,
                    }
                  : p,
              ),
            };
          }
        }
        return jsonResponse({ jobs: currentJobs });
      }
      if (url.includes("/scenes/SC01/generate-missing-keyframes") && method === "POST") {
        batchPostUrls.push(url);
        const runningJob: Job = {
          ...(fixtureDump.scene_keyframes_batch.job as unknown as Job),
          job_id: "job_pc_lot4_001",
          status: "RUNNING",
          cancellable: true,
          exit_code: null,
          finished_at: null,
          result: null,
          metadata: {
            ...fixtureDump.scene_keyframes_batch.job.metadata,
            episode_id: currentDetail.episode_id,
            scene_id: "SC01",
            progress_pct: 50,
            stage_label: "Image clé 1/2 (C002)",
          },
        };
        currentJobs = [runningJob];
        return jsonResponse(runningJob, 202);
      }

      return jsonResponse({ error: "not_found", message: `Unhandled ${method} ${url}` }, 404);
    });

    vi.stubGlobal("fetch", fetchMock);

    const { container } = renderMontageApp("/montage");

    // SC01 has 2 active missing keyframes (C002, C003), 1 active with keyframe (C001), 1 COUPE (C004)
    const sc01Btn = await screen.findByRole("button", {
      name: /Générer les images clés manquantes \(2\) pour la scène SC01/i,
    });
    expect(sc01Btn).toBeEnabled();
    expect(sc01Btn).toHaveTextContent("Générer les images clés manquantes (2)");

    // SC02 has 0 missing keyframes -> button strictly absent
    expect(
      screen.queryByRole("button", {
        name: /Générer les images clés manquantes.*SC02/i,
      }),
    ).not.toBeInTheDocument();

    fireEvent.click(sc01Btn);

    await waitFor(() => {
      expect(batchPostUrls).toHaveLength(1);
      expect(screen.getByText(/Génération des images clés \(SC01\)/i)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /^Annuler$/i })).toBeInTheDocument();
    });

    // After polling completes, episode refreshes and button disappears (0 missing)
    await waitFor(
      () => {
        expect(
          screen.queryByRole("button", {
            name: /Générer les images clés manquantes/i,
          }),
        ).not.toBeInTheDocument();
      },
      { timeout: 4000 },
    );

    const text = container.textContent ?? "";
    expect(text).not.toContain("scene_keyframes_batch");
    expect(text).not.toContain("€");
    expect(text).not.toContain("$");
    expect(text).not.toMatch(/powershell/i);
  });

  it("displays a clear French error alert on HTTP 409 conflict without crashing or losing state", async () => {
    window.history.replaceState({}, "", "/#/montage");

    const currentDetail = buildLot4EpisodeDetail();

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input.toString();
      const method = (init?.method ?? "GET").toUpperCase();

      if (url.endsWith("/api/health")) return jsonResponse(fixtureDump.health);
      if (url.includes("/api/preflight")) return jsonResponse(fixtureDump.preflight);
      if (url.endsWith("/api/projects")) return jsonResponse(fixtureDump.projects);
      if (url.endsWith("/episodes")) return jsonResponse(fixtureDump.episodes);
      if (url.includes("/episodes/") && url.endsWith("/film")) return jsonResponse(fixtureDump.film_state);
      if (url.includes("/episodes/") && url.endsWith("/closure")) return jsonResponse(fixtureDump.closure_state);
      if (url.includes("/references/variants")) {
        return jsonResponse({
          project_id: currentDetail.project_id,
          episode_id: currentDetail.episode_id,
          variants_dir_rel_path: "00_BRIEF_ET_LORE/references/variants",
          variants: [],
        });
      }
      if (url.includes("/episodes/") && method === "GET" && !url.includes("/bible")) {
        return jsonResponse(currentDetail);
      }
      if (url.endsWith("/bible")) return jsonResponse(fixtureDump.bible);
      if (url.endsWith("/api/sfx/library")) return jsonResponse(fixtureDump.sfx_library.library);
      if (url.includes("/api/flow-inbox")) return jsonResponse(fixtureDump.flow_inbox);
      if (url.endsWith("/api/jobs")) return jsonResponse({ jobs: [] });
      if (url.includes("/scenes/SC01/generate-missing-keyframes") && method === "POST") {
        return jsonResponse(fixtureDump.scene_keyframes_batch.conflict_409, 409);
      }
      return jsonResponse({ error: "not_found", message: `Unhandled ${method} ${url}` }, 404);
    });

    vi.stubGlobal("fetch", fetchMock);

    renderMontageApp("/montage");

    const sc01Btn = await screen.findByRole("button", {
      name: /Générer les images clés manquantes \(2\) pour la scène SC01/i,
    });
    fireEvent.click(sc01Btn);

    await waitFor(() => {
      const alert = screen.getByRole("alert");
      expect(alert).toHaveTextContent(/Aucune image clé manquante sur la scène SC01/i);
    });

    // State preserved: clips still visible
    expect(screen.getByText("4 clips actifs")).toBeInTheDocument();
  });

  it("hides the batch button in consultation_drive mode even when active clips lack keyframes", async () => {
    window.history.replaceState({}, "", "/?fixture=1#/montage");
    const fetchSpy = vi.fn(() => Promise.reject(new Error("Network forbidden in fixture mode")));
    vi.stubGlobal("fetch", fetchSpy);

    const detailWithMissing = buildLot4EpisodeDetail();
    const activePlans = detailWithMissing.plans.filter((p) => !p.is_cut);

    render(
      <MemoryRouter initialEntries={["/montage"]}>
        <StudioProvider>
          <TimelinePanel
            episodeDetail={detailWithMissing}
            activePlans={activePlans}
            selectedPlanId={activePlans[0]!.plan_id}
            previewedDiscarded={null}
            readOnly={true}
            onSelectPlan={() => {}}
            onSelectAudioTrack={() => {}}
          />
        </StudioProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText(/SC01 — La Plage/i)).toBeInTheDocument();
    expect(screen.getByText(/3 clips/i)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Générer les images clés manquantes/i }),
    ).not.toBeInTheDocument();
  });
});

function Fixture409Trigger() {
  const { runSceneMissingKeyframesBatch } = useStudioStore();
  return (
    <button
      type="button"
      onClick={() => {
        void runSceneMissingKeyframesBatch("SC01").catch((err: unknown) => {
          const el = document.getElementById("fixture-409-out");
          if (el) {
            el.textContent = err instanceof Error ? err.message : String(err);
          }
        });
      }}
    >
      Tester lot vide fixture
    </button>
  );
}

describe("Lot 4 REX-PV-11 — Mode fixture (?fixture=1)", () => {
  let fetchSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    window.history.replaceState({}, "", "/?fixture=1#/montage");
    fetchSpy = vi.fn(() => Promise.reject(new Error("Network forbidden in fixture mode")));
    vi.stubGlobal("fetch", fetchSpy);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    window.history.replaceState({}, "", "/");
  });

  it("hides batch button when 0 keyframes are missing in fixture mode and throws 409 if invoked directly", async () => {
    render(
      <MemoryRouter initialEntries={["/montage"]}>
        <StudioProvider>
          <Fixture409Trigger />
          <div id="fixture-409-out" />
          <App />
        </StudioProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText("20 clips actifs")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Générer les images clés manquantes/i }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Tester lot vide fixture/i }));

    await waitFor(() => {
      expect(document.getElementById("fixture-409-out")?.textContent).toMatch(
        /Aucune image clé manquante sur la scène SC01/i,
      );
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
