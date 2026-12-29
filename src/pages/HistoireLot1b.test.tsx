import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import fixtureDump from "../contracts/__fixtures__/companion_contract_dump.json";
import { StudioProvider } from "../hooks/useStudioStore";
import { computeUniverseImpact } from "../components/histoire/universeStyles";
import { STUDIO_ACTIVE_SELECTION_KEY } from "../lib/activeSelectionStorage";
import { EP01_ID, EP02_ID, EP_NO_BIBLE_ID } from "../lib/fixtureData";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function renderFixtureApp(initialRoute = "/histoire") {
  window.history.replaceState({}, "", `/?fixture=1#${initialRoute}`);
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <StudioProvider>
        <App />
      </StudioProvider>
    </MemoryRouter>,
  );
}

describe("Lot 1b (v1.2) — Tests négatifs & invariants Histoire", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    window.history.replaceState({}, "", "/");
  });

  it("Test négatif [SPEC-06]: avec bible_exists=false, désactive découpage IA et 3 panneaux génératifs tout en gardant les 4 documents éditables", async () => {
    const fetchSpy = vi.fn(() => Promise.reject(new Error("Network forbidden in fixture mode")));
    vi.stubGlobal("fetch", fetchSpy);

    renderFixtureApp("/histoire");
    await screen.findByText(/Mémoire de l'univers \(lecture seule\)/i);

    fireEvent.change(screen.getByLabelText("Projet actif"), {
      target: { value: "brumes-sans-bible" },
    });

    await screen.findByText(/Bible canonique absente : actions génératives verrouillées/i);

    const breakdownBtn = screen.getByRole("button", { name: /Préparer le découpage avec l'IA/i });
    expect(breakdownBtn).toBeDisabled();

    // 1. Traduction FR -> EN disabled
    expect(screen.getByLabelText(/Description visuelle en français/i)).toBeDisabled();
    expect(screen.getByRole("button", { name: /Traduire en anglais/i })).toBeDisabled();

    // 2. Nouveaux éléments de cet épisode disabled
    const refsSection = screen.getByRole("region", { name: /Nouveaux éléments de cet épisode/i });
    expect(within(refsSection).getByLabelText(/^Nom$/i)).toBeDisabled();
    expect(within(refsSection).getByRole("button", { name: /Générer une référence/i })).toBeDisabled();

    // 3. Casting vocal locked
    const voiceSection = screen.getByRole("region", { name: /Casting vocal/i });
    expect(
      within(voiceSection).getByText(/Casting vocal verrouillé tant que la Bible canonique/i),
    ).toBeInTheDocument();
    for (const sel of within(voiceSection).queryAllByRole("combobox")) {
      expect(sel).toBeDisabled();
    }

    // 4. Les 4 documents créatifs restent éditables et enregistrables
    const editor = screen.getByRole("textbox", { name: /Récit & dialogues/i }) as HTMLTextAreaElement;
    expect(editor).not.toHaveAttribute("readonly");
    fireEvent.change(editor, { target: { value: "# Brouillon édité sans Bible" } });
    expect(editor.value).toBe("# Brouillon édité sans Bible");
    const saveBtn = screen.getByRole("button", { name: /Enregistrer ce texte/i });
    expect(saveBtn).toBeEnabled();
    fireEvent.click(saveBtn);
    await screen.findByText("Enregistré");

    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("Tests négatifs [SPEC-06]: inspiration_ids=[] par défaut au clic sur Générer, et transmet description_fr + ID coché au Nouvel essai", async () => {
    const postPayloads: Array<Record<string, unknown>> = [];
    const baseRef = {
      ref_id: "REF_PERSO_Marc",
      ref_type: "PERSO" as const,
      nom_lisible: "Marc",
      category: "personnage" as const,
      description_fr: "Veste bleu pétrole usée.",
      inspiration_ids: [],
      status: "ready" as const,
      is_missing: false,
      rel_path: "00_BRIEF_ET_LORE/references/REF_PERSO_Marc.png",
      media_url: "/api/media/chasse-brume/ep01/00_BRIEF_ET_LORE/references/REF_PERSO_Marc.png",
      source: "episode" as const,
      has_bible_canonical: false,
      active_is_bible_canonical: false,
      validated: false,
      active_version: 1,
      active_index: 0,
      total_versions: 1,
      sha256: "aaaa1111",
      versions: [
        {
          version: 1,
          label: "Essai 1",
          filename: "v001_marc.png",
          rel_path: "_versions/references/REF_PERSO_Marc/v001_marc.png",
          sha256: "aaaa1111",
          size_bytes: 12000,
          created_at: "2026-12-12T10:00:00+00:00",
          metadata: { source: "episode", description_fr: "Veste bleu pétrole usée." },
          media_url: "/api/media/chasse-brume/ep01/_versions/references/REF_PERSO_Marc/v001_marc.png",
          source: "episode" as const,
          is_bible_canonical: false,
        },
      ],
    };

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input.toString();
      const method = (init?.method ?? "GET").toUpperCase();

      if (url.endsWith("/api/health")) return jsonResponse(fixtureDump.health);
      if (url.includes("/api/preflight")) return jsonResponse(fixtureDump.preflight);
      if (url.endsWith("/api/projects")) return jsonResponse(fixtureDump.projects);
      if (url.endsWith("/episodes")) return jsonResponse(fixtureDump.episodes);
      if (url.includes("/episodes/") && url.endsWith("/story")) {
        return jsonResponse({ project_id: "chasse-brume", episode_id: "ep01", documents: {}, readonly_artefacts: [] });
      }
      if (url.includes("/episodes/") && url.endsWith("/film")) return jsonResponse(fixtureDump.film_state);
      if (url.includes("/episodes/") && url.endsWith("/closure")) return jsonResponse(fixtureDump.closure_state);
      if (url.includes("/inspirations") && method === "GET") {
        return jsonResponse({
          project_id: "chasse-brume",
          episode_id: "ep01",
          items: [
            {
              id: "insp_guide_01",
              filename: "guide_lanterne.png",
              role: "ambiance",
              note_fr: "Lumière ambrée",
              entity_refs: [],
              source: "upload",
              media_url: "/api/media/chasse-brume/ep01/00_BRIEF_ET_LORE/images_inspiration/guide_lanterne.png",
            },
          ],
        });
      }
      if (url.includes("/references/variants")) {
        return jsonResponse({ project_id: "chasse-brume", episode_id: "ep01", variants_dir_rel_path: "02a", variants: [] });
      }
      if (url.endsWith("/references") && method === "POST") {
        const parsed = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
        postPayloads.push(parsed);
        return jsonResponse({ generated: true, version_created: 2, sha256: "bbbb2222", reference: baseRef }, 201);
      }
      if (url.includes("/references") && method === "GET") {
        return jsonResponse({ project_id: "chasse-brume", episode_id: "ep01", references: [baseRef] });
      }
      if (url.includes("/episodes/") && method === "GET" && !url.includes("/bible")) {
        return jsonResponse({ ...fixtureDump.episode_detail, bible_exists: true });
      }
      if (url.endsWith("/bible")) return jsonResponse(fixtureDump.bible);
      if (url.endsWith("/api/sfx/library")) return jsonResponse(fixtureDump.sfx_library.library);
      if (url.includes("/api/flow-inbox")) return jsonResponse(fixtureDump.flow_inbox);
      if (url.endsWith("/api/jobs")) return jsonResponse({ jobs: [] });
      return jsonResponse({ error: "not_found", message: `Unhandled ${method} ${url}` }, 404);
    });

    vi.stubGlobal("fetch", fetchMock);
    window.history.replaceState({}, "", "/#/histoire");
    const { container } = render(
      <MemoryRouter initialEntries={["/histoire"]}>
        <StudioProvider>
          <App />
        </StudioProvider>
      </MemoryRouter>,
    );

    await screen.findAllByText("guide_lanterne.png");
    const marcCard = container.querySelector('article[data-ref-id="REF_PERSO_Marc"]') as HTMLElement | null;
    expect(marcCard).not.toBeNull();

    // 1. Générer une référence (formulaire haut) sans rien cocher -> inspiration_ids: []
    fireEvent.change(screen.getByLabelText(/^Nom$/i), { target: { value: "Phare" } });
    const createBtn = screen
      .getAllByRole("button", { name: /Générer une référence/i })
      .find((b) => b.closest("form"))!;
    fireEvent.click(createBtn);

    await waitFor(() => {
      expect(postPayloads.length).toBe(1);
    });
    expect(postPayloads[0]?.inspiration_ids).toEqual([]);

    // 2. Modifier description_fr sur la carte + cocher guide_lanterne.png -> Nouvel essai
    const cardTextarea = within(marcCard!).getByLabelText(/Description visuelle \(français\)/i);
    fireEvent.change(cardTextarea, { target: { value: "Ciré sombre et lanterne allumée" } });
    const guideCheckbox = within(marcCard!).getByRole("checkbox", { name: /guide_lanterne\.png/i });
    expect(guideCheckbox).not.toBeChecked();
    fireEvent.click(guideCheckbox);
    expect(guideCheckbox).toBeChecked();

    fireEvent.click(within(marcCard!).getByRole("button", { name: /Nouvel essai/i }));
    await waitFor(() => {
      expect(postPayloads.length).toBe(2);
    });
    expect(postPayloads[1]?.description_fr).toBe("Ciré sombre et lanterne allumée");
    expect(postPayloads[1]?.inspiration_ids).toEqual(["insp_guide_01"]);
  });

  it("Test négatif [SPEC-06]: zéro préfixe REF_PERSO_ / REF_DECOR_ / REF_AUTRE_ dans le texte visible d'Histoire", async () => {
    const { container } = renderFixtureApp("/histoire");
    await screen.findByText(/Mémoire de l'univers \(lecture seule\)/i);

    const text = container.textContent ?? "";
    expect(text).not.toMatch(/REF_PERSO_/);
    expect(text).not.toMatch(/REF_DECOR_/);
    expect(text).not.toMatch(/REF_AUTRE_/);

    // Vérifie la carte auto-initialisée À générer ("Veilleur du Môle") et le badge casting fusionné ("Épisode")
    const veilleurCard = container.querySelector('article[data-ref-id="REF_PERSO_VeilleurMole"]') as HTMLElement | null;
    expect(veilleurCard).not.toBeNull();
    expect(within(veilleurCard!).getByText("À générer")).toBeInTheDocument();
    expect(within(veilleurCard!).getByText("Veilleur du Môle")).toBeInTheDocument();

    const castingRegion = screen.getByRole("region", { name: /Casting vocal/i });
    expect(within(castingRegion).getByText("Veilleur Mole")).toBeInTheDocument();
    expect(within(castingRegion).getAllByText("Épisode").length).toBeGreaterThan(0);
  });

  it("persiste le dernier couple (project_id, episode_id) dans localStorage au F5 et gère le fallback", async () => {
    const firstRender = renderFixtureApp("/histoire");
    await screen.findByText(/Mémoire de l'univers \(lecture seule\)/i);

    fireEvent.change(screen.getByLabelText("Projet actif"), {
      target: { value: "brumes-sans-bible" },
    });
    await screen.findByText(/Bible canonique absente/i);

    const savedRaw = window.localStorage.getItem(STUDIO_ACTIVE_SELECTION_KEY);
    expect(savedRaw).toContain("brumes-sans-bible");
    expect(savedRaw).toContain(EP_NO_BIBLE_ID);

    cleanup();
    firstRender.unmount();

    // Remontage : restaure brumes-sans-bible + EP_NO_BIBLE_ID
    renderFixtureApp("/histoire");
    await screen.findByText(/Bible canonique absente/i);
    expect((screen.getByLabelText("Projet actif") as HTMLSelectElement).value).toBe("brumes-sans-bible");

    cleanup();

    // Si épisode sauvegardé inexistant -> fallback sur l'épisode existant du projet
    window.localStorage.setItem(
      STUDIO_ACTIVE_SELECTION_KEY,
      JSON.stringify({ projectId: "chasse-brume", episodeId: "inexistant" }),
    );
    renderFixtureApp("/histoire");
    await screen.findByText(/Mémoire de l'univers \(lecture seule\)/i);
    expect((screen.getByLabelText("Projet actif") as HTMLSelectElement).value).toBe("chasse-brume");
    const epValue = (screen.getByLabelText("Épisode actif") as HTMLSelectElement).value;
    expect([EP01_ID, EP02_ID]).toContain(epValue);
  });

  it("enrichit la consigne 'Préparer le découpage avec l'IA' et rejette un guide > 10 Mo côté client", async () => {
    const fetchSpy = vi.fn(() => Promise.reject(new Error("Network forbidden in fixture mode")));
    vi.stubGlobal("fetch", fetchSpy);

    renderFixtureApp("/histoire");
    await screen.findByText(/Mémoire de l'univers \(lecture seule\)/i);

    fireEvent.click(screen.getByRole("button", { name: /Préparer le découpage avec l'IA/i }));
    const dialog = await screen.findByRole("dialog");
    expect(dialog.textContent).toContain("project_id: chasse-brume");
    expect(dialog.textContent).toContain(`episode_id: ${EP01_ID}`);
    expect(dialog.textContent).toContain("D:\\Antigravity_Hub\\Pilotage_Videos");
    expect(dialog.textContent).toContain("scripts/valider_storyboard.py");
    expect(dialog.textContent).toContain("POINT D'ARRÊT OBLIGATOIRE");
    fireEvent.click(within(dialog).getByRole("button", { name: /Fermer la consigne IA/i }));

    // Rejet fichier > 10 Mo dans InspirationLibraryPanel
    const fileInput = screen.getByLabelText(/Image locale/i);
    const oversized = new File([new Uint8Array(1024)], "trop_gros.png", { type: "image/png" });
    Object.defineProperty(oversized, "size", { value: 11 * 1024 * 1024 });
    fireEvent.change(fileInput, { target: { files: [oversized] } });

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toMatch(/10 Mo/i);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("REX-PV-81 : affiche la mention explicative sur le casting vocal après découpage / clôture sans chemin technique", async () => {
    renderFixtureApp("/histoire");
    await screen.findByText(/Mémoire de l'univers \(lecture seule\)/i);

    const castingRegion = screen.getByRole("region", { name: /Casting vocal/i });
    const helpText = within(castingRegion).getByText(
      /Les nouveaux personnages de l'épisode apparaissent dans le casting vocal après le découpage/i,
    );
    expect(helpText).toBeInTheDocument();
    expect(helpText.textContent).toMatch(/clôture d'épisode/i);
    expect(helpText.textContent).not.toMatch(/00_BRIEF_ET_LORE|_staging_bible|D:\\|\.json/i);
  });

  it("REX-PV-73 : filtre les mots génériques français dans computeUniverseImpact", () => {
    const impact = computeUniverseImpact(
      "moment, ouvrir, devant, sapin, pyjama, chat noir, neige, terrasse",
      "",
      "aquarelle",
      "",
    );
    const lowerKeywords = impact.keywords.map((k) => k.toLowerCase());
    expect(lowerKeywords).not.toContain("moment");
    expect(lowerKeywords).not.toContain("ouvrir");
    expect(lowerKeywords).not.toContain("devant");
    expect(lowerKeywords).toEqual(
      expect.arrayContaining(["sapin", "pyjama", "neige", "terrasse"]),
    );
  });
});
