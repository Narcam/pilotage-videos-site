import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import { StudioProvider } from "../hooks/useStudioStore";

function renderMontageApp(initialRoute = "/montage") {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <StudioProvider>
        <App />
      </StudioProvider>
    </MemoryRouter>,
  );
}

describe("Lot 4b v1.4 — UI Montage en mode SCENE_COMPLETE_IA", () => {
  let fetchSpy: ReturnType<typeof vi.fn>;
  let writeTextSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    window.history.replaceState({}, "", "/?fixture=1#/montage");
    fetchSpy = vi.fn(() => Promise.reject(new Error("Network forbidden in fixture mode")));
    vi.stubGlobal("fetch", fetchSpy);
    writeTextSpy = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: writeTextSpy },
      configurable: true,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    window.history.replaceState({}, "", "/");
  });

  it("bascule SCENE_COMPLETE_IA, masque Niveau 1 TTS/synchro/SFX, gère rushes, ingrédients, prompt, clip et secours vocal", async () => {
    renderMontageApp("/montage");

    const modeSelect = (await screen.findByLabelText(
      /Mode de fabrication par défaut de l'épisode/i,
    )) as HTMLSelectElement;

    // En ANIMATION_FLOW par défaut, les actions historiques sont présentes
    expect(screen.getByRole("button", { name: /Générer les voix manquantes/i })).toBeInTheDocument();

    // Bascule vers SCENE_COMPLETE_IA
    fireEvent.change(modeSelect, { target: { value: "SCENE_COMPLETE_IA" } });
    const panel = await screen.findByRole("region", { name: /Panneau Scène complète/i });

    // Allègement Niveau 1
    expect(screen.queryByRole("button", { name: /Générer les voix manquantes/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /Synchroniser/i })).toBeNull();
    expect(screen.queryByText(/Voix & dialogues/i)).toBeNull();
    expect(screen.queryByRole("tab", { name: /Bruitages/i })).toBeNull();
    expect(screen.getByRole("tab", { name: /Musiques multi-scènes/i })).toBeInTheDocument();
    expect(screen.getAllByText(/Repères & Keyframes \(optionnels\)/i).length).toBeGreaterThan(0);

    // Rushes 1..N : import boîte Flow x2, réordonnancement, édition et suppression
    const rushesSection = within(panel).getByRole("region", { name: /Rushes de la scène/i });
    const labelInput = within(rushesSection).getByLabelText(/Libellé de la partie de scène/i);
    fireEvent.change(labelInput, { target: { value: "Ouverture Brume" } });
    fireEvent.click(within(rushesSection).getByRole("button", { name: /Importer depuis la boîte Flow/i }));
    await within(rushesSection).findByText("Ouverture Brume");

    fireEvent.change(labelInput, { target: { value: "Dialogue Plage" } });
    fireEvent.click(within(rushesSection).getByRole("button", { name: /Importer depuis la boîte Flow/i }));
    await within(rushesSection).findByText("Dialogue Plage");

    // Monter le deuxième rush
    fireEvent.click(within(rushesSection).getByRole("button", { name: /Monter le rush Dialogue Plage/i }));
    await waitFor(() => {
      const items = within(rushesSection).getAllByRole("listitem");
      expect(items[0]?.textContent).toContain("Dialogue Plage");
    });

    // Édition du libellé
    fireEvent.click(within(rushesSection).getByRole("button", { name: /Modifier le rush Dialogue Plage/i }));
    const renameInput = within(rushesSection).getByLabelText(/Nouveau libellé du rush/i);
    fireEvent.change(renameInput, { target: { value: "Dialogue Plage v2" } });
    fireEvent.click(within(rushesSection).getByRole("button", { name: /^Enregistrer$/i }));
    await within(rushesSection).findByText("Dialogue Plage v2");

    // Suppression Corbeille
    fireEvent.click(within(rushesSection).getByRole("button", { name: /Supprimer le rush Ouverture Brume/i }));
    await waitFor(() => {
      expect(within(rushesSection).queryByText("Ouverture Brume")).toBeNull();
    });

    // Ingrédients @Image1..@ImageN : réordonnancement, copie image, export pack
    const ingSection = within(panel).getByRole("region", { name: /Ingrédients de la scène/i });
    expect(within(ingSection).getByText("@Image1")).toBeInTheDocument();
    expect(within(ingSection).getByText("@Image2")).toBeInTheDocument();
    fireEvent.click(within(ingSection).getByRole("button", { name: /Monter l'ingrédient Marc/i }));
    await waitFor(() => {
      const listItems = within(ingSection).getAllByRole("listitem");
      expect(listItems[0]?.textContent).toContain("Marc");
      expect(listItems[0]?.textContent).toContain("@Image1");
    });
    fireEvent.click(within(ingSection).getByRole("button", { name: /Copier l'image @Image1 Marc/i }));
    await within(ingSection).findByText(/Image @Image1 prête/i);
    fireEvent.click(within(ingSection).getByRole("button", { name: /Exporter le pack d'ingrédients/i }));
    await within(ingSection).findByText(/Pack d'ingrédients exporté/i);

    // Prompt de scène & brief Notebook
    const promptSection = within(panel).getByRole("region", {
      name: /Prompt de scène et brief Notebook/i,
    });
    const toolSelect = within(promptSection).getByLabelText(/Outil cible pour le prompt de scène/i);
    fireEvent.change(toolSelect, { target: { value: "meta_muse_2" } });
    fireEvent.click(within(promptSection).getByRole("button", { name: /Générer le prompt de scène/i }));
    await waitFor(() => {
      const textarea = within(promptSection).getByLabelText(/Prompt de scène \(anglais\)/i) as HTMLTextAreaElement;
      expect(textarea.value).toContain("Meta Muse 2");
    });
    fireEvent.click(within(promptSection).getByRole("button", { name: /Copier le prompt/i }));
    await within(promptSection).findByText(/Prompt copié/i);
    fireEvent.click(within(promptSection).getByRole("button", { name: /Copier le brief complet pour Notebook/i }));
    await within(promptSection).findByText(/Brief Notebook copié/i);
    expect(writeTextSpy).toHaveBeenCalled();

    // Audio de scène + accordéon Niveau 2 secours vocal replié par défaut
    const audioSection = within(panel).getByRole("region", { name: /Audio de la scène/i });
    const nativeMusicCheckbox = within(audioSection).getByRole("checkbox", {
      name: /Musique déjà présente dans le rush/i,
    });
    fireEvent.click(nativeMusicCheckbox);
    expect((nativeMusicCheckbox as HTMLInputElement).checked).toBe(true);

    const rescueSummary = within(audioSection).getByText(/⚙ Technique — Secours vocal/i);
    const rescueDetails = rescueSummary.closest("details");
    expect(rescueDetails?.open).toBe(false);
    fireEvent.click(rescueSummary);
    fireEvent.click(within(audioSection).getByRole("button", { name: /Enregistrer le secours vocal/i }));
    await within(audioSection).findByText(/Secours vocal enregistré/i);

    // Inspecteur de clip : camera_movement_id, raccord_scene_mode, include_keyframe_in_scene_prompt
    fireEvent.click(screen.getByRole("tab", { name: /Fiche & réglages|Fiche/i }));
    const clipControls = await screen.findByLabelText(/Paramètres Scène complète du clip/i);
    const camSelect = within(clipControls).getByLabelText(/Mouvement de caméra/i) as HTMLSelectElement;
    expect(camSelect.options.length).toBeGreaterThan(1);
    fireEvent.change(camSelect, { target: { value: camSelect.options[1]!.value } });
    const raccordSelect = within(clipControls).getByLabelText(/Raccord dans la scène/i) as HTMLSelectElement;
    fireEvent.change(raccordSelect, { target: { value: "continuer_derniere_image" } });
    const kfCheck = within(clipControls).getByRole("checkbox", {
      name: /Inclure cette image clé dans les ingrédients de la scène/i,
    });
    fireEvent.click(kfCheck);
    expect((kfCheck as HTMLInputElement).checked).toBe(true);

    // Non-régression rapide vers ANIMATION_FLOW
    fireEvent.change(modeSelect, { target: { value: "ANIMATION_FLOW" } });
    await waitFor(() => {
      expect(screen.queryByRole("region", { name: /Panneau Scène complète/i })).toBeNull();
    });
    expect(screen.getByRole("button", { name: /Générer les voix manquantes/i })).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("masque 100 % des boutons d'écriture et de secours vocal en mode consultation_drive", async () => {
    renderMontageApp("/montage");
    const modeSelect = (await screen.findByLabelText(
      /Mode de fabrication par défaut de l'épisode/i,
    )) as HTMLSelectElement;
    fireEvent.change(modeSelect, { target: { value: "SCENE_COMPLETE_IA" } });
    await screen.findByRole("region", { name: /Panneau Scène complète/i });

    // Basculer en mode Consultation (drive readonly)
    fireEvent.click(screen.getByRole("button", { name: "Paramètres" }));
    fireEvent.click(await screen.findByRole("button", { name: /^Mode Consultation$/i }));
    fireEvent.click(screen.getByRole("button", { name: /Fermer les paramètres/i }));

    const panel = await screen.findByRole("region", { name: /Panneau Scène complète/i });
    expect(within(panel).getByText("@Image1")).toBeInTheDocument();
    expect(within(panel).queryByLabelText(/Uploader un rush de scène/i)).toBeNull();
    expect(within(panel).queryByRole("button", { name: /Importer depuis la boîte Flow/i })).toBeNull();
    expect(within(panel).queryByRole("button", { name: /Exporter le pack d'ingrédients/i })).toBeNull();
    expect(within(panel).queryByRole("button", { name: /Générer le prompt de scène/i })).toBeNull();
    expect(within(panel).queryByText(/Secours vocal/i)).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
