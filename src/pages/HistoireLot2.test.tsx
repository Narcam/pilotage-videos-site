import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import {
  BibleSummaryResponseSchema,
  DeleteEpisodeReferenceResponseSchema,
  VideoSnapshotSchema,
  ensureZodJitless,
} from "../contracts/companionSchemas";
import { StudioProvider } from "../hooks/useStudioStore";
import { deleteEpisodeReference } from "../lib/companionClient";
import { snapshotToBibleResponse } from "../lib/driveAdapters";

function renderHistoireApp(initialRoute = "/histoire") {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <StudioProvider>
        <App />
      </StudioProvider>
    </MemoryRouter>,
  );
}

describe("Sous-lot 3b — Lot 2 (REX-PV-26 & REX-PV-27)", () => {
  let fetchSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    window.history.replaceState({}, "", "/?fixture=1#/histoire");
    fetchSpy = vi.fn(() => Promise.reject(new Error("Network forbidden in fixture mode")));
    vi.stubGlobal("fetch", fetchSpy);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    window.history.replaceState({}, "", "/");
  });

  it("REX-PV-26 nominal: affiche l'onglet Personnages, lieux & éléments, le 3e encart Autres éléments et la fiche élément", async () => {
    renderHistoireApp("/histoire");
    await screen.findByText(/Mémoire de l'univers \(lecture seule\)/i);

    const entitiesTab = screen.getByRole("tab", { name: /Personnages, lieux & éléments/i });
    expect(entitiesTab).toBeInTheDocument();
    expect(entitiesTab.textContent).toContain("(10)");

    fireEvent.mouseDown(entitiesTab);
    fireEvent.click(entitiesTab);

    expect(
      await screen.findByRole("heading", { name: /Autres éléments \(objets, animaux…\)/i }),
    ).toBeInTheDocument();

    const elemBtn = screen.getByRole("button", { name: /Isolateur en porcelaine fêlée/i });
    fireEvent.click(elemBtn);

    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByText(/Cloche de porcelaine blanche fendue par le sel/i),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: /Voir \/ générer les visuels/i }),
    ).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("REX-PV-26 rétrocompatibilité v1.0 & état vide: affiche le message guidé si elements est vide et hydrate depuis snapshot Drive", () => {
    ensureZodJitless();
    const parsedLegacyBible = BibleSummaryResponseSchema.parse({
      project_id: "legacy",
      read_only: true,
      bible_exists: true,
      bible_root: null,
      drive_mirror_root: null,
      mirror_sync: {
        status: "SYNCED",
        bible_exists: true,
        mirror_exists: true,
        hub_file_count: 2,
        mirror_file_count: 2,
        missing_in_mirror: [],
        extra_in_mirror: [],
        modified_files: [],
        checked_at: "2026-12-01T10:00:00+00:00",
      },
      schema: null,
      univers_docs: [],
      characters: [],
      locations: [],
      visual_refs: { personnages: [], decors: [] },
      casting_voix: {},
      episodes_index: [],
    });
    expect(parsedLegacyBible.elements).toEqual([]);
    expect(parsedLegacyBible.visual_refs.elements).toEqual([]);

    const snapshotWithElements = VideoSnapshotSchema.parse({
      schema_version: "1.1",
      generated_at: "2026-12-10T10:00:00+00:00",
      companion_version: "0.2.0",
      projects: [
        {
          project_id: "chasse-brume",
          display_name: "Le Chasse-Brume",
          mode: "serie",
          default_ratio: "9:16",
          bible_exists: true,
          lock: null,
          visual_refs: {
            personnages: [],
            decors: [],
            elements: [
              {
                ref_id: "REF_AUTRE_BoussoleCassee",
                label: "Boussole cassée",
                category: "element",
                source: "bible",
                rel_path: "05_Elements/REFERENCES_VISUELLES/REF_AUTRE_BoussoleCassee.png",
                mirror_rel_path: "05_Elements/REFERENCES_VISUELLES/REF_AUTRE_BoussoleCassee.png",
                variants: [],
              },
            ],
          },
          episodes: [],
        },
      ],
    });
    const adaptedBible = snapshotToBibleResponse(snapshotWithElements, "chasse-brume");
    expect(adaptedBible?.elements).toHaveLength(1);
    expect(adaptedBible?.elements[0]?.ref_id).toBe("REF_AUTRE_BoussoleCassee");
    expect(adaptedBible?.visual_refs.elements).toEqual(["REF_AUTRE_BoussoleCassee.png"]);
  });

  it("REX-PV-26 état vide UI: affiche l'état vide guidé sur un projet sans éléments", async () => {
    renderHistoireApp("/histoire");
    await screen.findByText(/Mémoire de l'univers \(lecture seule\)/i);

    fireEvent.click(screen.getByRole("button", { name: /Créer ou relier un projet/i }));
    fireEvent.click(await screen.findByRole("button", { name: /Créer un nouvel univers/i }));
    fireEvent.change(screen.getByLabelText(/Nom du projet/i), {
      target: { value: "Port Sans Éléments" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Créer et préparer l'univers/i }));
    await screen.findByText(/Préparer l'univers « Port Sans Éléments »/i);
    fireEvent.click(screen.getByRole("button", { name: /Valider cet univers pour la production/i }));
    await screen.findByText(/Univers « Port Sans Éléments » validé pour la production/i);

    const entitiesTab = screen.getByRole("tab", { name: /Personnages, lieux & éléments/i });
    fireEvent.mouseDown(entitiesTab);
    fireEvent.click(entitiesTab);
    expect(
      await screen.findByText(/Aucun autre élément répertorié dans l'univers pour le moment/i),
    ).toBeInTheDocument();
  });

  it("REX-PV-27 Lightbox: ouvre plein écran depuis une référence et une fiche Bible, navigue ◀ / ▶ et ferme avec Échap", async () => {
    renderHistoireApp("/histoire");
    await screen.findByText(/Mémoire de l'univers \(lecture seule\)/i);

    // 1. Open from EpisodeReferencesPanel card with 2 trials (Carnet Marine)
    const zoomBtn = await screen.findByRole("button", {
      name: /Agrandir l'image de Carnet Marine/i,
    });
    fireEvent.click(zoomBtn);

    const lightbox = await screen.findByRole("dialog");
    expect(within(lightbox).getByText("Essai 2 / 2")).toBeInTheDocument();

    fireEvent.click(
      within(lightbox).getByRole("button", { name: /Essai précédent dans la visionneuse/i }),
    );
    expect(within(lightbox).getByText("Essai 1 / 2")).toBeInTheDocument();

    fireEvent.keyDown(lightbox, { key: "ArrowRight" });
    expect(within(lightbox).getByText("Essai 2 / 2")).toBeInTheDocument();

    fireEvent.keyDown(lightbox, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    // 2. Open from Bible entity sheet
    const entitiesTab = screen.getByRole("tab", { name: /Personnages, lieux & éléments/i });
    fireEvent.mouseDown(entitiesTab);
    fireEvent.click(entitiesTab);
    fireEvent.click(await screen.findByRole("button", { name: /Isolateur en porcelaine fêlée/i }));

    const bibleSheet = await screen.findByRole("dialog");
    fireEvent.click(
      within(bibleSheet).getByRole("button", {
        name: /Agrandir l'image de Isolateur en porcelaine fêlée/i,
      }),
    );

    const dialogs = await screen.findAllByRole("dialog");
    const topLightbox = dialogs[dialogs.length - 1]!;
    expect(
      within(topLightbox).getByRole("button", { name: /Fermer la visionneuse/i }),
    ).toBeInTheDocument();
    fireEvent.click(
      within(topLightbox).getByRole("button", { name: /Fermer la visionneuse/i }),
    );
    await waitFor(() => {
      expect(screen.getAllByRole("dialog")).toHaveLength(1);
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("REX-PV-27 Suppression: supprime un essai puis la référence complète après confirmation, et appelle DELETE côté client Compagnon", async () => {
    const { container } = renderHistoireApp("/histoire");
    await screen.findByText(/Mémoire de l'univers \(lecture seule\)/i);

    const carnetCard = container.querySelector('article[data-ref-id="REF_AUTRE_CarnetMarine"]') as HTMLElement | null;
    expect(carnetCard).not.toBeNull();
    expect(within(carnetCard!).getByText("Essai 2 / 2")).toBeInTheDocument();

    // Step 1: delete only the active trial
    fireEvent.click(within(carnetCard!).getByRole("button", { name: /Supprimer la fiche Carnet Marine/i }));
    const confirmDialog = await screen.findByRole("dialog");
    expect(within(confirmDialog).getByText(/Corbeille Windows/i)).toBeInTheDocument();
    fireEvent.click(within(confirmDialog).getByRole("button", { name: /Supprimer cet essai/i }));

    await waitFor(() => {
      expect(within(carnetCard!).getByText("Essai 1 / 1")).toBeInTheDocument();
    });

    // Step 2: delete the whole reference
    fireEvent.click(within(carnetCard!).getByRole("button", { name: /Supprimer la fiche Carnet Marine/i }));
    const confirmAllDialog = await screen.findByRole("dialog");
    fireEvent.click(
      within(confirmAllDialog).getByRole("button", { name: /Déplacer dans la Corbeille/i }),
    );

    await waitFor(() => {
      expect(container.querySelector('article[data-ref-id="REF_AUTRE_CarnetMarine"]')).toBeNull();
    });

    // Companion client DELETE contract call
    const mockFetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          deleted: true,
          ref_id: "REF_AUTRE_CarnetMarine",
          version_index: 1,
          recycled_paths: ["_versions/references/REF_AUTRE_CarnetMarine/v002_carnet.png"],
          remaining_variants: ["_versions/references/REF_AUTRE_CarnetMarine/v001_carnet.png"],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );
    const apiRes = await deleteEpisodeReference(
      "chasse-brume",
      "ep-01",
      "REF_AUTRE_CarnetMarine",
      1,
      mockFetch as unknown as typeof fetch,
    );
    expect(apiRes.deleted).toBe(true);
    expect(mockFetch).toHaveBeenCalledWith(
      "http://127.0.0.1:5185/api/projects/chasse-brume/episodes/ep-01/references/REF_AUTRE_CarnetMarine?version_index=1",
      expect.objectContaining({ method: "DELETE" }),
    );
  });

  it("Test négatif [SPEC-06]: bouton Supprimer strictement absent sur les références canoniques Bible (source === bible)", async () => {
    const { container } = renderHistoireApp("/histoire");
    await screen.findByText(/Mémoire de l'univers \(lecture seule\)/i);

    const marcCard = container.querySelector('article[data-ref-id="REF_PERSO_Marc"]') as HTMLElement | null;
    const isoCard = container.querySelector('article[data-ref-id="REF_AUTRE_IsolateurPorcelaine"]') as HTMLElement | null;
    expect(marcCard).not.toBeNull();
    expect(isoCard).not.toBeNull();

    expect(within(marcCard!).queryByRole("button", { name: /Supprimer/i })).not.toBeInTheDocument();
    expect(within(isoCard!).queryByRole("button", { name: /Supprimer/i })).not.toBeInTheDocument();
  });

  it("Test négatif [SPEC-06]: mode consultation_drive masque Supprimer et écriture tout en gardant Autres éléments et Lightbox", async () => {
    renderHistoireApp("/histoire");
    await screen.findByText(/Mémoire de l'univers \(lecture seule\)/i);

    fireEvent.click(screen.getByRole("button", { name: "Paramètres" }));
    fireEvent.click(await screen.findByRole("button", { name: /^Mode Consultation$/i }));
    fireEvent.click(screen.getByRole("button", { name: /Fermer les paramètres/i }));

    await waitFor(() => {
      expect(screen.queryByRole("button", { name: /Supprimer/i })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /Générer une référence/i })).not.toBeInTheDocument();
    });

    // 3rd panel remains readable + Bible sheet hides "Voir / générer les visuels" + Lightbox works
    const entitiesTab = screen.getByRole("tab", { name: /Personnages, lieux & éléments/i });
    fireEvent.mouseDown(entitiesTab);
    fireEvent.click(entitiesTab);
    fireEvent.click(await screen.findByRole("button", { name: /Isolateur en porcelaine fêlée/i }));

    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).queryByRole("button", { name: /Voir \/ générer les visuels/i }),
    ).not.toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: /Fermer la fiche de la Bible/i }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    fireEvent.click(
      screen.getByRole("button", { name: /Agrandir l'image de Isolateur Porcelaine/i }),
    );
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("Test négatif [SPEC-06]: Zod rejette un payload invalide pour elements et réponse de suppression", () => {
    ensureZodJitless();
    expect(() =>
      BibleSummaryResponseSchema.parse({
        project_id: "chasse-brume",
        read_only: true,
        bible_exists: true,
        bible_root: null,
        drive_mirror_root: null,
        mirror_sync: {
          status: "SYNCED",
          bible_exists: true,
          mirror_exists: true,
          hub_file_count: 1,
          mirror_file_count: 1,
          missing_in_mirror: [],
          extra_in_mirror: [],
          modified_files: [],
          checked_at: "2026-12-08T10:00:00+00:00",
        },
        schema: null,
        univers_docs: [],
        characters: [],
        locations: [],
        elements: [{ id: "" }],
        visual_refs: { personnages: [], decors: [], elements: [] },
        casting_voix: {},
        episodes_index: [],
      }),
    ).toThrow();

    expect(() =>
      DeleteEpisodeReferenceResponseSchema.parse({
        deleted: "yes",
        ref_id: "",
        recycled_paths: "invalid",
      }),
    ).toThrow();
  });
});
