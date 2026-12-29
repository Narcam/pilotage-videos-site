import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { ReferenceInspirationPicker } from "./components/histoire/ReferenceInspirationPicker";
import { FlowExtraAttachmentsPicker } from "./components/montage/FlowExtraAttachmentsPicker";
import { KeyframeInputsSelector } from "./components/montage/KeyframeInputsSelector";
import type {
  CompanionProject,
  InspirationImageItem,
} from "./contracts/companionSchemas";
import { StudioProvider } from "./hooks/useStudioStore";
import {
  FIXTURE_BIBLES,
  FIXTURE_PREFLIGHT,
  FIXTURE_PROJECTS,
  FIXTURE_SFX_LIBRARY,
} from "./lib/fixtureData";

function makeJsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function renderStudio(initialRoute: string) {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <StudioProvider>
        <App />
      </StudioProvider>
    </MemoryRouter>,
  );
}

function installFetchMock(projects: CompanionProject[], bibleExistsById: Record<string, boolean>) {
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = typeof input === "string" ? input : input.toString();
    const path = new URL(url).pathname;

    if (path === "/api/health") {
      return makeJsonResponse({
        status: "ok",
        service: "pilotage-videos-companion",
        version: "1.3.3",
        port: 5185,
        timestamp: "2026-12-29T21:00:00Z",
        jobs_running: 0,
      });
    }
    if (path === "/api/projects") {
      return makeJsonResponse({
        ...FIXTURE_PROJECTS,
        projects,
      });
    }
    if (path === "/api/preflight") return makeJsonResponse(FIXTURE_PREFLIGHT);
    if (path === "/api/jobs") return makeJsonResponse({ jobs: [] });
    if (path === "/api/sfx/library") return makeJsonResponse(FIXTURE_SFX_LIBRARY);
    if (path === "/api/flow/inbox") {
      return makeJsonResponse({ configured: true, available: true, files: [] });
    }
    if (path.endsWith("/episodes")) {
      const match = path.match(/\/projects\/([^/]+)\/episodes$/);
      const projectId = match?.[1] ?? "";
      const project = projects.find((p) => p.project_id === projectId);
      return makeJsonResponse({
        project_id: projectId,
        is_draft: Boolean(project?.is_draft),
        work_media_exists: true,
        orphan_lock: false,
        orphan_lock_episode_dir: null,
        episodes: [],
      });
    }
    if (path.endsWith("/bible")) {
      const match = path.match(/\/projects\/([^/]+)\/bible$/);
      const projectId = match?.[1] ?? "";
      const baseBible = FIXTURE_BIBLES["chasse-brume"];
      return makeJsonResponse({
        ...baseBible,
        project_id: projectId,
        bible_exists: bibleExistsById[projectId] ?? false,
      });
    }
    return makeJsonResponse({ detail: "Not found" }, 404);
  });
}

describe("v1.3.3 Lot 2 — REX-PV-74, REX-PV-75, REX-PV-84", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState({}, "", "/");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    window.history.replaceState({}, "", "/");
  });

  it("REX-PV-74 : MontagePage et FilmPage affichent Finaliser l'univers si l'univers n'est pas validé", async () => {
    const baseDraft = FIXTURE_PROJECTS.projects.find((p) => p.is_draft);
    expect(baseDraft).toBeDefined();
    if (!baseDraft) return;
    vi.stubGlobal("fetch", installFetchMock([baseDraft], { [baseDraft.project_id]: false }));

    const montage = renderStudio("/montage");
    expect(
      await screen.findByRole("button", { name: "Finaliser l'univers" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Ouvrir Paramètres" })).not.toBeInTheDocument();
    montage.unmount();

    renderStudio("/film");
    expect(
      await screen.findByRole("button", { name: "Finaliser l'univers" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Ouvrir Paramètres" })).not.toBeInTheDocument();
  });

  it("REX-PV-74 : MontagePage et FilmPage affichent + Nouvel épisode si l'univers est validé sans épisode", async () => {
    const baseOfficial = FIXTURE_PROJECTS.projects.find((p) => !p.is_draft);
    expect(baseOfficial).toBeDefined();
    if (!baseOfficial) return;
    const readyProject: CompanionProject = { ...baseOfficial, bible_exists: true };
    vi.stubGlobal("fetch", installFetchMock([readyProject], { [readyProject.project_id]: true }));

    const montage = renderStudio("/montage");
    expect(
      await screen.findByRole("button", { name: "+ Nouvel épisode" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Ouvrir Paramètres" })).not.toBeInTheDocument();
    montage.unmount();

    renderStudio("/film");
    expect(
      await screen.findByRole("button", { name: "+ Nouvel épisode" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Ouvrir Paramètres" })).not.toBeInTheDocument();
  });

  it("REX-PV-75 : Topbar expose l'attribut title complet sur le sélecteur de projet et ses options", async () => {
    const baseOfficial = FIXTURE_PROJECTS.projects.find((p) => !p.is_draft);
    expect(baseOfficial).toBeDefined();
    if (!baseOfficial) return;
    const projA: CompanionProject = {
      ...baseOfficial,
      project_id: "brume-s1",
      display_name: "Les Chroniques de la Brume — Saison 1",
    };
    const projB: CompanionProject = {
      ...baseOfficial,
      project_id: "brume-s2",
      display_name: "Les Chroniques de la Brume — Saison 2",
    };
    vi.stubGlobal(
      "fetch",
      installFetchMock([projA, projB], {
        "brume-s1": true,
        "brume-s2": true,
      }),
    );

    renderStudio("/montage");
    const select = (await screen.findByLabelText("Projet actif")) as HTMLSelectElement;
    await waitFor(() => {
      expect(select.getAttribute("title")).toBe("Les Chroniques de la Brume — Saison 1");
    });

    const options = Array.from(select.querySelectorAll("option"));
    expect(options).toHaveLength(2);
    expect(options[0]?.getAttribute("title")).toBe("Les Chroniques de la Brume — Saison 1");
    expect(options[1]?.getAttribute("title")).toBe("Les Chroniques de la Brume — Saison 2");
  });

  it("REX-PV-84 : les listes de guides d'inspiration affichent le nom de fichier en principal et la note en secondaire", () => {
    const inspirations: InspirationImageItem[] = [
      {
        id: "insp_1",
        filename: "Chat.png",
        role: "ambiance",
        note_fr: "Ambiance désert",
        entity_refs: [],
        source: "upload",
        media_url: "/media/chat.png",
      },
      {
        id: "insp_2",
        filename: "Oasis.jpg",
        role: "decor",
        note_fr: "Ambiance désert",
        entity_refs: [],
        source: "upload",
        media_url: "/media/oasis.jpg",
      },
      {
        id: "insp_3",
        filename: "Solo.png",
        role: "autre",
        note_fr: "",
        entity_refs: [],
        source: "upload",
        media_url: "/media/solo.png",
      },
    ];

    const noop = () => undefined;
    const asyncNoop = async () => undefined;

    const { container } = render(
      <div>
        <FlowExtraAttachmentsPicker
          baseRefs={[]}
          episodeInspirations={inspirations}
          extraRefs={[]}
          extraInsps={[]}
          busy={false}
          onUpdateExtras={asyncNoop}
        />
        <KeyframeInputsSelector
          mode="from_scratch"
          hasKeyframe={false}
          hasPlanMaitre={false}
          isPlanMaitreClip={false}
          episodeReferences={[]}
          episodeVariants={[]}
          episodeInspirations={inspirations}
          scenePlans={[]}
          currentPlanId="p1"
          selectedRefIds={[]}
          selectedVariantIds={[]}
          selectedInspirationIds={[]}
          selectedKeyframeClipIds={[]}
          disabled={false}
          onChangeRefs={noop}
          onChangeVariants={noop}
          onChangeInspirations={noop}
          onChangeKeyframes={noop}
        />
        <ReferenceInspirationPicker
          idPrefix="test-insp"
          inspirations={inspirations}
          selectedIds={[]}
          onChange={noop}
        />
      </div>,
    );

    expect(screen.getAllByText("Chat.png")).toHaveLength(2);
    expect(screen.getAllByText("Oasis.jpg")).toHaveLength(2);
    expect(screen.getAllByText("Solo.png")).toHaveLength(3);
    expect(screen.getByText("Chat.png (Ambiance désert)")).toBeInTheDocument();
    expect(screen.getByText("Oasis.jpg (Ambiance désert)")).toBeInTheDocument();
    expect(screen.getAllByText("(Ambiance désert)")).toHaveLength(4);
    expect(container.textContent).not.toContain("()");
  });
});
