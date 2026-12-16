import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CompanionHttpError } from "../lib/companionClient";
import { StudioProvider, useStudioStore } from "../hooks/useStudioStore";
import { NewEpisodeDialog } from "./ProjectEpisodeModals";

function LocationProbe() {
  const location = useLocation();
  return <span data-testid="current-route">{location.pathname}</span>;
}

function DialogTestHarness({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { selectedEpisodeId, episodes } = useStudioStore();
  return (
    <div>
      <span data-testid="selected-episode">{selectedEpisodeId}</span>
      <span data-testid="episodes-count">{episodes.length}</span>
      <LocationProbe />
      <NewEpisodeDialog open={open} onOpenChange={onOpenChange} />
    </div>
  );
}

function renderModalFixture(initialRoute = "/montage") {
  const onOpenChange = vi.fn();
  const utils = render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <StudioProvider>
        <DialogTestHarness open={true} onOpenChange={onOpenChange} />
      </StudioProvider>
    </MemoryRouter>,
  );
  return { ...utils, onOpenChange };
}

const VALID_MANUAL_STUDIO_JSON = {
  format: "studio-video-episode-import",
  schema_version: "1.1",
  project_id: "chasse-brume",
  source_tool: "meta-muse",
  exported_at: "2026-12-10T14:30:00+00:00",
  episode: {
    external_id: "ep04-manuelle-test",
    numero: 4,
    titre: "La Tour de Sel",
    logline: "Une tour surgit de la brume.",
    theme_global: "Mémoire.",
    place_chronologie: "Jour 4",
    avancee_histoire: "Découverte.",
    duree_cible_sec: 16,
    ratio_indicatif: "9:16",
    ambiances: ["Brume"],
    nouvelles_notions: ["Tour de sel"],
    notes_continuite: "",
    evenements_cles: [],
  },
  entites: {
    personnages: [
      {
        id: "gardien",
        nom: "Gardien du Sel",
        description: "Veilleur silencieux.",
        origine: "nouveau",
        bible_ref_id: null,
        prompt_image_reference: "Salt tower keeper",
        voix_suggestion: "Charon",
      },
    ],
    lieux: [],
    elements: [
      {
        id: "clef-sel",
        nom: "Clef de sel",
        type: "objet",
        description: "Clef cristalline.",
        origine: "nouveau",
        bible_ref_id: null,
        prompt_image_reference: "Salt crystal key",
      },
    ],
  },
  images_inspiration: [
    {
      chemin: "images_inspiration/tour_sel_ambiance.png",
      role: "ambiance",
      note_fr: "Tour de sel dans la brume.",
      entity_refs: [],
    },
  ],
  scenes: [
    {
      id: "sc01-tour",
      numero: 1,
      acte: 1,
      titre: "La tour",
      atmosphere: "Brume salée",
      lieu_principal_id: "plage",
      musique: { continuite: "silence", description_fr: null },
    },
  ],
  plans: [
    {
      id: "sc01-pl01-entree",
      scene_id: "sc01-tour",
      numero: 1,
      titre: "Entrée",
      duree_estimee_sec: 4,
      camera: "Plan large",
      type_dialogue: "aucun",
      visibilite_locuteur: "sans_dialogue",
      personnages_ids: ["gardien"],
      lieu_id: "plage",
      elements_ids: ["clef-sel"],
      actions_personnages: "",
      description_visuelle: "La tour apparaît.",
      prompt_visuel_fr: "Tour dans la brume",
      humeur: "Calme",
      dialogues: [],
      bruitages_sfx: "Vent léger",
      continuite_sfx: "nouveau_son",
      intention_musicale: null,
    },
  ],
};

describe("NewEpisodeDialog — Onglet Importer un épisode (Lot 3 REX-PV-28)", () => {
  beforeEach(() => {
    window.history.replaceState({}, "", "/?fixture=1#/montage");
  });

  afterEach(() => {
    vi.restoreAllMocks();
    window.history.replaceState({}, "", "/");
  });

  it("imports a detected .studio.json episode in auto mode with ratio warning preview and navigates to /histoire", async () => {
    const { onOpenChange } = renderModalFixture();
    const dialog = await screen.findByRole("dialog");

    fireEvent.click(within(dialog).getByRole("tab", { name: /Importer un épisode/i }));

    const autoBtn = await within(dialog).findByRole("button", {
      name: /Ép\. 3 — Épisode 3 — Le Signal du Môle/i,
    });
    fireEvent.click(autoBtn);

    await within(dialog).findByText(/Prêt à importer/i);
    expect(within(dialog).getByText(/Format indicatif du fichier \(16:9\) différent du format verrouillé du projet \(9:16\)/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/2 image\(s\) de brouillon seront copiées automatiquement/i)).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole("button", { name: /Importer cet épisode/i }));

    await waitFor(() => {
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });
    expect(screen.getByTestId("current-route").textContent).toBe("/histoire");
    expect(screen.getByTestId("selected-episode").textContent).toContain("_Ep03");
  });

  it("previews manual local .studio.json v1.1 with inspiration warning then imports", async () => {
    const { onOpenChange } = renderModalFixture();
    const dialog = await screen.findByRole("dialog");

    fireEvent.click(within(dialog).getByRole("tab", { name: /Importer un épisode/i }));
    const fileInput = within(dialog).getByLabelText(/Ou choisir un fichier/i);

    const file = new File([JSON.stringify(VALID_MANUAL_STUDIO_JSON)], "ep04-manuelle.studio.json", {
      type: "application/json",
    });
    fireEvent.change(fileInput, { target: { files: [file] } });

    await within(dialog).findByText(/Épisode 4 — La Tour de Sel/i);
    expect(within(dialog).getByText(/image\(s\) d'inspiration déclarée\(s\)/i)).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole("button", { name: /Importer cet épisode/i }));

    await waitFor(() => {
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });
    expect(screen.getByTestId("current-route").textContent).toBe("/histoire");
  });

  it("rejects legacy v1.0 .studio.json with readable error in role=alert", async () => {
    const { onOpenChange } = renderModalFixture();
    const dialog = await screen.findByRole("dialog");

    fireEvent.click(within(dialog).getByRole("tab", { name: /Importer un épisode/i }));
    const fileInput = within(dialog).getByLabelText(/Ou choisir un fichier/i);

    const legacyPayload = { ...VALID_MANUAL_STUDIO_JSON, schema_version: "1.0" };
    const file = new File([JSON.stringify(legacyPayload)], "legacy-v10.studio.json", {
      type: "application/json",
    });
    fireEvent.change(fileInput, { target: { files: [file] } });

    const alert = await within(dialog).findByRole("alert");
    expect(alert.textContent).toMatch(/v1\.1.*requis|v1\.0/i);
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("blocks duplicate episode conflict (HTTP 409) without closing modal or navigating (DEC-06)", async () => {
    const { onOpenChange } = renderModalFixture();
    const dialog = await screen.findByRole("dialog");

    fireEvent.click(within(dialog).getByRole("tab", { name: /Importer un épisode/i }));
    const fileInput = within(dialog).getByLabelText(/Ou choisir un fichier/i);

    const dupPayload = {
      ...VALID_MANUAL_STUDIO_JSON,
      episode: {
        ...VALID_MANUAL_STUDIO_JSON.episode,
        external_id: "ep01-dup",
        numero: 1,
        titre: "Doublon Ep01",
      },
    };
    const file = new File([JSON.stringify(dupPayload)], "dup.studio.json", {
      type: "application/json",
    });
    fireEvent.change(fileInput, { target: { files: [file] } });

    const alert = await within(dialog).findByRole("alert");
    expect(alert.textContent).toMatch(/existe déjà|numéro 1/i);
    const confirmBtn = within(dialog).getByRole("button", { name: /Importer cet épisode/i });
    expect(confirmBtn).toBeDisabled();
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(screen.getByTestId("current-route").textContent).toBe("/montage");
  });

  it("displays explicit error on malformed JSON file in manual mode with zero write call", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const { onOpenChange } = renderModalFixture();
    const dialog = await screen.findByRole("dialog");

    fireEvent.click(within(dialog).getByRole("tab", { name: /Importer un épisode/i }));
    const fileInput = within(dialog).getByLabelText(/Ou choisir un fichier/i);

    const badFile = new File(["{ invalid json"], "corrompu.studio.json", {
      type: "application/json",
    });
    fireEvent.change(fileInput, { target: { files: [badFile] } });

    const alert = await within(dialog).findByRole("alert");
    expect(alert.textContent).toMatch(/n'est pas lisible/i);
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(CompanionHttpError).toBeDefined();
  });
});
