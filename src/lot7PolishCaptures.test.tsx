import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fixtureDump from "./contracts/__fixtures__/companion_contract_dump.json";
import type { EpisodeReference } from "./contracts/companionSchemas";
import { MediaImagePreview } from "./components/MediaPreview";
import { FabricationModeControl } from "./components/montage/FabricationModeControl";
import { TimelinePanel } from "./components/montage/TimelinePanel";
import { Topbar } from "./components/Topbar";
import { StudioProvider } from "./hooks/useStudioStore";
import { EP01_ID, FIXTURE_EPISODE_DETAILS } from "./lib/fixtureData";
import {
  formatBibleReaderContent,
  HistoirePage,
  resolveBibleEntityVisualBadge,
} from "./pages/HistoirePage";
import { MontagePage } from "./pages/MontagePage";

describe("Lot 7 — Polish captures v1.3.2", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/?fixture=1");
    localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    cleanup();
  });

  it("TimelinePanel : grille multi-lignes sans overflow-x-auto et badge Vidéo prête conditionnel", () => {
    const baseDetail = FIXTURE_EPISODE_DETAILS[EP01_ID]!;
    const sceneId = baseDetail.scenes[0]?.scene_id ?? "SC01";
    const planWithVideo = {
      ...baseDetail.plans[0]!,
      scene_id: sceneId,
      clip_code: "C001",
      has_flow_rush: true,
      has_lipsync: false,
      video_source_url: null,
    };
    const planWithoutVideo = {
      ...baseDetail.plans[1]!,
      scene_id: sceneId,
      clip_code: "C002",
      has_flow_rush: false,
      has_lipsync: false,
      video_source_url: null,
    };
    const plans = [planWithVideo, planWithoutVideo];

    render(
      <StudioProvider>
        <TimelinePanel
          episodeDetail={{ ...baseDetail, plans }}
          activePlans={plans}
          selectedPlanId={planWithVideo.plan_id}
          playingPlanId={null}
          previewedDiscarded={null}
          readOnly={false}
          onSelectPlan={vi.fn()}
          onSelectAudioTrack={vi.fn()}
        />
      </StudioProvider>,
    );

    const btnWithVideo = screen.getByRole("button", { name: /C001/i });
    const btnWithoutVideo = screen.getByRole("button", { name: /C002/i });

    const clipsContainer = btnWithVideo.parentElement;
    expect(clipsContainer).not.toBeNull();
    expect(clipsContainer?.className).toContain("grid");
    expect(clipsContainer?.className).not.toContain("overflow-x-auto");

    expect(within(btnWithVideo).getByText("Vidéo prête")).toBeInTheDocument();
    expect(within(btnWithoutVideo).queryByText("Vidéo prête")).not.toBeInTheDocument();
  });

  it("MediaImagePreview avec aspectRatio='auto' n'impose aucun style aspect-ratio forcé", () => {
    render(
      <MediaImagePreview
        src="data:image/png;base64,iVBORw0KGgo="
        alt="Guide portrait"
        aspectRatio="auto"
        fallbackTitle="Guide portrait"
      />,
    );

    const img = screen.getByRole("img", { name: "Guide portrait" });
    expect(img.style.aspectRatio).toBe("");
    expect(img.className).toContain("object-contain");
  });

  it("resolveBibleEntityVisualBadge : affiche 'Prêt dans l'épisode' si référence validée, sinon 'À créer', et null si déjà dans la Bible", () => {
    const validatedRef: EpisodeReference = {
      ref_id: "REF_PERSO_Lucas",
      ref_type: "PERSO",
      rel_path: "00_BRIEF_ET_LORE/references/REF_PERSO_Lucas.png",
      media_url: "",
      validated: true,
      active_version: 1,
      active_index: 0,
      total_versions: 1,
      sha256: "abc123",
      versions: [
        {
          version_id: "v1",
          version: 1,
          filename: "REF_PERSO_Lucas.png",
          rel_path: "00_BRIEF_ET_LORE/references/REF_PERSO_Lucas.png",
          sha256: "abc123",
          size_bytes: 1024,
          created_at: "2026-12-29T12:00:00Z",
          metadata: {},
          media_url: "",
          is_validated: true,
          source: "episode",
        },
      ],
    };

    // Entité absente de la Bible mais validée dans l'épisode
    expect(
      resolveBibleEntityVisualBadge(
        { id: "Lucas (marin)", ref_id: "REF_PERSO_Lucas", media_url: null },
        [validatedRef],
      )?.label,
    ).toBe("Prêt dans l'épisode");

    // Test négatif : aucune référence validée -> À créer
    expect(
      resolveBibleEntityVisualBadge(
        { id: "Inconnu", ref_id: "REF_PERSO_Inconnu", media_url: null },
        [validatedRef],
      )?.label,
    ).toBe("À créer");

    // Entité déjà présente visuellement dans la Bible -> null
    expect(
      resolveBibleEntityVisualBadge(
        {
          id: "Marc",
          ref_id: "REF_PERSO_Marc",
          media_url: "data:image/png;base64,abc",
        },
        [],
      ),
    ).toBeNull();
  });

  it("MontagePage : la colonne inspecteur desktop utilise lg:max-h-[calc(100vh-2rem)] sans hauteur fixe tronquante", async () => {
    render(
      <MemoryRouter initialEntries={["/montage"]}>
        <StudioProvider>
          <MontagePage />
        </StudioProvider>
      </MemoryRouter>,
    );

    const col = await screen.findByTestId("montage-inspector-column");
    expect(col.className).toContain("lg:max-h-[calc(100vh-2rem)]");
    expect(col.className).not.toContain("lg:h-[calc(100vh-48px)]");
  });

  it("Topbar : déduplique deux épisodes portant le même episode_id (1 seule option rendue)", async () => {
    window.history.replaceState(null, "", "/montage");
    const json = (body: unknown) =>
      new Response(JSON.stringify(body), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    const baseEp = fixtureDump.episodes.episodes[0]!;
    const duplicatedEpisodes = {
      ...fixtureDump.episodes,
      episodes: [
        { ...baseEp, episode_id: "ep01_dup", title: "Épisode 1 — Premier" },
        { ...baseEp, episode_id: "ep01_dup", title: "Épisode 1 — Doublon" },
      ],
    };

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.endsWith("/api/health")) {
        return json(fixtureDump.health);
      }
      if (url.includes("/api/preflight")) {
        return json(fixtureDump.preflight);
      }
      if (url.endsWith("/api/projects")) {
        return json(fixtureDump.projects);
      }
      if (url.includes("/bible")) {
        return json(fixtureDump.bible);
      }
      if (url.includes("/episodes")) {
        if (url.includes("/film")) {
          return json(fixtureDump.film_state);
        }
        if (url.includes("/closure")) {
          return json(fixtureDump.closure_state);
        }
        if (url.includes("/references")) {
          return json({ project_id: "chasse-brume", episode_id: "ep01_dup", references: [], variants: [], variants_dir_rel_path: "v" });
        }
        if (url.includes("/episodes/")) {
          return json({
            ...fixtureDump.episode_detail,
            episode_id: "ep01_dup",
          });
        }
        return json(duplicatedEpisodes);
      }
      if (url.includes("/api/jobs")) {
        return json({ jobs: [] });
      }
      return json({});
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <MemoryRouter initialEntries={["/montage"]}>
        <StudioProvider>
          <Topbar />
        </StudioProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      const select = screen.getByLabelText("Épisode actif") as HTMLSelectElement;
      const options = Array.from(select.querySelectorAll('option[value="ep01_dup"]'));
      expect(options).toHaveLength(1);
      expect(options[0]?.textContent).toBe("Épisode 1 — Premier");
    });
  });

  it("TimelinePanel : retire le préfixe MUS_XX des segments musicaux sur la frise audio", () => {
    const baseDetail = FIXTURE_EPISODE_DETAILS[EP01_ID]!;
    const seg = baseDetail.music_segments[0]!;
    const detail = {
      ...baseDetail,
      music_segments: [{ ...seg, id: "MUS_01", label: "MUS_01 — Brume du matin" }],
    };

    render(
      <StudioProvider>
        <TimelinePanel
          episodeDetail={detail}
          activePlans={detail.plans}
          selectedPlanId={detail.plans[0]!.plan_id}
          playingPlanId={null}
          previewedDiscarded={null}
          readOnly={false}
          onSelectPlan={vi.fn()}
          onSelectAudioTrack={vi.fn()}
        />
      </StudioProvider>,
    );

    expect(screen.getByText("Brume du matin")).toBeInTheDocument();
    expect(screen.queryByText(/MUS_01/i)).not.toBeInTheDocument();
  });

  it("HistoirePage : la modale de fiche Bible masque .md, ###, **, backticks, images Markdown et chemins relatifs", async () => {
    window.history.replaceState(null, "", "/histoire");
    const json = (body: unknown) =>
      new Response(JSON.stringify(body), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    const rawMd = [
      "### Marc",
      "![REF_PERSO_Marc](../04_Production_Video/REF_PERSO_Marc.png)",
      "**Rôle** : Marin veilleur décrit dans [casting_voix_officiel.json](../04_Production_Video/casting_voix_officiel.json).",
      "- Voix liée à `REF_PERSO_Marc` et `02_Personnages/fiches_personnages.md`.",
    ].join("\n");

    const cleaned = formatBibleReaderContent(rawMd);
    expect(cleaned).toContain("casting vocal officiel");
    expect(cleaned).not.toMatch(/\.md|###|\*\*|`|!\[REF_PERSO_|\.\.\/04_Production_Video\//);

    const customBible = {
      ...fixtureDump.bible,
      bible_exists: true,
      characters: [
        {
          id: "Marc",
          rel_path: "02_Personnages/fiches_personnages.md",
          ref_id: "REF_PERSO_Marc",
          content: rawMd,
          media_url: null,
        },
      ],
    };

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.endsWith("/api/health")) {
        return json(fixtureDump.health);
      }
      if (url.includes("/api/preflight")) {
        return json(fixtureDump.preflight);
      }
      if (url.endsWith("/api/projects")) {
        return json(fixtureDump.projects);
      }
      if (url.includes("/episodes") && !url.includes("/episodes/")) {
        return json(fixtureDump.episodes);
      }
      if (url.includes("/bible")) {
        return json(customBible);
      }
      if (url.includes("/references/variants")) {
        return json({
          variants: [],
          project_id: customBible.project_id,
          episode_id: "ep01",
          variants_dir_rel_path: "v",
        });
      }
      if (url.includes("/references")) {
        return json({
          references: [],
          project_id: customBible.project_id,
          episode_id: "ep01",
        });
      }
      if (url.includes("/api/jobs")) {
        return json({ jobs: [] });
      }
      if (url.includes("/episodes/") && !url.endsWith("/film") && !url.endsWith("/closure")) {
        return json(fixtureDump.episode_detail);
      }
      return json({});
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <MemoryRouter initialEntries={["/histoire"]}>
        <StudioProvider>
          <HistoirePage />
        </StudioProvider>
      </MemoryRouter>,
    );

    const entitesTab = await screen.findByRole("tab", { name: /Personnages, lieux/i });
    fireEvent.mouseDown(entitesTab);
    fireEvent.click(entitesTab);
    fireEvent.click(await screen.findByRole("button", { name: /Marc/i }));

    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Personnage")).toBeInTheDocument();
    expect(within(dialog).getByText(/casting vocal officiel/i)).toBeInTheDocument();
    const modalText = dialog.textContent ?? "";
    expect(modalText).not.toContain(".md");
    expect(modalText).not.toContain("###");
    expect(modalText).not.toContain("![REF_PERSO_");
    expect(modalText).not.toContain("../04_Production_Video/");
  });

  it("FabricationModeControl : précise que la voix reste conservée lorsque la synchro labiale est décochée", () => {
    render(
      <FabricationModeControl
        idPrefix="test-clip"
        value="ANIMATION_FLOW"
        onChange={vi.fn()}
      />,
    );

    expect(
      screen.getByText(
        /Laissez décoché pour une voix off, un personnage de dos ou un plan large : la voix reste conservée\./i,
      ),
    ).toBeInTheDocument();
  });
});
