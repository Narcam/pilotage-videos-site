import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import { StudioProvider } from "../hooks/useStudioStore";

function renderHistoireFixtureApp(initialRoute = "/histoire") {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <StudioProvider>
        <App />
      </StudioProvider>
    </MemoryRouter>,
  );
}

describe("Atelier Histoire & Modales J2b (?fixture=1)", () => {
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

  it("opens + Projet modal, switches between modes, and creates a new draft universe in Histoire", async () => {
    const { container } = renderHistoireFixtureApp("/montage");
    await screen.findByText("20 clips actifs");

    fireEvent.click(screen.getByRole("button", { name: /Créer ou relier un projet/i }));
    expect(await screen.findByText("Nouveau projet")).toBeInTheDocument();

    // Check "Relier un univers existant" tab explanation & existing project
    fireEvent.click(screen.getByRole("button", { name: /Relier un univers existant/i }));
    expect(screen.getByText(/Relier une Bible déjà construite sans rien ressaisir/i)).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /Ouvrir cet univers/i }).length).toBeGreaterThanOrEqual(1);

    // Switch back to "Créer un nouvel univers" and submit
    fireEvent.click(screen.getByRole("button", { name: /Créer un nouvel univers/i }));
    fireEvent.change(screen.getByLabelText(/Nom du projet/i), {
      target: { value: "Les Ombres du Port" },
    });
    fireEvent.click(screen.getByRole("button", { name: /16:9 Paysage/i }));
    fireEvent.change(screen.getByLabelText(/Synopsis initial/i), {
      target: { value: "Des lanternes veillent sur un port envahi par la brume." },
    });
    fireEvent.click(screen.getByRole("button", { name: /Créer et préparer l'univers/i }));

    await waitFor(() => {
      expect(screen.getByText(/Préparer l'univers « Les Ombres du Port »/i)).toBeInTheDocument();
    });

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(container.textContent).not.toContain("€");
    expect(container.textContent).not.toMatch(/powershell/i);
  }, 15000);

  it("opens + Nouvel épisode modal with strictly readOnly format and creates episode", async () => {
    renderHistoireFixtureApp("/histoire");
    await screen.findByText(/Mémoire de l'univers \(lecture seule\)/i);

    fireEvent.click(screen.getByRole("button", { name: /Créer un nouvel épisode/i }));
    expect(await screen.findByRole("heading", { name: "Nouvel épisode" })).toBeInTheDocument();

    const formatInput = screen.getByLabelText(/Format du projet/i) as HTMLInputElement;
    expect(formatInput).toHaveAttribute("readonly");
    expect(formatInput).toHaveAttribute("aria-readonly", "true");
    expect(formatInput.value).toBe("Vertical 9:16");

    fireEvent.change(screen.getByLabelText(/Titre de l'épisode/i), {
      target: { value: "Ép. 3 — La Cloche Engloutie" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Créer cet épisode/i }));

    await waitFor(() => {
      expect(screen.queryByRole("heading", { name: "Nouvel épisode" })).not.toBeInTheDocument();
    });

    const episodeSelect = screen.getByLabelText("Épisode actif") as HTMLSelectElement;
    expect(episodeSelect.selectedOptions[0]?.textContent).toContain("Ép. 3 — La Cloche Engloutie");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("edits draft universe L'Horloge des Cendres, navigates Moodboard, and validates Temps 2", async () => {
    const { container } = renderHistoireFixtureApp("/histoire");
    await screen.findByText(/Mémoire de l'univers \(lecture seule\)/i);

    // Select draft project L'Horloge des Cendres
    fireEvent.change(screen.getByLabelText("Projet actif"), {
      target: { value: "draft-horloge-cendres" },
    });

    expect(screen.getByText(/Préparer l'univers « L'Horloge des Cendres »/i)).toBeInTheDocument();
    expect(screen.getByText(/Essai 3 \/ 3/i)).toBeInTheDocument();

    // Verify dynamic Impact concret reacts to edits
    fireEvent.change(screen.getByRole("textbox", { name: /Synopsis fondateur/i }), {
      target: { value: "Un phare de cuivre brille dans la brume volcanique." },
    });
    expect(screen.getByText(/brume enveloppante et silence côtier/i)).toBeInTheDocument();

    // Navigate moodboard backward
    fireEvent.click(screen.getByRole("button", { name: /Essai précédent/i }));
    expect(screen.getByText(/Essai 2 \/ 3/i)).toBeInTheDocument();

    // Generate a new moodboard trial
    fireEvent.click(screen.getByRole("button", { name: /Générer un essai visuel/i }));
    await waitFor(() => {
      expect(screen.getByText(/Essai 4 \/ 4/i)).toBeInTheDocument();
    });

    // Zero :5185 images
    for (const el of container.querySelectorAll("img, video, audio")) {
      expect(el.getAttribute("src") ?? "").not.toContain("127.0.0.1:5185");
    }

    // Validate Temps 2
    fireEvent.click(screen.getByRole("button", { name: /Valider cet univers pour la production/i }));
    await waitFor(() => {
      expect(
        screen.getByText(/Univers « L'Horloge des Cendres » validé pour la production/i),
      ).toBeInTheDocument();
    });

    expect(
      screen.getByRole("button", { name: /Copier la consigne pour le gardien de la Bible/i }),
    ).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(container.textContent).not.toMatch(/powershell/i);
  });

  it("supports official episode editing, R/O artefacts, zero Atelier section, REF_PERSO_ generation/validation, FR->EN & voice tests", async () => {
    const { container } = renderHistoireFixtureApp("/histoire");

    // 4 editable .md tabs + read-only reports accordion collapsed by default
    const reportsToggle = await screen.findByRole("button", {
      name: /Rapports de suivi générés \(consultation\)/i,
    });
    expect(reportsToggle).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.queryByText(/Fichiers de contrôle produits automatiquement/i),
    ).not.toBeInTheDocument();
    fireEvent.click(reportsToggle);
    expect(reportsToggle).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.getByText(
        /Fichiers de contrôle produits automatiquement par les outils de montage/i,
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/Préparation des plans/i)).toBeInTheDocument();

    expect(screen.getByRole("tab", { name: /Brief technique/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Récit & dialogues/i })).toBeInTheDocument();

    // Edit script_narratif and save
    const editor = screen.getByRole("textbox", { name: /Récit & dialogues/i });
    fireEvent.change(editor, { target: { value: "# Nouveau script validé\n\nMarc observe la brume." } });
    fireEvent.click(screen.getByRole("button", { name: /Enregistrer ce texte/i }));
    await waitFor(() => {
      expect(screen.getByText("Enregistré")).toBeInTheDocument();
    });

    // DEC-07: legacy "Import depuis l'Atelier" section is completely removed
    expect(
      screen.queryByRole("button", { name: /Utiliser ce texte pour l'épisode/i }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/Import depuis l'Atelier/i)).not.toBeInTheDocument();

    // Reference cards: Bible badge on Marc, Essai 1 / 1 (never 0 / 0) on Plage Galets Noirs & direct validation
    const marcCard = container.querySelector('article[data-ref-id="REF_PERSO_Marc"]') as HTMLElement | null;
    expect(marcCard).not.toBeNull();
    expect(within(marcCard!).getByText("Validée dans la Bible")).toBeInTheDocument();

    const plageCard = container.querySelector('article[data-ref-id="REF_DECOR_PlageGaletsNoirs"]') as HTMLElement | null;
    expect(plageCard).not.toBeNull();
    expect(within(plageCard!).getByText("Essai 1 / 1")).toBeInTheDocument();
    expect(screen.queryByText("Essai 0 / 0")).not.toBeInTheDocument();
    fireEvent.click(
      within(plageCard!).getByRole("button", { name: /Valider cet essai pour la Bible/i }),
    );
    await waitFor(() => {
      expect(within(plageCard!).getByText(/Validée pour la Bible/i)).toBeInTheDocument();
    });
    // Validated cards are compacted behind "Modifier / Nouvel essai" (Lot 1b-2)
    const plageToggle = within(plageCard!).getByRole("button", { name: /Modifier \/ Nouvel essai/i });
    fireEvent.click(plageToggle);
    await waitFor(() => {
      expect(
        within(plageCard!).getByRole("button", { name: /Retirer la validation Bible/i }),
      ).toBeInTheDocument();
    });

    // Generate & validate a PERSO reference
    fireEvent.change(screen.getByLabelText(/^Nom$/i), { target: { value: "Gardien du Phare" } });
    fireEvent.change(screen.getByLabelText(/Description visuelle \(en français\)/i), {
      target: { value: "Ciré sombre et lanterne en laiton" },
    });
    const topGenBtn = screen
      .getAllByRole("button", { name: /Générer une référence/i })
      .find((b) => b.closest("form"))!;
    fireEvent.click(topGenBtn);
    await waitFor(() => {
      expect(
        container.querySelector('article[data-ref-id="REF_PERSO_Gardien_Du_Phare"]'),
      ).not.toBeNull();
    });

    const validateButtons = screen.getAllByRole("button", {
      name: /Valider cet essai pour la Bible/i,
    });
    fireEvent.click(validateButtons[validateButtons.length - 1]!);
    const gardienCard = container.querySelector('article[data-ref-id="REF_PERSO_Gardien_Du_Phare"]') as HTMLElement | null;
    await waitFor(() => {
      expect(within(gardienCard!).getByText(/Validée pour la Bible/i)).toBeInTheDocument();
    });
    fireEvent.click(within(gardienCard!).getByRole("button", { name: /Modifier \/ Nouvel essai/i }));
    await waitFor(() => {
      expect(screen.getAllByText(/Retirer la validation Bible/i).length).toBeGreaterThan(0);
    });

    // FR -> EN visual prompt compilation
    fireEvent.change(screen.getByLabelText(/Description visuelle en français/i), {
      target: { value: "Un gardien allume une lanterne dans la brume." },
    });
    fireEvent.click(screen.getByRole("button", { name: /Traduire en anglais/i }));
    await waitFor(() => {
      expect(screen.getByText(/warm glowing brass lantern/i)).toBeInTheDocument();
    });

    // Streamlined Casting vocal panel (no robotic speechSynthesis / phrase libre form)
    const castingSection = screen.getByRole("region", { name: /Casting vocal/i });
    expect(
      within(castingSection).getByText(/Les vraies répliques se génèrent et s'écoutent directement dans Montage/i),
    ).toBeInTheDocument();
    expect(
      within(castingSection).queryByRole("button", { name: /Écoute brouillon instantanée/i }),
    ).not.toBeInTheDocument();
    expect(
      within(castingSection).queryByLabelText(/Phrase d'essai en français/i),
    ).not.toBeInTheDocument();

    // SettingsDrawer PC actions: mirror sync, mobile snapshot, archive toggle
    fireEvent.click(screen.getByRole("button", { name: "Paramètres" }));
    fireEvent.click(await screen.findByRole("button", { name: /Mettre à jour le miroir Drive/i }));
    await waitFor(() => {
      expect(screen.getByText(/Mise à jour du miroir Drive lancée/i)).toBeInTheDocument();
    });

    fireEvent.click(
      screen.getByRole("button", { name: /Mettre à jour la copie Mobile \(Google Drive\)/i }),
    );
    await waitFor(() => {
      expect(screen.getByText(/Copie Mobile mise à jour/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Archiver ce projet/i }));
    await waitFor(() => {
      expect(screen.getByText(/Bible officielle conservée intacte/i)).toBeInTheDocument();
    });

    // Zero :5185 media and zero fetch calls
    for (const el of container.querySelectorAll("img, video, audio")) {
      expect(el.getAttribute("src") ?? "").not.toContain("127.0.0.1:5185");
    }
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("hides all write/generate/delete controls in consultation_drive mode", async () => {
    renderHistoireFixtureApp("/histoire");
    await screen.findByText(/Mémoire de l'univers \(lecture seule\)/i);

    fireEvent.click(screen.getByRole("button", { name: "Paramètres" }));
    fireEvent.click(await screen.findByRole("button", { name: /^Mode Consultation$/i }));
    fireEvent.click(screen.getByRole("button", { name: /Fermer les paramètres/i }));

    await waitFor(() => {
      expect(screen.queryByRole("button", { name: /Créer ou relier un projet/i })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /Créer un nouvel épisode/i })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /Enregistrer ce texte/i })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /Générer une référence/i })).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: /Générer un essai voix finale/i }),
      ).not.toBeInTheDocument();
    });
  });

  it("supports full Bible scrollable reading, clickable characters with visual ref jump, and Bible collapse separation", async () => {
    const { container } = renderHistoireFixtureApp("/histoire");
    await screen.findByText(/Mémoire de l'univers \(lecture seule\)/i);

    // 1. Visual separation between Bible and Épisode en cours + collapse/expand toggle
    expect(
      screen.getByRole("separator", { name: /Séparation entre la Bible et l'épisode en cours/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole("region", { name: /^Épisode en cours$/i })).toBeInTheDocument();

    const collapseBtn = screen.getByRole("button", { name: /^Replier$/i });
    expect(collapseBtn).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(collapseBtn);
    expect(screen.getByRole("button", { name: /^Déplier$/i })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(
      screen.queryByRole("tablist", { name: /Sections de la mémoire de l'univers/i }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^Déplier$/i }));
    expect(
      screen.getByRole("tablist", { name: /Sections de la mémoire de l'univers/i }),
    ).toBeInTheDocument();

    // 2. Full scrollable Bible .md reading + "Lire en grand" Radix Dialog modal
    const rulesParagraph = screen.getByText(/Aucun téléphone portable ni boussole ne fonctionne/i);
    expect(rulesParagraph.className).toContain("max-h-80");
    expect(rulesParagraph.className).toContain("overflow-y-auto");

    const readLargeButtons = screen.getAllByRole("button", { name: /Lire en grand/i });
    fireEvent.click(readLargeButtons[0]!);

    const docDialog = await screen.findByRole("dialog");
    expect(within(docDialog).getByText("histoire_et_regles.md")).toBeInTheDocument();
    expect(
      within(docDialog).getByText(/Les câbles coaxiaux vert-de-gris relient chaque secteur/i),
    ).toBeInTheDocument();
    fireEvent.click(within(docDialog).getByRole("button", { name: /Fermer la fiche de la Bible/i }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    // 3. Clickable character in "Personnages, lieux & éléments" opening full .md sheet + jump to visual ref card
    const entitiesTab = screen.getByRole("tab", { name: /Personnages, lieux & éléments/i });
    fireEvent.mouseDown(entitiesTab);
    fireEvent.click(entitiesTab);

    const marcEntityButton = await screen.findByRole("button", {
      name: /Marc \(44 ans · Plombier\)/i,
    });
    fireEvent.click(marcEntityButton);

    const charDialog = await screen.findByRole("dialog");
    expect(
      within(charDialog).getByText(/Veste de travail bleu pétrole usée, barbe courte poivre et sel/i),
    ).toBeInTheDocument();

    const jumpBtn = within(charDialog).getByRole("button", {
      name: /Voir \/ générer les visuels/i,
    });
    const preview = within(charDialog).getByRole("img", { name: /Visuel canonique de Marc/i });
    expect(preview.getAttribute("src") ?? "").toMatch(/^data:image\/svg\+xml/);
    expect(preview.className).toContain("object-contain");
    fireEvent.click(jumpBtn);

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    const marcRefCard = container.querySelector('article[data-ref-id="REF_PERSO_Marc"]');
    expect(marcRefCard).not.toBeNull();
    expect(marcRefCard?.className).toContain("ring-[#F59E0B]");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("generates an Autre (objet, animal…) reference REF_AUTRE_ with zero network call", async () => {
    const { container } = renderHistoireFixtureApp("/histoire");
    await screen.findByText(/Mémoire de l'univers \(lecture seule\)/i);

    fireEvent.change(screen.getByLabelText(/Type d'élément/i), { target: { value: "autre" } });
    expect(
      screen.getByRole("option", { name: /Autre \(objet, animal…\)/i }),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/^Nom$/i), { target: { value: "Lanterne de laiton" } });
    fireEvent.change(screen.getByLabelText(/Description visuelle \(en français\)/i), {
      target: { value: "Lanterne ancienne en laiton" },
    });
    const topGenBtn = screen
      .getAllByRole("button", { name: /Générer une référence/i })
      .find((b) => b.closest("form"))!;
    fireEvent.click(topGenBtn);

    await waitFor(() => {
      expect(
        container.querySelector('article[data-ref-id="REF_AUTRE_Lanterne_De_Laiton"]'),
      ).not.toBeNull();
    });
    const card = container.querySelector('article[data-ref-id="REF_AUTRE_Lanterne_De_Laiton"]') as HTMLElement | null;
    expect(card).not.toBeNull();
    expect(within(card!).getByText("AUTRE")).toBeInTheDocument();
    expect(within(card!).getByText("Essai 1 / 1")).toBeInTheDocument();

    fireEvent.click(within(card!).getByRole("button", { name: /Valider cet essai pour la Bible/i }));
    await waitFor(() => {
      expect(within(card!).getByText(/Validée pour la Bible/i)).toBeInTheDocument();
    });
    fireEvent.click(within(card!).getByRole("button", { name: /Modifier \/ Nouvel essai/i }));
    await waitFor(() => {
      expect(
        within(card!).getByRole("button", { name: /Retirer la validation Bible/i }),
      ).toBeInTheDocument();
    });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    for (const el of container.querySelectorAll("img, video, audio")) {
      expect(el.getAttribute("src") ?? "").not.toContain("127.0.0.1:5185");
    }
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("prefills the visual references form when an entity has no reference card yet", async () => {
    renderHistoireFixtureApp("/histoire");
    await screen.findByText(/Mémoire de l'univers \(lecture seule\)/i);

    const entitiesTab = screen.getByRole("tab", { name: /Personnages, lieux & éléments/i });
    fireEvent.mouseDown(entitiesTab);
    fireEvent.click(entitiesTab);
    fireEvent.click(await screen.findByRole("button", { name: /Thomas \(48 ans/i }));

    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: /Voir \/ générer les visuels/i }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect((screen.getByLabelText(/^Nom$/i) as HTMLInputElement).value).toBe("Thomas");
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
