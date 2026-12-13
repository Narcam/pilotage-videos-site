import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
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
import { toggleClipCharacterVariant } from "./CharacterVariantsPanel";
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

describe("Micro-lot 6b-fix4-spa — Finitions UX", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    window.history.replaceState({}, "", "/");
  });

  it("affiche les spinners, disabled et aria-busy='true' sur Appliquer la retouche, Créer la variante d'état et Régénérer la voix", async () => {
    const baseDetail = buildMockEpisodeDetail();
    const currentDetail: EpisodeDetailResponse = {
      ...baseDetail,
      plans: [
        {
          ...baseDetail.plans[0]!,
          dialogue: "Une réplique de test.",
        },
      ],
    };
    const mockBible = buildMockBible();
    const retouchDeferred: { reject: ((err: Error) => void) | null } = { reject: null };
    const variantDeferred: { reject: ((err: Error) => void) | null } = { reject: null };
    const voiceDeferred: { resolve: ((res: Response) => void) | null } = { resolve: null };

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input.toString();
      const method = (init?.method ?? "GET").toUpperCase();

      if (url.endsWith("/api/health")) return jsonResponse(fixtureDump.health);
      if (url.includes("/api/preflight")) return jsonResponse(fixtureDump.preflight);
      if (url.endsWith("/api/projects")) return jsonResponse(fixtureDump.projects);
      if (url.endsWith("/episodes")) return jsonResponse(fixtureDump.episodes);
      if (url.includes("/episodes/") && url.endsWith("/film")) return jsonResponse(fixtureDump.film_state);
      if (url.includes("/episodes/") && url.endsWith("/closure")) return jsonResponse(fixtureDump.closure_state);
      if (url.includes("/references/variants") && method === "GET") {
        return jsonResponse({
          project_id: currentDetail.project_id,
          episode_id: currentDetail.episode_id,
          variants_dir_rel_path: "00_BRIEF_ET_LORE/references/variants",
          variants: [],
        });
      }
      if (url.includes("/references/variants") && method === "POST") {
        return await new Promise<Response>((_resolve, reject) => {
          variantDeferred.reject = reject;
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

      if (url.endsWith("/keyframe/retouch") && method === "POST") {
        return await new Promise<Response>((_resolve, reject) => {
          retouchDeferred.reject = reject;
        });
      }
      if (url.endsWith("/regenerate-voice") && method === "POST") {
        return await new Promise<Response>((resolve) => {
          voiceDeferred.resolve = resolve;
        });
      }

      return jsonResponse({ error: "not_found" }, 404);
    });

    vi.stubGlobal("fetch", fetchMock);
    renderMontageApp();

    await screen.findByText(/SC01_PL01 \(C001\)/i);
    fireEvent.click(screen.getByRole("tab", { name: /Image & Voix/i }));

    // 1. Appliquer la retouche
    fireEvent.click(screen.getByRole("button", { name: /Retoucher l'image/i }));
    fireEvent.change(screen.getByLabelText(/Consigne de retouche/i), {
      target: { value: "Éclaircir le phare." },
    });
    const retouchBtn = screen.getByRole("button", { name: /Appliquer la retouche/i });
    fireEvent.click(retouchBtn);

    await waitFor(() => {
      expect(retouchBtn).toBeDisabled();
      expect(screen.getByText(/Retouche en cours…/i)).toBeInTheDocument();
      expect(retouchBtn.closest("[aria-busy]")).toHaveAttribute("aria-busy", "true");
    });

    retouchDeferred.reject?.(new Error("Erreur retouche simulée"));
    await waitFor(() => {
      expect(screen.getAllByRole("alert").some((el) => /Erreur retouche simulée/i.test(el.textContent ?? ""))).toBe(true);
      expect(retouchBtn).toBeEnabled();
    });

    // 2. Créer la variante d'état
    fireEvent.change(screen.getByLabelText(/Nom de variante/i), {
      target: { value: "Goutte de sang" },
    });
    const createVariantBtn = screen.getByRole("button", { name: /Créer la variante d'état/i });
    fireEvent.click(createVariantBtn);

    await waitFor(() => {
      expect(createVariantBtn).toBeDisabled();
      expect(screen.getByText(/Création de la variante en cours…/i)).toBeInTheDocument();
      expect(createVariantBtn.closest("[aria-busy]")).toHaveAttribute("aria-busy", "true");
    });

    variantDeferred.reject?.(new Error("Erreur variante simulée"));
    await waitFor(() => {
      expect(screen.getAllByRole("alert").some((el) => /Erreur variante simulée/i.test(el.textContent ?? ""))).toBe(true);
      expect(createVariantBtn).toBeEnabled();
    });

    // 3. Régénérer la voix
    const voiceBtn = screen.getByRole("button", { name: /Régénérer la voix/i });
    fireEvent.click(voiceBtn);

    await waitFor(() => {
      expect(voiceBtn).toBeDisabled();
      expect(screen.getByText(/Génération de la voix en cours…/i)).toBeInTheDocument();
      expect(voiceBtn.closest("[aria-busy]")).toHaveAttribute("aria-busy", "true");
    });

    voiceDeferred.resolve?.(
      jsonResponse({
        regenerated: true,
        project_id: currentDetail.project_id,
        episode_id: currentDetail.episode_id,
        plan_id: "SC01_PL01",
        clip_code: "C001",
        audio_rel_paths: ["03_VOIX/SC01_PL01.wav"],
        voice_url: "/api/media/chasse-brume/ep01/03_VOIX/SC01_PL01.wav",
        duree_audio_reelle_sec: 2.5,
        version: 1,
        sha256: "cccc111122223333",
        versions: {
          active_version: 1,
          active_index: 0,
          total_versions: 1,
          sha256: "cccc111122223333",
          versions: [
            {
              version: 1,
              label: "Prise 1",
              filename: "v001.wav",
              rel_path: "_versions/voices/SC01_PL01/v001.wav",
              sha256: "cccc111122223333",
              size_bytes: 512,
              created_at: "2026-12-08T10:10:00+00:00",
              metadata: {},
              media_url: "/api/media/chasse-brume/ep01/_versions/voices/SC01_PL01/v001.wav",
            },
          ],
        },
      }),
    );

    await waitFor(() => {
      expect(voiceBtn).toBeEnabled();
      expect(screen.queryByText(/Génération de la voix en cours…/i)).not.toBeInTheDocument();
    });
  });

  it("affiche REF_AUTRE_La_mouette_rieuse sans préfixe avec le badge Autre, ouvre la Lightbox et gère 'Utiliser sur ce clip'", async () => {
    let currentDetail = buildMockEpisodeDetail();
    const mockBible = buildMockBible();
    const patchPayloads: Array<{ variantes_personnages?: string[] }> = [];

    const mockVariants = [
      {
        ref_id: "REF_PERSO_Marc__Goutte_de_sang",
        base_ref_id: "REF_PERSO_Marc",
        character_name: "Marc",
        variant: "Goutte_de_sang",
        filename: "REF_PERSO_Marc__Goutte_de_sang.png",
        rel_path: "00_BRIEF_ET_LORE/references/REF_PERSO_Marc__Goutte_de_sang.png",
        media_url: "/api/media/chasse-brume/ep01/00_BRIEF_ET_LORE/references/REF_PERSO_Marc__Goutte_de_sang.png",
        sha256: "dddd111122223333",
        active_version: 1,
        total_versions: 1,
        versions: [
          {
            version: 1,
            label: "Essai 1",
            filename: "REF_PERSO_Marc__Goutte_de_sang.png",
            rel_path: "00_BRIEF_ET_LORE/references/REF_PERSO_Marc__Goutte_de_sang.png",
            sha256: "dddd111122223333",
            size_bytes: 1024,
            created_at: "2026-12-08T10:00:00+00:00",
            metadata: {},
            media_url: "/api/media/chasse-brume/ep01/00_BRIEF_ET_LORE/references/REF_PERSO_Marc__Goutte_de_sang.png",
          },
        ],
      },
      {
        ref_id: "REF_PERSO_Marc__Manteau_mouille",
        base_ref_id: "REF_PERSO_Marc",
        character_name: "Marc",
        variant: "Manteau_mouille",
        filename: "REF_PERSO_Marc__Manteau_mouille.png",
        rel_path: "00_BRIEF_ET_LORE/references/REF_PERSO_Marc__Manteau_mouille.png",
        media_url: "/api/media/chasse-brume/ep01/00_BRIEF_ET_LORE/references/REF_PERSO_Marc__Manteau_mouille.png",
        sha256: "eeee111122223333",
        active_version: 1,
        total_versions: 1,
        versions: [],
      },
    ];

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
          variants: mockVariants,
        });
      }
      if (url.includes("/references")) {
        return jsonResponse({
          project_id: currentDetail.project_id,
          episode_id: currentDetail.episode_id,
          references: [
            {
              ref_id: "REF_AUTRE_La_mouette_rieuse",
              ref_type: "AUTRE",
              rel_path: "00_BRIEF_ET_LORE/references/REF_AUTRE_La_mouette_rieuse.png",
              media_url: "/api/media/chasse-brume/ep01/00_BRIEF_ET_LORE/references/REF_AUTRE_La_mouette_rieuse.png",
              validated: true,
              active_version: 1,
              active_index: 0,
              total_versions: 1,
              sha256: "ffff111122223333",
              versions: [],
            },
          ],
        });
      }
      if (url.includes("/clips/SC01_PL01") && method === "PATCH") {
        const body = JSON.parse(String(init?.body ?? "{}")) as {
          variantes_personnages?: string[];
        };
        patchPayloads.push(body);
        currentDetail = {
          ...currentDetail,
          plans: [
            {
              ...currentDetail.plans[0]!,
              variantes_personnages: body.variantes_personnages ?? [],
            },
          ],
        };
        return jsonResponse({
          ...fixtureDump.montage_clip_mutation.clip_updated,
          project_id: currentDetail.project_id,
          episode_id: currentDetail.episode_id,
          plan_id: "SC01_PL01",
          clip_code: "C001",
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

    // Placeholder naturel
    expect(screen.getByPlaceholderText("Ex. Manteau mouillé")).toBeInTheDocument();

    // Retouche d'image : REF_AUTRE_La_mouette_rieuse -> "La mouette rieuse" + badge "Autre"
    fireEvent.click(screen.getByRole("button", { name: /Retoucher l'image/i }));
    const mouetteLabel = screen.getByText("La mouette rieuse").closest("label");
    expect(mouetteLabel).not.toBeNull();
    expect(screen.queryByText(/REF AUTRE/i)).not.toBeInTheDocument();
    expect(within(mouetteLabel!).getByText("Autre")).toBeInTheDocument();
    expect(within(mouetteLabel!).queryByText("Décor")).not.toBeInTheDocument();

    // Lightbox plein écran sur miniature de variante
    fireEvent.click(screen.getByRole("button", { name: /Agrandir la variante \(Marc - Goutte de sang\)/i }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Marc · Goutte de sang")).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: /Fermer la visionneuse/i }));

    // Cocher "Utiliser sur ce clip" -> PATCH variantes_personnages
    const goutteCheckbox = screen.getByLabelText("Utiliser sur ce clip (Goutte de sang)");
    fireEvent.click(goutteCheckbox);

    await waitFor(() => {
      expect(patchPayloads).toContainEqual({
        variantes_personnages: ["REF_PERSO_Marc__Goutte_de_sang"],
      });
      expect(
        screen.getByText(/Variante active sur ce clip : Marc · Goutte de sang/i),
      ).toBeInTheDocument();
    });

    // Cocher une seconde variante du même personnage remplace la première
    const manteauCheckbox = screen.getByLabelText("Utiliser sur ce clip (Manteau mouille)");
    fireEvent.click(manteauCheckbox);

    await waitFor(() => {
      expect(patchPayloads).toContainEqual({
        variantes_personnages: ["REF_PERSO_Marc__Manteau_mouille"],
      });
    });

    // Vérification unitaire : une variante d'un autre personnage est conservée
    expect(
      toggleClipCharacterVariant(
        ["REF_PERSO_Claire__Tenue_soiree", "REF_PERSO_Marc__Goutte_de_sang"],
        "REF_PERSO_Marc__Manteau_mouille",
        "REF_PERSO_Marc",
      ),
    ).toEqual(["REF_PERSO_Claire__Tenue_soiree", "REF_PERSO_Marc__Manteau_mouille"]);
  });
});
