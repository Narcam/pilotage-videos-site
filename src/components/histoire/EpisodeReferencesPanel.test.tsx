import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "../../App";
import fixtureDump from "../../contracts/__fixtures__/companion_contract_dump.json";
import type { EpisodeReference } from "../../contracts/companionSchemas";
import { StudioProvider } from "../../hooks/useStudioStore";
import { EpisodeReferencesPanel } from "./EpisodeReferencesPanel";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function buildMixedBibleEpisodeRef(activeIndex: number): EpisodeReference {
  const isBible = activeIndex === 0;
  return {
    ref_id: "REF_PERSO_Marc",
    ref_type: "PERSO",
    rel_path: isBible
      ? "bible/02_Personnages/REFERENCES_VISUELLES/REF_PERSO_Marc.png"
      : "00_BRIEF_ET_LORE/references/REF_PERSO_Marc.png",
    media_url: isBible
      ? "/api/media/chasse-brume/bible/02_Personnages/REFERENCES_VISUELLES/REF_PERSO_Marc.png"
      : "/api/media/chasse-brume/ep01/00_BRIEF_ET_LORE/references/REF_PERSO_Marc.png",
    source: isBible ? "bible" : "episode",
    has_bible_canonical: true,
    active_is_bible_canonical: isBible,
    validated: isBible,
    active_version: activeIndex + 1,
    active_index: activeIndex,
    total_versions: 2,
    sha256: isBible ? "1111aaaa" : "2222bbbb",
    versions: [
      {
        version: 1,
        label: "Bible",
        filename: "REF_PERSO_Marc.png",
        rel_path: "bible/02_Personnages/REFERENCES_VISUELLES/REF_PERSO_Marc.png",
        sha256: "1111aaaa",
        size_bytes: 12000,
        created_at: "2026-12-01T10:00:00+00:00",
        metadata: { source: "bible", is_bible_canonical: true },
        media_url: "/api/media/chasse-brume/bible/02_Personnages/REFERENCES_VISUELLES/REF_PERSO_Marc.png",
        source: "bible",
        is_bible_canonical: true,
      },
      {
        version: 2,
        label: "Essai 2",
        filename: "v002_marc.png",
        rel_path: "_versions/references/REF_PERSO_Marc/v002_marc.png",
        sha256: "2222bbbb",
        size_bytes: 14000,
        created_at: "2026-12-12T10:00:00+00:00",
        metadata: { source: "episode", is_bible_canonical: false },
        media_url: "/api/media/chasse-brume/ep01/_versions/references/REF_PERSO_Marc/v002_marc.png",
        source: "episode",
        is_bible_canonical: false,
      },
    ],
  };
}

function renderHistoireApp() {
  window.history.replaceState({}, "", "/#/histoire");
  return render(
    <MemoryRouter initialEntries={["/histoire"]}>
      <StudioProvider>
        <App />
      </StudioProvider>
    </MemoryRouter>,
  );
}

describe("Micro-lot 6b-fix3-spa — EpisodeReferencesPanel", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    window.history.replaceState({}, "", "/");
  });

  it("gère la provenance Bible par essai (Essai 1/2 canonique vs Essai 2/2 épisode) et cible uniquement version_index=1 à la suppression", async () => {
    let currentRef = buildMixedBibleEpisodeRef(0);
    const deleteCalls: string[] = [];

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input.toString();
      const method = (init?.method ?? "GET").toUpperCase();

      if (url.endsWith("/api/health")) return jsonResponse(fixtureDump.health);
      if (url.includes("/api/preflight")) return jsonResponse(fixtureDump.preflight);
      if (url.endsWith("/api/projects")) return jsonResponse(fixtureDump.projects);
      if (url.endsWith("/episodes")) return jsonResponse(fixtureDump.episodes);
      if (url.includes("/episodes/") && url.endsWith("/story")) {
        return jsonResponse({
          project_id: "chasse-brume",
          episode_id: "ep01",
          documents: {},
          readonly_artefacts: [],
        });
      }
      if (url.includes("/episodes/") && url.endsWith("/film")) return jsonResponse(fixtureDump.film_state);
      if (url.includes("/episodes/") && url.endsWith("/closure")) return jsonResponse(fixtureDump.closure_state);
      if (url.includes("/references/variants")) {
        return jsonResponse({
          project_id: "chasse-brume",
          episode_id: "ep01",
          variants_dir_rel_path: "00_BRIEF_ET_LORE/references/variants",
          variants: [],
        });
      }
      if (url.includes("/references/REF_PERSO_Marc") && method === "PATCH") {
        const body = JSON.parse(String(init?.body ?? "{}")) as { active_index?: number };
        if (typeof body.active_index === "number") {
          currentRef = buildMixedBibleEpisodeRef(body.active_index);
        }
        return jsonResponse({ updated: true, reference: currentRef });
      }
      if (url.includes("/references/REF_PERSO_Marc") && method === "DELETE") {
        deleteCalls.push(url);
        currentRef = {
          ...buildMixedBibleEpisodeRef(0),
          total_versions: 1,
          versions: [buildMixedBibleEpisodeRef(0).versions[0]!],
        };
        return jsonResponse({
          deleted: true,
          ref_id: "REF_PERSO_Marc",
          version_index: 1,
          recycled_paths: ["_versions/references/REF_PERSO_Marc/v002_marc.png"],
          remaining_variants: ["bible/02_Personnages/REFERENCES_VISUELLES/REF_PERSO_Marc.png"],
          reference: currentRef,
        });
      }
      if (url.includes("/references") && method === "GET") {
        return jsonResponse({
          project_id: "chasse-brume",
          episode_id: "ep01",
          references: [currentRef],
        });
      }
      if (url.includes("/episodes/") && method === "GET" && !url.includes("/bible")) {
        return jsonResponse(fixtureDump.episode_detail);
      }
      if (url.endsWith("/bible")) return jsonResponse(fixtureDump.bible);
      if (url.endsWith("/api/sfx/library")) return jsonResponse(fixtureDump.sfx_library.library);
      if (url.includes("/api/flow-inbox")) return jsonResponse(fixtureDump.flow_inbox);
      if (url.endsWith("/api/jobs")) return jsonResponse({ jobs: [] });

      return jsonResponse({ error: "not_found", message: `Unhandled ${method} ${url}` }, 404);
    });

    vi.stubGlobal("fetch", fetchMock);
    const { container } = renderHistoireApp();

    await screen.findByText(/Mémoire de l'univers/i);
    const marcCard = container.querySelector('article[data-ref-id="REF_PERSO_Marc"]') as HTMLElement | null;
    expect(marcCard).not.toBeNull();
    const card = within(marcCard!);

    // Essai 1/2 : canonique Bible -> badge "Validée dans la Bible", pas de boutons Supprimer / Valider
    expect(card.getByText("Essai 1 / 2")).toBeInTheDocument();
    expect(card.getByText("Validée dans la Bible")).toBeInTheDocument();
    expect(card.queryByRole("button", { name: /Supprimer/i })).not.toBeInTheDocument();
    expect(card.queryByRole("button", { name: /Valider cet essai pour la Bible/i })).not.toBeInTheDocument();

    // Basculer sur Essai 2/2 (essai épisode)
    fireEvent.click(card.getByRole("button", { name: /Modifier \/ Nouvel essai/i }));
    fireEvent.click(card.getByRole("button", { name: /Essai suivant pour Marc/i }));
    await waitFor(() => {
      expect(card.getByText("Essai 2 / 2")).toBeInTheDocument();
    });

    expect(card.queryByText("Validée dans la Bible")).not.toBeInTheDocument();
    expect(card.getByRole("button", { name: /Valider cet essai pour la Bible/i })).toBeInTheDocument();
    const deleteBtn = card.getByRole("button", { name: /Supprimer la fiche Marc/i });
    expect(deleteBtn).toBeInTheDocument();

    // Revenir sur Essai 1/2 : le badge "Validée dans la Bible" réapparaît aussitôt
    fireEvent.click(card.getByRole("button", { name: /Essai précédent pour Marc/i }));
    await waitFor(() => {
      expect(card.getByText("Essai 1 / 2")).toBeInTheDocument();
    });
    expect(card.getByText("Validée dans la Bible")).toBeInTheDocument();
    expect(card.queryByRole("button", { name: /Supprimer/i })).not.toBeInTheDocument();

    // Repasser sur Essai 2/2 et supprimer l'essai épisode uniquement
    fireEvent.click(card.getByRole("button", { name: /Essai suivant pour Marc/i }));
    await waitFor(() => {
      expect(card.getByText("Essai 2 / 2")).toBeInTheDocument();
    });

    fireEvent.click(card.getByRole("button", { name: /Supprimer la fiche Marc/i }));
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).queryByRole("button", { name: /Supprimer toute la référence/i }),
    ).not.toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: /Supprimer cet essai \(2 \/ 2\)/i }));

    await waitFor(() => {
      expect(deleteCalls).toHaveLength(1);
    });
    expect(deleteCalls[0]).toContain("version_index=1");
  });

  it("affiche le spinner 'Génération en cours…', aria-busy='true' et désactive le bouton pendant 'Générer une référence' et 'Nouvel essai'", async () => {
    const initialRef = buildMixedBibleEpisodeRef(1);
    const createDeferred: { resolve: ((res: Response) => void) | null } = { resolve: null };
    const regenDeferred: { resolve: ((res: Response) => void) | null } = { resolve: null };

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input.toString();
      const method = (init?.method ?? "GET").toUpperCase();

      if (url.endsWith("/api/health")) return jsonResponse(fixtureDump.health);
      if (url.includes("/api/preflight")) return jsonResponse(fixtureDump.preflight);
      if (url.endsWith("/api/projects")) return jsonResponse(fixtureDump.projects);
      if (url.endsWith("/episodes")) return jsonResponse(fixtureDump.episodes);
      if (url.includes("/episodes/") && url.endsWith("/story")) {
        return jsonResponse({
          project_id: "chasse-brume",
          episode_id: "ep01",
          documents: {},
          readonly_artefacts: [],
        });
      }
      if (url.includes("/episodes/") && url.endsWith("/film")) return jsonResponse(fixtureDump.film_state);
      if (url.includes("/episodes/") && url.endsWith("/closure")) return jsonResponse(fixtureDump.closure_state);
      if (url.includes("/references/variants")) {
        return jsonResponse({
          project_id: "chasse-brume",
          episode_id: "ep01",
          variants_dir_rel_path: "00_BRIEF_ET_LORE/references/variants",
          variants: [],
        });
      }
      if (url.includes("/references/generate") && method === "POST") {
        const body = JSON.parse(String(init?.body ?? "{}")) as { ref_id?: string };
        return await new Promise<Response>((resolve) => {
          if (body.ref_id === "REF_PERSO_Marc") {
            regenDeferred.resolve = resolve;
          } else {
            createDeferred.resolve = resolve;
          }
        });
      }
      if (url.includes("/references") && method === "GET") {
        return jsonResponse({
          project_id: "chasse-brume",
          episode_id: "ep01",
          references: [initialRef],
        });
      }
      if (url.includes("/episodes/") && method === "GET" && !url.includes("/bible")) {
        return jsonResponse(fixtureDump.episode_detail);
      }
      if (url.endsWith("/bible")) return jsonResponse(fixtureDump.bible);
      if (url.endsWith("/api/sfx/library")) return jsonResponse(fixtureDump.sfx_library.library);
      if (url.includes("/api/flow-inbox")) return jsonResponse(fixtureDump.flow_inbox);
      if (url.endsWith("/api/jobs")) return jsonResponse({ jobs: [] });

      return jsonResponse({ error: "not_found", message: `Unhandled ${method} ${url}` }, 404);
    });

    vi.stubGlobal("fetch", fetchMock);
    const { container } = renderHistoireApp();

    await screen.findByText(/Mémoire de l'univers/i);
    const marcCard = container.querySelector('article[data-ref-id="REF_PERSO_Marc"]') as HTMLElement | null;
    expect(marcCard).not.toBeNull();

    // 1. Nouvel essai sur la carte
    const retryBtn = within(marcCard!).getByRole("button", { name: /Nouvel essai/i });
    fireEvent.click(retryBtn);

    await waitFor(() => {
      expect(retryBtn).toBeDisabled();
      expect(marcCard).toHaveAttribute("aria-busy", "true");
      expect(within(marcCard!).getByText("Génération en cours…")).toBeInTheDocument();
    });

    regenDeferred.resolve?.(
      jsonResponse({
        generated: true,
        version_created: 3,
        sha256: "3333cccc",
        reference: initialRef,
      }),
    );

    await waitFor(() => {
      expect(retryBtn).toBeEnabled();
      expect(marcCard).toHaveAttribute("aria-busy", "false");
      expect(within(marcCard!).getByText("Nouvel essai")).toBeInTheDocument();
    });

    // 2. Générer une référence (formulaire haut)
    fireEvent.change(screen.getByLabelText(/^Nom$/i), { target: { value: "Phare" } });
    const createBtn = screen
      .getAllByRole("button", { name: /Générer une référence/i })
      .find((b) => b.closest("form"))!;
    const createForm = createBtn.closest("form");
    fireEvent.click(createBtn);

    await waitFor(() => {
      expect(createBtn).toBeDisabled();
      expect(createForm).toHaveAttribute("aria-busy", "true");
      expect(within(createForm!).getByText("Génération en cours…")).toBeInTheDocument();
    });

    createDeferred.resolve?.(
      jsonResponse({
        generated: true,
        version_created: 1,
        sha256: "4444dddd",
        reference: {
          ...initialRef,
          ref_id: "REF_PERSO_Phare",
          has_bible_canonical: false,
          active_is_bible_canonical: false,
        },
      }),
    );

    await waitFor(() => {
      expect(createBtn).toBeEnabled();
      expect(createForm).toHaveAttribute("aria-busy", "false");
      expect(within(createForm!).getByText(/Générer une référence/i)).toBeInTheDocument();
    });
  });

  it("REX-PV-79 : permet d'importer une référence dès la création (sans génération IA), rejette .txt / > 15 Mo et masque le bouton en readOnly", async () => {
    const initialRef = buildMixedBibleEpisodeRef(0);
    const generateCalls: string[] = [];
    const uploadCalls: string[] = [];

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input.toString();
      const method = (init?.method ?? "GET").toUpperCase();

      if (url.endsWith("/api/health")) return jsonResponse(fixtureDump.health);
      if (url.includes("/api/preflight")) return jsonResponse(fixtureDump.preflight);
      if (url.endsWith("/api/projects")) return jsonResponse(fixtureDump.projects);
      if (url.endsWith("/episodes")) return jsonResponse(fixtureDump.episodes);
      if (url.includes("/episodes/") && url.endsWith("/story")) {
        return jsonResponse({
          project_id: "chasse-brume",
          episode_id: "ep01",
          documents: {},
          readonly_artefacts: [],
        });
      }
      if (url.includes("/episodes/") && url.endsWith("/film")) return jsonResponse(fixtureDump.film_state);
      if (url.includes("/episodes/") && url.endsWith("/closure")) return jsonResponse(fixtureDump.closure_state);
      if (url.includes("/references/variants")) {
        return jsonResponse({
          project_id: "chasse-brume",
          episode_id: "ep01",
          variants_dir_rel_path: "00_BRIEF_ET_LORE/references/variants",
          variants: [],
        });
      }
      if (url.includes("/references/generate") && method === "POST") {
        generateCalls.push(url);
        return jsonResponse({ error: "unexpected_generate" }, 500);
      }
      if (url.includes("/references/") && url.endsWith("/upload") && method === "POST") {
        uploadCalls.push(url);
        return jsonResponse({
          uploaded: true,
          version_created: 1,
          sha256: "5555eeee",
          reference: {
            ...initialRef,
            ref_id: "REF_PERSO_Gardien_Du_Phare",
            nom_lisible: "Gardien du Phare",
            has_bible_canonical: false,
            active_is_bible_canonical: false,
            source: "episode",
            total_versions: 1,
            active_index: 0,
            active_version: 1,
            versions: [initialRef.versions[1]!],
          },
        });
      }
      if (url.includes("/references") && method === "GET") {
        return jsonResponse({
          project_id: "chasse-brume",
          episode_id: "ep01",
          references: [initialRef],
        });
      }
      if (url.includes("/episodes/") && method === "GET" && !url.includes("/bible")) {
        return jsonResponse(fixtureDump.episode_detail);
      }
      if (url.endsWith("/bible")) return jsonResponse(fixtureDump.bible);
      if (url.endsWith("/api/sfx/library")) return jsonResponse(fixtureDump.sfx_library.library);
      if (url.includes("/api/flow-inbox")) return jsonResponse(fixtureDump.flow_inbox);
      if (url.endsWith("/api/jobs")) return jsonResponse({ jobs: [] });

      return jsonResponse({ error: "not_found", message: `Unhandled ${method} ${url}` }, 404);
    });

    vi.stubGlobal("fetch", fetchMock);
    const { unmount } = renderHistoireApp();

    await screen.findByText(/Mémoire de l'univers/i);
    const importBtn = screen.getByRole("button", { name: /Importer une référence/i });
    expect(importBtn).toBeInTheDocument();

    const fileInput = screen.getByLabelText(/Choisir une image de référence à importer/i);

    // 1. Rejet .txt sans appel réseau
    fireEvent.change(fileInput, {
      target: { files: [new File(["hello"], "notes.txt", { type: "text/plain" })] },
    });
    expect(await screen.findByRole("alert")).toHaveTextContent(/Format refusé/i);
    expect(generateCalls).toHaveLength(0);
    expect(uploadCalls).toHaveLength(0);

    // 2. Rejet > 15 Mo sans appel réseau
    const oversized = new File([new Uint8Array(128)], "enorme.png", { type: "image/png" });
    Object.defineProperty(oversized, "size", { value: 16 * 1024 * 1024 });
    fireEvent.change(fileInput, { target: { files: [oversized] } });
    expect(await screen.findByRole("alert")).toHaveTextContent(/15 Mo/i);
    expect(generateCalls).toHaveLength(0);
    expect(uploadCalls).toHaveLength(0);

    // 3. Import nominal PNG avec nom renseigné -> upload direct sans generate
    fireEvent.change(screen.getByLabelText(/^Nom$/i), { target: { value: "Gardien du Phare" } });
    fireEvent.change(fileInput, {
      target: { files: [new File([new Uint8Array(64)], "gardien.png", { type: "image/png" })] },
    });

    await waitFor(() => {
      expect(uploadCalls).toHaveLength(1);
    });
    expect(uploadCalls[0]).toContain("/references/REF_PERSO_Gardien_Du_Phare/upload");
    expect(generateCalls).toHaveLength(0);
    const refsSection = screen.getByRole("region", { name: /Nouveaux éléments de cet épisode/i });
    expect(await within(refsSection).findByRole("status")).toHaveTextContent(
      /Gardien du Phare.*importée sans génération IA/i,
    );

    unmount();

    // 4. Mode readOnly : bouton "Importer une référence" masqué
    window.history.replaceState({}, "", "/?fixture=1#/histoire");
    render(
      <MemoryRouter initialEntries={["/histoire"]}>
        <StudioProvider>
          <EpisodeReferencesPanel readOnly={true} />
        </StudioProvider>
      </MemoryRouter>,
    );
    await screen.findByText(/Nouveaux éléments de cet épisode/i);
    expect(screen.queryByRole("button", { name: /Importer une référence/i })).not.toBeInTheDocument();
  });
});
