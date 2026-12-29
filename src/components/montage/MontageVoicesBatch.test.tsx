import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../../App";
import fixtureDump from "../../contracts/__fixtures__/companion_contract_dump.json";
import type { Job } from "../../contracts/companionSchemas";
import { StudioProvider } from "../../hooks/useStudioStore";
import { STUDIO_ACTIVE_SELECTION_KEY } from "../../lib/activeSelectionStorage";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function buildTestEnvironment(terminalStatus: "SUCCEEDED" | "FAILED") {
  const baseProj = fixtureDump.projects.projects.find((p) => !p.is_draft);
  if (!baseProj) {
    throw new Error("Fixture project manquant dans companion_contract_dump.json");
  }
  const projectId = "proj-voices";
  const episodeId = "ep-voices";
  const proj = { ...baseProj, project_id: projectId, display_name: "Projet Voix", lock: null };
  const ep = {
    ...fixtureDump.episodes.episodes[0],
    episode_id: episodeId,
    episode_dir: episodeId,
    title: "Épisode Voix",
  };
  const basePlan = fixtureDump.episode_detail.plans[0];
  if (!basePlan) {
    throw new Error("Fixture plan manquant dans companion_contract_dump.json");
  }
  const plannedPlan = {
    ...basePlan,
    plan_id: "P001",
    clip_code: "C001",
    is_cut: false,
    statut_sync: "A_FAIRE",
    dialogue: "Bonjour à tous !",
    voice_status: "planned",
    audio_badge_mode: "voice_missing",
    audio_rel_paths: [] as string[],
    voice_url: null,
  };
  const generatedPlan = {
    ...plannedPlan,
    voice_status: "generated",
    audio_badge_mode: "voice_ready",
    audio_rel_paths: ["03_VOIX/C001.wav"],
    voice_url: `/api/media/${projectId}/${episodeId}/03_VOIX/C001.wav`,
  };
  const detailPlanned = {
    ...fixtureDump.episode_detail,
    project_id: projectId,
    episode_id: episodeId,
    episode_dir: episodeId,
    title: "Épisode Voix",
    plans: [plannedPlan],
  };
  const detailGenerated = {
    ...detailPlanned,
    plans: [generatedPlan],
  };

  let jobsList: Job[] = [];
  let jobPollsAfterStart = 0;
  let voicesStarted = false;
  let detailRefreshDone = false;

  const runningJob: Job = {
    job_id: "job_voices_1",
    action: "generate_missing_voices",
    kind: "generate_missing_voices",
    status: "RUNNING",
    resumable: false,
    cancellable: true,
    exit_code: null,
    created_at: new Date().toISOString(),
    started_at: new Date().toISOString(),
    finished_at: null,
    lines: ["Génération en cours..."],
    next_line: 1,
    result: null,
    error: null,
    metadata: {
      project_id: projectId,
      episode_id: episodeId,
      progress_pct: 50,
      stage_label: "Génération des voix",
    },
  };

  const fetchSpy = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url =
      typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    const method = (init?.method ?? "GET").toUpperCase();

    if (url.includes("/api/health")) {
      return jsonResponse(fixtureDump.health);
    }
    if (url.includes("/api/preflight")) {
      return jsonResponse(fixtureDump.preflight);
    }
    if (url.includes("/api/sfx/library")) {
      return jsonResponse(fixtureDump.sfx_library.library);
    }
    if (url.includes("/api/flow-inbox")) {
      return jsonResponse(fixtureDump.flow_inbox);
    }
    if (url.endsWith("/api/projects")) {
      return jsonResponse({ ...fixtureDump.projects, projects: [proj] });
    }
    if (url.endsWith(`/api/projects/${projectId}/episodes`)) {
      return jsonResponse({ ...fixtureDump.episodes, project_id: projectId, episodes: [ep] });
    }
    if (url.endsWith(`/api/projects/${projectId}/bible`)) {
      return jsonResponse({ ...fixtureDump.bible, project_id: projectId });
    }
    if (
      url.endsWith(`/api/projects/${projectId}/episodes/${episodeId}/voices/generate-missing`) &&
      method === "POST"
    ) {
      voicesStarted = true;
      jobsList = [runningJob];
      return jsonResponse({
        started: true,
        job: runningJob,
        total_missing: 1,
        skipped_count: 0,
      });
    }
    if (url.includes("/api/jobs")) {
      if (voicesStarted) {
        jobPollsAfterStart += 1;
        if (jobPollsAfterStart >= 1) {
          if (terminalStatus === "SUCCEEDED") {
            detailRefreshDone = true;
            jobsList = [
              {
                ...runningJob,
                status: "SUCCEEDED",
                cancellable: false,
                exit_code: 0,
                finished_at: new Date().toISOString(),
                lines: ["1 voix générée."],
                next_line: 1,
              },
            ];
          } else {
            jobsList = [
              {
                ...runningJob,
                status: "FAILED",
                cancellable: false,
                exit_code: 1,
                finished_at: new Date().toISOString(),
                error: "Quota voix atteint",
                lines: ["Quota voix atteint"],
                next_line: 1,
              },
            ];
          }
        }
      }
      return jsonResponse({ jobs: jobsList });
    }
    if (url.endsWith(`/api/projects/${projectId}/episodes/${episodeId}`)) {
      return jsonResponse(detailRefreshDone ? detailGenerated : detailPlanned);
    }
    if (url.includes(`/api/projects/${projectId}/episodes/${episodeId}/film`)) {
      return jsonResponse(fixtureDump.film_state);
    }
    if (url.includes(`/api/projects/${projectId}/episodes/${episodeId}/closure`)) {
      return jsonResponse(fixtureDump.closure_state);
    }
    if (url.includes(`/api/projects/${projectId}/episodes/${episodeId}/references/variants`)) {
      return jsonResponse({ ok: true, variants: [] });
    }
    return jsonResponse({ error: "not_found", message: `Unmocked ${url}` }, 404);
  });

  window.localStorage.setItem(
    STUDIO_ACTIVE_SELECTION_KEY,
    JSON.stringify({ projectId, episodeId }),
  );
  vi.stubGlobal("fetch", fetchSpy);
}

describe("MontageHeader — fin de lot Générer les voix manquantes (REX-PV-87)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState({}, "", "/#/montage");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    window.localStorage.clear();
    window.history.replaceState({}, "", "/");
  });

  it("REX-PV-87 (nominal): passe de RUNNING à SUCCEEDED, rafraîchit les plans sans F5 et remplace le bandeau lancée", async () => {
    buildTestEnvironment("SUCCEEDED");

    render(
      <MemoryRouter initialEntries={["/montage"]}>
        <StudioProvider>
          <App />
        </StudioProvider>
      </MemoryRouter>,
    );

    const launchBtn = await screen.findByRole("button", {
      name: /Générer les voix manquantes \(1\)/i,
    });
    fireEvent.click(launchBtn);

    expect(
      await screen.findByText(/Génération de 1 voix manquante lancée/i),
    ).toBeInTheDocument();

    await waitFor(
      () => {
        expect(screen.queryByText(/lancée/i)).not.toBeInTheDocument();
        expect(screen.getByText("Voix générées et synchronisées.")).toBeInTheDocument();
      },
      { timeout: 4000 },
    );

    await waitFor(
      () => {
        const refreshedBtn = screen.getByRole("button", {
          name: /^Générer les voix manquantes$/i,
        });
        expect(refreshedBtn).toBeDisabled();
      },
      { timeout: 4000 },
    );
    expect(screen.queryByText(/Voix à générer/i)).not.toBeInTheDocument();
  });

  it("REX-PV-87 (négatif): si le job échoue (FAILED), efface le bandeau vert lancée et affiche une alerte sobre", async () => {
    buildTestEnvironment("FAILED");

    render(
      <MemoryRouter initialEntries={["/montage"]}>
        <StudioProvider>
          <App />
        </StudioProvider>
      </MemoryRouter>,
    );

    const launchBtn = await screen.findByRole("button", {
      name: /Générer les voix manquantes \(1\)/i,
    });
    fireEvent.click(launchBtn);

    expect(
      await screen.findByText(/Génération de 1 voix manquante lancée/i),
    ).toBeInTheDocument();

    await waitFor(
      () => {
        expect(screen.queryByText(/lancée/i)).not.toBeInTheDocument();
        expect(screen.getByRole("alert")).toBeInTheDocument();
      },
      { timeout: 4000 },
    );
    expect(screen.getByRole("alert").textContent ?? "").toContain("Quota voix atteint");
  });
});
