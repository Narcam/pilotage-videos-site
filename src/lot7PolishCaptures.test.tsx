import { cleanup, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { EpisodeReference } from "./contracts/companionSchemas";
import { MediaImagePreview } from "./components/MediaPreview";
import { TimelinePanel } from "./components/montage/TimelinePanel";
import { StudioProvider } from "./hooks/useStudioStore";
import { EP01_ID, FIXTURE_EPISODE_DETAILS } from "./lib/fixtureData";
import { resolveBibleEntityVisualBadge } from "./pages/HistoirePage";
import { MontagePage } from "./pages/MontagePage";

describe("Lot 7 — Polish captures v1.3.2", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/?fixture=1");
    localStorage.clear();
  });

  afterEach(() => {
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
});
