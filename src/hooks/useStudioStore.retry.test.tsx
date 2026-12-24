import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import fixtureDump from "../contracts/__fixtures__/companion_contract_dump.json";
import { STUDIO_ACTIVE_SELECTION_KEY } from "../lib/activeSelectionStorage";
import { StudioProvider } from "./useStudioStore";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("StudioProvider — bouton Réessayer", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState({}, "", "/#/montage");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    window.localStorage.clear();
    window.history.replaceState({}, "", "/");
  });

  it("conserve le projet et l'épisode actifs après échec de chargement et clic sur Réessayer", async () => {
    const baseProj = fixtureDump.projects.projects.find((p) => !p.is_draft);
    if (!baseProj) {
      throw new Error("Fixture project manquant dans companion_contract_dump.json");
    }

    const projA = { ...baseProj, project_id: "proj-a", display_name: "Projet A", lock: null };
    const projB = { ...baseProj, project_id: "proj-b", display_name: "Projet B", lock: null };

    const epA = {
      ...fixtureDump.episodes.episodes[0],
      episode_id: "ep-a",
      episode_dir: "ep-a",
      title: "Épisode A",
    };
    const epB = {
      ...fixtureDump.episodes.episodes[0],
      episode_id: "ep-b",
      episode_dir: "ep-b",
      title: "Épisode B",
    };

    const detailA = {
      ...fixtureDump.episode_detail,
      project_id: "proj-a",
      episode_id: "ep-a",
      episode_dir: "ep-a",
      title: "Épisode A",
    };
    const detailB = {
      ...fixtureDump.episode_detail,
      project_id: "proj-b",
      episode_id: "ep-b",
      episode_dir: "ep-b",
      title: "Épisode B",
    };

    window.localStorage.setItem(
      STUDIO_ACTIVE_SELECTION_KEY,
      JSON.stringify({ projectId: "proj-a", episodeId: "ep-a" }),
    );

    let epBFetchAttempts = 0;
    const requestedUrls: string[] = [];

    const fetchSpy = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      requestedUrls.push(url);

      if (url.includes("/api/health")) {
        return jsonResponse(fixtureDump.health);
      }
      if (url.includes("/api/preflight")) {
        return jsonResponse(fixtureDump.preflight);
      }
      if (url.includes("/api/jobs")) {
        return jsonResponse(fixtureDump.jobs);
      }
      if (url.includes("/api/sfx/library")) {
        return jsonResponse(fixtureDump.sfx_library.library);
      }
      if (url.includes("/api/flow-inbox")) {
        return jsonResponse(fixtureDump.flow_inbox);
      }
      if (url.endsWith("/api/projects")) {
        return jsonResponse({ ...fixtureDump.projects, projects: [projA, projB] });
      }
      if (url.endsWith("/api/projects/proj-a/episodes")) {
        return jsonResponse({ ...fixtureDump.episodes, project_id: "proj-a", episodes: [epA] });
      }
      if (url.endsWith("/api/projects/proj-b/episodes")) {
        return jsonResponse({ ...fixtureDump.episodes, project_id: "proj-b", episodes: [epB] });
      }
      if (url.endsWith("/api/projects/proj-a/bible")) {
        return jsonResponse({ ...fixtureDump.bible, project_id: "proj-a" });
      }
      if (url.endsWith("/api/projects/proj-b/bible")) {
        return jsonResponse({ ...fixtureDump.bible, project_id: "proj-b" });
      }
      if (url.endsWith("/api/projects/proj-a/episodes/ep-a")) {
        return jsonResponse(detailA);
      }
      if (url.endsWith("/api/projects/proj-b/episodes/ep-b")) {
        epBFetchAttempts += 1;
        if (epBFetchAttempts === 1) {
          return jsonResponse(
            { error: "storyboard_error", message: "Storyboard invalide temporairement" },
            500,
          );
        }
        return jsonResponse(detailB);
      }
      return jsonResponse({ error: "not_found", message: `Unmocked ${url}` }, 404);
    });

    vi.stubGlobal("fetch", fetchSpy);

    render(
      <MemoryRouter initialEntries={["/montage"]}>
        <StudioProvider>
          <App />
        </StudioProvider>
      </MemoryRouter>,
    );

    // Chargement initial sur proj-a / ep-a
    const projectSelect = (await screen.findByLabelText("Projet actif")) as HTMLSelectElement;
    expect(projectSelect.value).toBe("proj-a");

    // Sélection de proj-b (charge ep-b, qui échoue au 1er essai)
    fireEvent.change(projectSelect, { target: { value: "proj-b" } });
    const retryButton = await screen.findByRole("button", { name: /Réessayer/i });
    expect(epBFetchAttempts).toBe(1);

    // Réinitialiser la trace des URLs avant de cliquer sur Réessayer
    requestedUrls.length = 0;
    fireEvent.click(retryButton);

    await screen.findByText("1 clips actifs", {}, { timeout: 5000 });
    expect(epBFetchAttempts).toBe(2);
    expect(requestedUrls.some((u) => u.endsWith("/api/projects/proj-b/episodes/ep-b"))).toBe(true);
    expect(requestedUrls.some((u) => u.endsWith("/api/projects/proj-a/episodes/ep-a"))).toBe(false);
    expect(((screen.getByLabelText("Projet actif")) as HTMLSelectElement).value).toBe("proj-b");
    expect(((screen.getByLabelText("Épisode actif")) as HTMLSelectElement).value).toBe("ep-b");
  });
});
