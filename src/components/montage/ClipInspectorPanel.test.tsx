import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "../../App";
import fixtureDump from "../../contracts/__fixtures__/companion_contract_dump.json";
import type {
  BibleSummaryResponse,
  EpisodeDetailResponse,
  EpisodeReference,
} from "../../contracts/companionSchemas";
import { StudioProvider } from "../../hooks/useStudioStore";
import { resolveClipKeyframeMediaUrl } from "../../lib/companionClient";
import { buildClipCharacterOptions } from "./ClipInspectorPanel";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function buildMockBible(): BibleSummaryResponse {
  const baseBible = fixtureDump.bible as unknown as BibleSummaryResponse;
  return {
    ...baseBible,
    characters: [
      {
        id: "Claire (42 ans · Infirmière)",
        rel_path: "02_Personnages/Claire.md",
        ref_id: "REF_PERSO_Claire",
      },
      {
        id: "Hélène (46 ans · Boulangère)",
        rel_path: "02_Personnages/Helene.md",
        ref_id: "REF_PERSO_Helene",
      },
    ],
    casting_voix: {
      REF_PERSO_Claire: { nom_voix: "Aoede" },
      REF_PERSO_Helene: { nom_voix: "Kore" },
      REF_PERSO_Marc: { nom_voix: "Charon" },
    },
  };
}

function buildMockEpisodeDetail(): EpisodeDetailResponse {
  const base = fixtureDump.episode_detail as unknown as EpisodeDetailResponse;
  const templatePlan = base.plans[0]!;
  return {
    ...base,
    scenes: [
      {
        scene_id: "SC01",
        acte: 1,
        titre: "La Plage",
        atmosphere: "Brume côtière",
      },
    ],
    casting_voix: {
      REF_PERSO_Gardien: { nom_voix: "Orus" },
    },
    plans: [
      {
        ...templatePlan,
        index_1based: 1,
        index_c: "C001",
        clip_code: "C001",
        plan_id: "SC01_PL01",
        scene_id: "SC01",
        acte: 1,
        is_cut: false,
        statut_sync: "OK",
        personnage: "VieuxPecheur_Ep00",
        has_keyframe: true,
        keyframe_rel_path: "02_KEYFRAMES/SC01_PL01_keyframe.png",
        keyframe_media_url: "/api/media/chasse-brume/ep01/02_KEYFRAMES/SC01_PL01_keyframe.png",
        versions: {
          keyframe: {
            active_version: 1,
            active_index: 0,
            total_versions: 1,
            sha256: "aaaaaaaaaaaaaaaa1111111111111111",
            versions: [
              {
                version: 1,
                label: "Essai 1",
                filename: "v001_aaaa.png",
                rel_path: "_versions/keyframes/SC01_PL01/v001_aaaa.png",
                sha256: "aaaaaaaaaaaaaaaa1111111111111111",
                size_bytes: 1200,
                created_at: "2026-12-08T10:00:00+00:00",
                metadata: {},
                media_url: "/api/media/chasse-brume/ep01/_versions/keyframes/SC01_PL01/v001_aaaa.png",
              },
            ],
          },
          voice: {
            active_version: 0,
            active_index: 0,
            total_versions: 0,
            versions: [],
          },
        },
      },
    ],
  };
}

function renderMontageApp() {
  window.history.replaceState({}, "", "/#/montage");
  return render(
    <MemoryRouter initialEntries={["/montage"]}>
      <StudioProvider>
        <App />
      </StudioProvider>
    </MemoryRouter>,
  );
}

describe("Micro-lot 6b-fix2-spa — Inspecteur Montage", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    window.history.replaceState({}, "", "/");
  });

  it("met à jour immédiatement l'URL cache-bustée (?v=...) après régénération et bascule 1/2 <-> 2/2", async () => {
    let currentDetail = buildMockEpisodeDetail();
    const mockBible = buildMockBible();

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
      if (url.includes("/references")) {
        return jsonResponse({
          project_id: currentDetail.project_id,
          episode_id: currentDetail.episode_id,
          references: [],
        });
      }
      if (url.includes("/episodes/") && method === "GET" && !url.includes("/bible")) {
        return jsonResponse(currentDetail);
      }
      if (url.endsWith("/bible")) {
        return jsonResponse(mockBible);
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
      if (url.endsWith("/regenerate-keyframe") && method === "POST") {
        const prevSlot = currentDetail.plans[0]!.versions!.keyframe;
        const v2Entry = {
          version: 2,
          label: "Essai 2",
          filename: "v002_bbbb.png",
          rel_path: "_versions/keyframes/SC01_PL01/v002_bbbb.png",
          sha256: "bbbbbbbbbbbbbbbb2222222222222222",
          size_bytes: 1400,
          created_at: "2026-12-08T10:05:00+00:00",
          metadata: {},
          media_url: "/api/media/chasse-brume/ep01/_versions/keyframes/SC01_PL01/v002_bbbb.png",
        };
        const nextVersions = [...prevSlot.versions, v2Entry];
        currentDetail = {
          ...currentDetail,
          plans: [
            {
              ...currentDetail.plans[0]!,
              keyframe_media_url: "/api/media/chasse-brume/ep01/02_KEYFRAMES/SC01_PL01_keyframe.png",
              versions: {
                ...currentDetail.plans[0]!.versions!,
                keyframe: {
                  active_version: 2,
                  active_index: 1,
                  total_versions: 2,
                  sha256: v2Entry.sha256,
                  versions: nextVersions,
                },
              },
            },
          ],
        };
        return jsonResponse({
          generated: true,
          count: 1,
          generated_versions: [2],
          project_id: currentDetail.project_id,
          episode_id: currentDetail.episode_id,
          plan_id: "SC01_PL01",
          clip_code: "C001",
          prompt_image_en: "Cinematic mist over black pebbles",
          keyframe_rel_path: "02_KEYFRAMES/SC01_PL01_keyframe.png",
          keyframe_media_url: "/api/media/chasse-brume/ep01/02_KEYFRAMES/SC01_PL01_keyframe.png",
          stale_rush: false,
          version: 2,
          sha256: v2Entry.sha256,
          versions: currentDetail.plans[0]!.versions!.keyframe,
        });
      }
      if (url.endsWith("/keyframe-version") && method === "PATCH") {
        const body = JSON.parse(String(init?.body ?? "{}")) as { active_index?: number };
        const idx = body.active_index ?? 0;
        const slot = currentDetail.plans[0]!.versions!.keyframe;
        const chosen = slot.versions[idx]!;
        currentDetail = {
          ...currentDetail,
          plans: [
            {
              ...currentDetail.plans[0]!,
              versions: {
                ...currentDetail.plans[0]!.versions!,
                keyframe: {
                  ...slot,
                  active_index: idx,
                  active_version: chosen.version,
                  sha256: chosen.sha256,
                },
              },
            },
          ],
        };
        return jsonResponse({
          updated: true,
          project_id: currentDetail.project_id,
          episode_id: currentDetail.episode_id,
          plan_id: "SC01_PL01",
          clip_code: "C001",
          keyframe_rel_path: "02_KEYFRAMES/SC01_PL01_keyframe.png",
          keyframe_media_url: "/api/media/chasse-brume/ep01/02_KEYFRAMES/SC01_PL01_keyframe.png",
          stale_rush: false,
          versions: currentDetail.plans[0]!.versions!.keyframe,
        });
      }

      return jsonResponse({ error: "not_found", message: `Unhandled ${method} ${url}` }, 404);
    });

    vi.stubGlobal("fetch", fetchMock);
    renderMontageApp();

    await screen.findByText(/SC01_PL01 \(C001\)/i);
    fireEvent.click(screen.getByRole("tab", { name: /Image & Voix/i }));

    const imgInitial = screen.getByAltText(/C001 — Image clé/i) as HTMLImageElement;
    const initialSrc = imgInitial.getAttribute("src") ?? "";
    expect(initialSrc).toContain("v=v1-i0-aaaaaaaaaaaa");
    expect(screen.getByText("Image 1 / 1")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Régénérer l'image clé/i }));

    await waitFor(() => {
      expect(screen.getByText("Image 2 / 2")).toBeInTheDocument();
    });

    const imgAfterRegen = screen.getByAltText(/C001 — Image clé/i) as HTMLImageElement;
    const regenSrc = imgAfterRegen.getAttribute("src") ?? "";
    expect(regenSrc).toContain("v002_bbbb.png");
    expect(regenSrc).toContain("v=v2-i1-bbbbbbbbbbbb-r1");
    expect(regenSrc).not.toBe(initialSrc);

    fireEvent.click(screen.getByRole("button", { name: /Image clé précédente/i }));
    await waitFor(() => {
      expect(screen.getByText("Image 1 / 2")).toBeInTheDocument();
    });

    const imgBackTo1 = screen.getByAltText(/C001 — Image clé/i) as HTMLImageElement;
    const backSrc = imgBackTo1.getAttribute("src") ?? "";
    expect(backSrc).toContain("v001_aaaa.png");
    expect(backSrc).toContain("v=v1-i0-aaaaaaaaaaaa-r2");
    expect(backSrc).not.toBe(regenSrc);
  });

  it("désactive les boutons, pose aria-busy='true' et affiche 'Génération en cours…' pendant l'attente, puis gère une erreur", async () => {
    const currentDetail = buildMockEpisodeDetail();
    const mockBible = buildMockBible();
    const regenDeferred: { reject: ((err: Error) => void) | null } = { reject: null };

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
      if (url.includes("/references")) {
        return jsonResponse({
          project_id: currentDetail.project_id,
          episode_id: currentDetail.episode_id,
          references: [],
        });
      }
      if (url.includes("/episodes/") && method === "GET" && !url.includes("/bible")) {
        return jsonResponse(currentDetail);
      }
      if (url.endsWith("/bible")) return jsonResponse(mockBible);
      if (url.endsWith("/api/sfx/library")) return jsonResponse(fixtureDump.sfx_library.library);
      if (url.includes("/api/flow-inbox")) return jsonResponse(fixtureDump.flow_inbox);
      if (url.endsWith("/api/jobs")) return jsonResponse({ jobs: [] });

      if (url.endsWith("/regenerate-keyframe") && method === "POST") {
        return await new Promise<Response>((_resolve, reject) => {
          regenDeferred.reject = reject;
        });
      }

      return jsonResponse({ error: "not_found" }, 404);
    });

    vi.stubGlobal("fetch", fetchMock);
    renderMontageApp();

    await screen.findByText(/SC01_PL01 \(C001\)/i);
    fireEvent.click(screen.getByRole("tab", { name: /Image & Voix/i }));

    const regenBtn = screen.getByRole("button", { name: /Régénérer l'image clé/i });
    const batchBtn = screen.getByRole("button", { name: /Générer 3 propositions/i });

    fireEvent.click(regenBtn);

    await waitFor(() => {
      expect(regenBtn).toBeDisabled();
      expect(batchBtn).toBeDisabled();
      expect(screen.getByText(/Génération en cours…/i)).toBeInTheDocument();
    });

    const busyRegion = screen.getByText(/Génération en cours…/i).closest("[aria-busy]");
    expect(busyRegion).toHaveAttribute("aria-busy", "true");

    regenDeferred.reject?.(new Error("Erreur de génération simulée"));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/Erreur de génération simulée/i);
      expect(regenBtn).toBeEnabled();
      expect(batchBtn).toBeEnabled();
      expect(screen.queryByText(/Génération en cours…/i)).not.toBeInTheDocument();
    });
  });

  it("affiche le <select> Personnage dans Fiche & réglages avec Bible, Narrateur, épisode et valeur personnalisée conservée", async () => {
    const currentDetail = buildMockEpisodeDetail();
    const mockBible = buildMockBible();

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
      if (url.includes("/references")) {
        return jsonResponse({
          project_id: currentDetail.project_id,
          episode_id: currentDetail.episode_id,
          references: [],
        });
      }
      if (url.includes("/episodes/") && method === "GET" && !url.includes("/bible")) {
        return jsonResponse(currentDetail);
      }
      if (url.endsWith("/bible")) return jsonResponse(mockBible);
      if (url.endsWith("/api/sfx/library")) return jsonResponse(fixtureDump.sfx_library.library);
      if (url.includes("/api/flow-inbox")) return jsonResponse(fixtureDump.flow_inbox);
      if (url.endsWith("/api/jobs")) return jsonResponse({ jobs: [] });

      return jsonResponse({ error: "not_found" }, 404);
    });

    vi.stubGlobal("fetch", fetchMock);
    renderMontageApp();

    await screen.findByText(/SC01_PL01 \(C001\)/i);
    fireEvent.click(screen.getByRole("tab", { name: /Fiche & réglages/i }));

    const select = screen.getByLabelText("Personnage") as HTMLSelectElement;
    expect(select.tagName).toBe("SELECT");

    const optionValues = Array.from(select.options).map((o) => o.value);
    const optionLabels = Array.from(select.options).map((o) => o.text);

    expect(optionValues).toEqual([
      "",
      "NARRATEUR",
      "REF_PERSO_Claire",
      "REF_PERSO_Helene",
      "REF_PERSO_Marc",
      "REF_PERSO_Gardien",
      "VieuxPecheur_Ep00",
    ]);
    expect(optionLabels).toEqual([
      "Aucun / non précisé",
      "Narrateur (voix off)",
      "Claire",
      "Hélène",
      "Marc",
      "Gardien",
      "VieuxPecheur_Ep00",
    ]);
    expect(select.value).toBe("VieuxPecheur_Ep00");
  });

  it("buildClipCharacterOptions et resolveClipKeyframeMediaUrl dédupliquent et conservent les invariants", () => {
    const bible = buildMockBible();
    const episodeDetail = buildMockEpisodeDetail();
    const refs: EpisodeReference[] = [
      {
        ref_id: "REF_PERSO_Claire",
        ref_type: "PERSO",
        rel_path: null,
        media_url: null,
        validated: true,
        active_version: 1,
        active_index: 0,
        total_versions: 1,
        sha256: null,
        versions: [],
      },
      {
        ref_id: "REF_PERSO_Claire__manteau",
        ref_type: "PERSO",
        rel_path: null,
        media_url: null,
        validated: true,
        active_version: 1,
        active_index: 0,
        total_versions: 1,
        sha256: null,
        versions: [],
      },
    ];

    const res = buildClipCharacterOptions({
      bible,
      episodeDetail,
      episodeReferences: refs,
      currentValue: "Claire",
    });
    expect(res.selectedValue).toBe("REF_PERSO_Claire");
    expect(res.options.filter((o) => o.value === "REF_PERSO_Claire")).toHaveLength(1);
    expect(res.options.some((o) => o.value.includes("__manteau"))).toBe(false);

    const url = resolveClipKeyframeMediaUrl(
      episodeDetail.plans[0]!,
      "chasse-brume",
      "ep01",
      { isFixture: false, canLoadCompanionMedia: true, cacheBust: "r3" },
    );
    expect(url).toContain("?v=v1-i0-aaaaaaaaaaaa-r3");
  });

  it("affiche 'Aucune image clé générée pour ce clip' (et non 'hors ligne') quand !readOnly et !plan.has_keyframe", async () => {
    const baseDetail = buildMockEpisodeDetail();
    const detailWithoutKeyframe: EpisodeDetailResponse = {
      ...baseDetail,
      plans: [
        {
          ...baseDetail.plans[0]!,
          has_keyframe: false,
          keyframe_rel_path: null,
          keyframe_media_url: null,
          versions: {
            ...baseDetail.plans[0]!.versions!,
            keyframe: {
              active_version: 0,
              active_index: 0,
              total_versions: 0,
              sha256: null,
              versions: [],
            },
          },
        },
      ],
    };
    const mockBible = buildMockBible();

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
          project_id: detailWithoutKeyframe.project_id,
          episode_id: detailWithoutKeyframe.episode_id,
          variants_dir_rel_path: "00_BRIEF_ET_LORE/references/variants",
          variants: [],
        });
      }
      if (url.includes("/references")) {
        return jsonResponse({
          project_id: detailWithoutKeyframe.project_id,
          episode_id: detailWithoutKeyframe.episode_id,
          references: [],
        });
      }
      if (url.includes("/episodes/") && method === "GET" && !url.includes("/bible")) {
        return jsonResponse(detailWithoutKeyframe);
      }
      if (url.endsWith("/bible")) return jsonResponse(mockBible);
      if (url.endsWith("/api/sfx/library")) return jsonResponse(fixtureDump.sfx_library.library);
      if (url.includes("/api/flow-inbox")) return jsonResponse(fixtureDump.flow_inbox);
      if (url.endsWith("/api/jobs")) return jsonResponse({ jobs: [] });

      return jsonResponse({ error: "not_found" }, 404);
    });

    vi.stubGlobal("fetch", fetchMock);
    renderMontageApp();

    await screen.findByText(/SC01_PL01 \(C001\)/i);
    fireEvent.click(screen.getByRole("tab", { name: /Image & Voix/i }));

    expect(
      screen.getAllByText("Aucune image clé générée pour ce clip").length,
    ).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText("Aperçu visuel indisponible hors ligne")).not.toBeInTheDocument();
  });

  it("affiche un vrai <select> Personnage (et non <input>) dans Image & Voix → Variantes d'état", async () => {
    const currentDetail = buildMockEpisodeDetail();
    const mockBible = buildMockBible();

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
      if (url.includes("/references")) {
        return jsonResponse({
          project_id: currentDetail.project_id,
          episode_id: currentDetail.episode_id,
          references: [],
        });
      }
      if (url.includes("/episodes/") && method === "GET" && !url.includes("/bible")) {
        return jsonResponse(currentDetail);
      }
      if (url.endsWith("/bible")) return jsonResponse(mockBible);
      if (url.endsWith("/api/sfx/library")) return jsonResponse(fixtureDump.sfx_library.library);
      if (url.includes("/api/flow-inbox")) return jsonResponse(fixtureDump.flow_inbox);
      if (url.endsWith("/api/jobs")) return jsonResponse({ jobs: [] });

      return jsonResponse({ error: "not_found" }, 404);
    });

    vi.stubGlobal("fetch", fetchMock);
    renderMontageApp();

    await screen.findByText(/SC01_PL01 \(C001\)/i);
    fireEvent.click(screen.getByRole("tab", { name: /Image & Voix/i }));

    const variantSelect = screen.getByLabelText("Personnage") as HTMLSelectElement;
    expect(variantSelect.tagName).toBe("SELECT");

    const optionValues = Array.from(variantSelect.options).map((o) => o.value);
    expect(optionValues).not.toContain("NARRATEUR");
    expect(optionValues).toEqual([
      "",
      "REF_PERSO_Claire",
      "REF_PERSO_Helene",
      "REF_PERSO_Marc",
      "REF_PERSO_Gardien",
      "VieuxPecheur_Ep00",
    ]);
    expect(variantSelect.value).toBe("VieuxPecheur_Ep00");
  });
});
