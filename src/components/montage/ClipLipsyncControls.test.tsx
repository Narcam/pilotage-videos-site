import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import fixtureDump from "../../contracts/__fixtures__/companion_contract_dump.json";
import type {
  EpisodeDetailResponse,
  EpisodePlan,
} from "../../contracts/companionSchemas";
import { StudioProvider } from "../../hooks/useStudioStore";
import { EP01_ID, FIXTURE_EPISODE_DETAILS } from "../../lib/fixtureData";
import { ClipInspectorPanel } from "./ClipInspectorPanel";
import { ClipVideoPanel } from "./ClipVideoPanel";

interface RecordedRequest {
  url: string;
  method: string;
  body: Record<string, unknown> | null;
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function buildPlan(overrides: Partial<EpisodePlan> = {}): EpisodePlan {
  const baseDetail = FIXTURE_EPISODE_DETAILS[EP01_ID]!;
  const template = baseDetail.plans[0]!;
  return {
    ...template,
    plan_id: "SC01_PL01",
    clip_code: "C001",
    index_c: "C001",
    index_1based: 1,
    niveau_fabrication: "LIPSYNC_LOCAL",
    lipsync_required: true,
    has_flow_rush: true,
    has_lipsync: false,
    stale_lipsync: false,
    can_lipsync: true,
    has_before_after: false,
    duree_estimee_sec: 4,
    duree_cible_sec: 4,
    duree_rush_reelle_sec: 4,
    trim_start_sec: null,
    trim_end_sec: null,
    duree_audio_reelle_sec: 2.1,
    voice_offset_sec: 0,
    audio_lead_in_sec: 0,
    chevauchement_sonore: "aucun",
    dialogue: "Bonjour le monde.",
    dialogues: [
      {
        ordre: 1,
        locuteur: "Narrateur",
        replique: "Bonjour le monde.",
        emotion: null,
        duree_reelle_sec: 2.1,
      },
    ],
    audio_rel_paths: ["03_VOIX/SC01_PL01.wav"],
    ...overrides,
  };
}

function buildEpisodeDetail(plan: EpisodePlan): EpisodeDetailResponse {
  const baseDetail = FIXTURE_EPISODE_DETAILS[EP01_ID]!;
  return {
    ...baseDetail,
    project_id: fixtureDump.episode_detail.project_id,
    episode_id: fixtureDump.episode_detail.episode_id,
    plans: [plan],
    stale_lipsync_plan_ids: plan.stale_lipsync ? [plan.plan_id] : [],
  };
}

function stubCompanionFetch(
  initialDetail: EpisodeDetailResponse,
  flowCardOverride?: Record<string, unknown>,
) {
  const requests: RecordedRequest[] = [];
  let currentDetail = initialDetail;

  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input.toString();
    const method = (init?.method ?? "GET").toUpperCase();
    const body =
      typeof init?.body === "string" && init.body.length > 0
        ? (JSON.parse(init.body) as Record<string, unknown>)
        : null;

    if (method !== "GET") {
      requests.push({ url, method, body });
    }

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
    if (url.includes("/references")) {
      return jsonResponse({
        project_id: currentDetail.project_id,
        episode_id: currentDetail.episode_id,
        references: [],
      });
    }
    if (url.includes("/flow-card")) {
      if (flowCardOverride) {
        return jsonResponse(flowCardOverride);
      }
      return jsonResponse({ message: "not_needed" }, 404);
    }
    if (url.includes("/bible")) {
      return jsonResponse(fixtureDump.bible);
    }
    if (url.endsWith("/api/sfx/library")) {
      return jsonResponse(fixtureDump.sfx_library.library);
    }
    if (url.includes("/api/flow-inbox")) {
      return jsonResponse(fixtureDump.flow_inbox);
    }
    if (url.endsWith("/api/jobs")) {
      return jsonResponse({ jobs: [] });
    }
    if (url.includes("/episodes/") && method === "GET") {
      return jsonResponse(currentDetail);
    }
    if (url.includes("/acknowledge-lipsync") && method === "POST") {
      const updatedPlan = { ...currentDetail.plans[0]!, stale_lipsync: false };
      currentDetail = buildEpisodeDetail(updatedPlan);
      return jsonResponse({
        acknowledged: true,
        project_id: currentDetail.project_id,
        episode_id: currentDetail.episode_id,
        plan_id: updatedPlan.plan_id,
        clip_code: updatedPlan.clip_code,
        stale_lipsync: false,
        clip: updatedPlan,
      });
    }
    if (url.includes("/import-lipsync") && method === "POST") {
      const updatedPlan = {
        ...currentDetail.plans[0]!,
        has_lipsync: true,
        stale_lipsync: false,
      };
      currentDetail = buildEpisodeDetail(updatedPlan);
      return jsonResponse({
        imported: true,
        source_filename: String(body?.filename ?? "sync.mp4"),
        project_id: currentDetail.project_id,
        episode_id: currentDetail.episode_id,
        plan_id: updatedPlan.plan_id,
        clip_code: updatedPlan.clip_code,
        stale_lipsync: false,
        clip: updatedPlan,
      });
    }
    if (url.includes("/run-lipsync") && method === "POST") {
      return jsonResponse({
        id: "job-lipsync-1",
        kind: "lipsync_local",
        status: "running",
        progress_pct: 10,
        message: "Synchronisation en cours",
        project_id: currentDetail.project_id,
        episode_id: currentDetail.episode_id,
        plan_id: currentDetail.plans[0]!.plan_id,
      });
    }
    if (url.includes("/clips/") && method === "PATCH") {
      const nextOffset =
        typeof body?.voice_offset_sec === "number"
          ? body.voice_offset_sec
          : (currentDetail.plans[0]!.voice_offset_sec ?? 0);
      const updatedPlan = {
        ...currentDetail.plans[0]!,
        voice_offset_sec: nextOffset,
      };
      currentDetail = buildEpisodeDetail(updatedPlan);
      return jsonResponse({
        updated: true,
        project_id: currentDetail.project_id,
        episode_id: currentDetail.episode_id,
        plan_id: updatedPlan.plan_id,
        clip_code: updatedPlan.clip_code,
        clip: {},
        audio_natif_volume: updatedPlan.audio_natif_volume ?? 0,
        has_audio: updatedPlan.has_audio ?? false,
        face_side: updatedPlan.face_side ?? null,
        voice_offset_sec: nextOffset,
        stale_lipsync: updatedPlan.stale_lipsync,
        voice_fit: updatedPlan.voice_fit ?? {
          status: "ok",
          voice_duration_sec: 2.1,
          target_duration_sec: 4,
          delta_sec: 1.9,
          message_fr: "OK",
        },
      });
    }
    return jsonResponse({});
  });

  vi.stubGlobal("fetch", fetchMock);
  return { fetchMock, requests };
}

async function waitForStudioHydrated(
  fetchMock: ReturnType<typeof vi.fn>,
  episodeId: string,
) {
  await waitFor(() => {
    const called = fetchMock.mock.calls.some(([input]) => {
      const url = typeof input === "string" ? input : input.toString();
      return url.includes(`/episodes/${episodeId}`) && !url.endsWith("/film") && !url.endsWith("/closure");
    });
    expect(called).toBe(true);
  });
}

describe("Lot 5B — Contrôles de synchronisation labiale (REX-PV-91, 93, 94, 95)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    cleanup();
    window.history.replaceState({}, "", "/");
  });

  it("REX-PV-91 : affiche le bon sous-titre d'état et sa couleur selon has_lipsync et stale_lipsync", () => {
    const donePlan = buildPlan({ has_lipsync: true, stale_lipsync: false });
    const doneDetail = buildEpisodeDetail(donePlan);
    stubCompanionFetch(doneDetail);

    const { rerender } = render(
      <MemoryRouter initialEntries={["/montage"]}>
        <StudioProvider>
          <ClipInspectorPanel
            projectId={doneDetail.project_id}
            episodeId={doneDetail.episode_id}
            aspectRatio="16 / 9"
            plan={donePlan}
            readOnly={false}
            canLoadCompanionMedia={false}
            onAfterDiscard={() => undefined}
            onAfterRestore={() => undefined}
          />
        </StudioProvider>
      </MemoryRouter>,
    );

    const doneLabel = screen.getByText("Synchro labiale effectuée");
    expect(doneLabel).toHaveClass("text-[#34D399]");

    const stalePlan = buildPlan({ has_lipsync: true, stale_lipsync: true });
    rerender(
      <MemoryRouter initialEntries={["/montage"]}>
        <StudioProvider>
          <ClipInspectorPanel
            projectId={doneDetail.project_id}
            episodeId={doneDetail.episode_id}
            aspectRatio="16 / 9"
            plan={stalePlan}
            readOnly={false}
            canLoadCompanionMedia={false}
            onAfterDiscard={() => undefined}
            onAfterRestore={() => undefined}
          />
        </StudioProvider>
      </MemoryRouter>,
    );

    const staleLabel = screen.getByText("Synchro labiale à relancer");
    expect(staleLabel).toHaveClass("text-[#A78BFA]");

    const pendingPlan = buildPlan({ has_lipsync: false, stale_lipsync: false });
    rerender(
      <MemoryRouter initialEntries={["/montage"]}>
        <StudioProvider>
          <ClipInspectorPanel
            projectId={doneDetail.project_id}
            episodeId={doneDetail.episode_id}
            aspectRatio="16 / 9"
            plan={pendingPlan}
            readOnly={false}
            canLoadCompanionMedia={false}
            onAfterDiscard={() => undefined}
            onAfterRestore={() => undefined}
          />
        </StudioProvider>
      </MemoryRouter>,
    );

    const pendingLabel = screen.getByText("Synchro labiale requise sur ce clip");
    expect(pendingLabel).toHaveClass("text-[#F59E0B]");
  });

  it("REX-PV-93 : enregistre voice_offset_sec, alerte en cas de dépassement et désactive en J-Cut", async () => {
    const plan = buildPlan({
      voice_offset_sec: 0,
      duree_audio_reelle_sec: 2.1,
      duree_rush_reelle_sec: 4,
    });
    const detail = buildEpisodeDetail(plan);
    const { fetchMock, requests } = stubCompanionFetch(detail);

    const { rerender } = render(
      <MemoryRouter initialEntries={["/montage"]}>
        <StudioProvider>
          <ClipVideoPanel
            projectId={detail.project_id}
            episodeId={detail.episode_id}
            plan={plan}
            aspectRatio="16 / 9"
            readOnly={false}
            canLoadCompanionMedia={false}
          />
        </StudioProvider>
      </MemoryRouter>,
    );
    await waitForStudioHydrated(fetchMock, detail.episode_id);

    const input = screen.getByLabelText("Blanc avant le dialogue (s)");
    fireEvent.change(input, { target: { value: "1.2" } });

    const applyBtn = screen.getByRole("button", { name: "Appliquer" });
    await waitFor(() => {
      expect(applyBtn).not.toBeDisabled();
    });

    fireEvent.click(applyBtn);

    await waitFor(() => {
      const patchReq = requests.find(
        (r) => r.method === "PATCH" && r.url.includes("/clips/SC01_PL01"),
      );
      expect(patchReq).toBeDefined();
      expect(patchReq?.body).toEqual({ voice_offset_sec: 1.2 });
    });

    fireEvent.change(input, { target: { value: "2.5" } });
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toMatch(/dépassent la durée du clip/i);

    const jCutPlan = buildPlan({ audio_lead_in_sec: 0.5 });
    rerender(
      <MemoryRouter initialEntries={["/montage"]}>
        <StudioProvider>
          <ClipVideoPanel
            projectId={detail.project_id}
            episodeId={detail.episode_id}
            plan={jCutPlan}
            aspectRatio="16 / 9"
            readOnly={false}
            canLoadCompanionMedia={false}
          />
        </StudioProvider>
      </MemoryRouter>,
    );

    expect(screen.getByLabelText("Blanc avant le dialogue (s)")).toBeDisabled();
    expect(
      screen.getByText("Désactivé lorsqu'un chevauchement entrant (J-Cut) est actif."),
    ).toBeInTheDocument();
  });

  it("REX-PV-94 : acquitte la synchro actuelle, importe un .mp4 et rejette un .txt", async () => {
    const plan = buildPlan({
      has_lipsync: true,
      stale_lipsync: true,
      has_before_after: true,
    });
    const detail = buildEpisodeDetail(plan);
    const { fetchMock, requests } = stubCompanionFetch(detail);

    render(
      <MemoryRouter initialEntries={["/montage"]}>
        <StudioProvider>
          <ClipVideoPanel
            projectId={detail.project_id}
            episodeId={detail.episode_id}
            plan={plan}
            aspectRatio="16 / 9"
            readOnly={false}
            canLoadCompanionMedia={false}
          />
        </StudioProvider>
      </MemoryRouter>,
    );
    await waitForStudioHydrated(fetchMock, detail.episode_id);

    const keepBtn = screen.getByRole("button", { name: "Conserver la synchro actuelle" });
    fireEvent.click(keepBtn);

    await waitFor(() => {
      expect(
        requests.some((r) => r.method === "POST" && r.url.includes("/acknowledge-lipsync")),
      ).toBe(true);
    });
    expect(await screen.findByText("Synchronisation actuelle conservée.")).toBeInTheDocument();

    const fileInput = screen.getByLabelText(
      "Importer une vidéo déjà synchronisée (.mp4)",
    ) as HTMLInputElement;

    const txtFile = new File(["hello"], "notes.txt", { type: "text/plain" });
    fireEvent.change(fileInput, { target: { files: [txtFile] } });

    expect(
      await screen.findByText("Veuillez sélectionner un fichier vidéo au format .mp4."),
    ).toBeInTheDocument();
    expect(
      requests.some((r) => r.method === "POST" && r.url.includes("/import-lipsync")),
    ).toBe(false);

    const mp4File = new File([new Uint8Array([0, 1, 2, 3])], "sync_v2.mp4", {
      type: "video/mp4",
    });
    fireEvent.change(fileInput, { target: { files: [mp4File] } });

    await waitFor(() => {
      const importReq = requests.find(
        (r) => r.method === "POST" && r.url.includes("/import-lipsync"),
      );
      expect(importReq).toBeDefined();
      expect(importReq?.body?.filename).toBe("sync_v2.mp4");
      expect(typeof importReq?.body?.content_base64).toBe("string");
    });
  });

  it("REX-PV-95 : garde le bouton 'Resynchroniser ce clip' visible et déclenche run-lipsync", async () => {
    const plan = buildPlan({
      lipsync_required: true,
      has_lipsync: true,
      stale_lipsync: true,
      has_before_after: true,
    });
    const detail = buildEpisodeDetail(plan);
    const { fetchMock, requests } = stubCompanionFetch(detail);

    render(
      <MemoryRouter initialEntries={["/montage"]}>
        <StudioProvider>
          <ClipVideoPanel
            projectId={detail.project_id}
            episodeId={detail.episode_id}
            plan={plan}
            aspectRatio="16 / 9"
            readOnly={false}
            canLoadCompanionMedia={false}
          />
        </StudioProvider>
      </MemoryRouter>,
    );
    await waitForStudioHydrated(fetchMock, detail.episode_id);

    const resyncBtn = screen.getByRole("button", { name: "Resynchroniser ce clip" });
    expect(resyncBtn).toBeInTheDocument();
    fireEvent.click(resyncBtn);

    await waitFor(() => {
      expect(requests.some((r) => r.method === "POST" && r.url.includes("/run-lipsync"))).toBe(
        true,
      );
    });
  });

  it("REX-PV-90 : place le bouton de raccord avant la Carte Google Flow et affiche le badge quand needs_previous_last_frame est vrai", async () => {
    const plan = buildPlan({ can_extract_last_frame: true });
    const detail = buildEpisodeDetail(plan);
    const { fetchMock } = stubCompanionFetch(detail, {
      ...fixtureDump.flow_card,
      project_id: detail.project_id,
      episode_id: detail.episode_id,
      plan_id: plan.plan_id,
      clip_code: plan.clip_code,
      needs_previous_last_frame: true,
    });

    render(
      <MemoryRouter initialEntries={["/montage"]}>
        <StudioProvider>
          <ClipVideoPanel
            projectId={detail.project_id}
            episodeId={detail.episode_id}
            plan={plan}
            aspectRatio="16 / 9"
            readOnly={false}
            canLoadCompanionMedia={false}
          />
        </StudioProvider>
      </MemoryRouter>,
    );
    await waitForStudioHydrated(fetchMock, detail.episode_id);

    const badge = await screen.findByText("Raccord conseillé");
    expect(badge).toBeInTheDocument();

    const raccordButtons = screen.getAllByRole("button", {
      name: "Reprendre la dernière image du clip précédent",
    });
    expect(raccordButtons).toHaveLength(1);
    const raccordButton = raccordButtons[0]!;

    const flowCardTitle = screen.getByText("Carte Google Flow");
    expect(
      raccordButton.compareDocumentPosition(flowCardTitle) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    const raccordCard = raccordButton.parentElement;
    expect(raccordCard).toHaveClass("bg-[#13221D]");
    expect(raccordCard).toHaveClass("border-[#34D399]/70");
  });

  it("v1.3.2 : affiche la marge 0,18 s dans le récapitulatif et place les erreurs de rognage/synchro dans leur bloc (1 seul role=alert)", async () => {
    const shortPlan = buildPlan({
      duree_audio_reelle_sec: 3.48,
      duree_rush_reelle_sec: 3.6,
      voice_offset_sec: 0,
      has_lipsync: true,
    });
    const detail = buildEpisodeDetail(shortPlan);
    const { fetchMock } = stubCompanionFetch(detail);

    const { rerender, container } = render(
      <MemoryRouter initialEntries={["/montage"]}>
        <StudioProvider>
          <ClipVideoPanel
            projectId={detail.project_id}
            episodeId={detail.episode_id}
            plan={shortPlan}
            aspectRatio="16 / 9"
            readOnly={false}
            canLoadCompanionMedia={false}
          />
        </StudioProvider>
      </MemoryRouter>,
    );
    await waitForStudioHydrated(fetchMock, detail.episode_id);

    expect(
      screen.getByText(
        "Blanc 0,0 s + Dialogue 3,48 s + marge 0,18 s = 3,66 s / Clip 3,6 s",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("alert").textContent).toMatch(/dépassent la durée du clip/i);

    // Test négatif / limite : avec 3,7 s (>= 3,48 + 0,18), plus d'alerte de dépassement
    const okPlan = buildPlan({
      duree_audio_reelle_sec: 3.48,
      duree_rush_reelle_sec: 3.7,
      voice_offset_sec: 0,
      has_lipsync: true,
    });
    rerender(
      <MemoryRouter initialEntries={["/montage"]}>
        <StudioProvider>
          <ClipVideoPanel
            projectId={detail.project_id}
            episodeId={detail.episode_id}
            plan={okPlan}
            aspectRatio="16 / 9"
            readOnly={false}
            canLoadCompanionMedia={false}
          />
        </StudioProvider>
      </MemoryRouter>,
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    // Erreur de rognage rendue DANS #clip-trim-panel, avec 1 seul role="alert"
    fireEvent.click(screen.getByRole("button", { name: /Rognage vidéo/i }));
    const trimPanel = container.querySelector("#clip-trim-panel") as HTMLElement;
    expect(trimPanel).not.toBeNull();
    fireEvent.change(within(trimPanel).getByLabelText("Fin (s)"), {
      target: { value: "2.0" },
    });
    fireEvent.click(within(trimPanel).getByRole("button", { name: /Rogner la vidéo/i }));

    expect(screen.getAllByRole("alert")).toHaveLength(1);
    expect(within(trimPanel).getByRole("alert").textContent).toMatch(/tronquerait la voix/i);

    // Erreur import synchro non .mp4 rendue DANS la section synchro, 1 seul role="alert"
    const fileInput = screen.getByLabelText(
      "Importer une vidéo déjà synchronisée (.mp4)",
    ) as HTMLInputElement;
    fireEvent.change(fileInput, {
      target: { files: [new File(["x"], "bad.txt", { type: "text/plain" })] },
    });
    await waitFor(() => {
      const alerts = screen.getAllByRole("alert");
      expect(alerts).toHaveLength(1);
      expect(alerts[0]?.textContent).toBe(
        "Veuillez sélectionner un fichier vidéo au format .mp4.",
      );
      expect(trimPanel.contains(alerts[0]!)).toBe(false);
    });
  });
});
