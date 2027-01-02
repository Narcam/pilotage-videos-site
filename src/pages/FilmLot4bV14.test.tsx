import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import { StudioProvider } from "../hooks/useStudioStore";

function renderApp(initialRoute = "/montage") {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <StudioProvider>
        <App />
      </StudioProvider>
    </MemoryRouter>,
  );
}

describe("Lot 4b v1.4 — Onglet Film final en mode SCENE_COMPLETE_IA", () => {
  let fetchSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    window.history.replaceState({}, "", "/?fixture=1#/montage");
    fetchSpy = vi.fn(() => Promise.reject(new Error("Network forbidden in fixture mode")));
    vi.stubGlobal("fetch", fetchSpy);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    window.history.replaceState({}, "", "/");
  });

  it("lève le verrou lip-sync, bloque si une scène n'a pas de rush, gère le toggle musique et valide les cartons", async () => {
    renderApp("/montage");

    // Basculer en SCENE_COMPLETE_IA depuis Montage
    const modeSelect = await screen.findByLabelText(
      /Mode de fabrication par défaut de l'épisode/i,
    );
    fireEvent.change(modeSelect, { target: { value: "SCENE_COMPLETE_IA" } });
    await screen.findByRole("region", { name: /Panneau Scène complète/i });

    // Naviguer vers Film final
    fireEvent.click(screen.getAllByRole("link", { name: /Film final/i })[0]!);
    await screen.findByRole("article", { name: /Assemblage du film/i });

    // Verrou lip-sync levé
    expect(screen.queryByText(/Synchronisation du visage requise avant le film final/i)).toBeNull();

    // Cas négatif : scènes actives sans rush -> blocking_scene_complete bloque l'assemblage
    const blockerAlert = screen.getByRole("alert", { name: /Scènes actives sans rush vidéo/i });
    expect(blockerAlert).toBeInTheDocument();
    expect(within(blockerAlert).getByRole("button", { name: /Ouvrir dans Montage/i })).toBeInTheDocument();
    const assembleBtn = screen.getByRole("button", { name: /Assembler le film final/i });
    expect(assembleBtn).toBeDisabled();

    // Toggle musique multi-scènes présent et activé par défaut
    const musicToggle = screen.getByRole("checkbox", {
      name: /Inclure la musique multi-scènes au montage/i,
    }) as HTMLInputElement;
    expect(musicToggle.checked).toBe(true);
    fireEvent.click(musicToggle);
    expect(musicToggle.checked).toBe(false);

    // Cartons Titre & Fin : validation négative (texte vide si activé)
    const cartonsPanel = screen.getByRole("article", { name: /Cartons Titre et Fin/i });
    fireEvent.click(within(cartonsPanel).getByRole("checkbox", { name: /Activer Carton d'ouverture/i }));
    fireEvent.click(within(cartonsPanel).getByRole("button", { name: /Enregistrer les cartons/i }));
    await within(cartonsPanel).findByText(/texte principal du carton d'ouverture est requis/i);

    // Édition valide & sauvegarde persistée
    const titleInput = within(cartonsPanel).getByLabelText(/Texte principal \(Carton d'ouverture\)/i);
    fireEvent.change(titleInput, { target: { value: "Épisode 1 — La Brume" } });
    fireEvent.change(
      within(cartonsPanel).getByLabelText(/Style \(Carton d'ouverture\)/i),
      { target: { value: "fade_over_video" } },
    );
    fireEvent.click(within(cartonsPanel).getByRole("button", { name: /Enregistrer les cartons/i }));
    await within(cartonsPanel).findByText(/Cartons titre et fin enregistrés/i);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("masque l'édition des cartons et les boutons d'assemblage en mode consultation_drive", async () => {
    window.history.replaceState({}, "", "/?fixture=1#/film");
    renderApp("/film");
    await screen.findByLabelText(/Version affichée/i);

    fireEvent.click(screen.getByRole("button", { name: "Paramètres" }));
    fireEvent.click(await screen.findByRole("button", { name: /^Mode Consultation$/i }));
    fireEvent.click(screen.getByRole("button", { name: /Fermer les paramètres/i }));

    await waitFor(() => {
      expect(screen.getByText(/Consultation en lecture seule/i)).toBeInTheDocument();
    });

    expect(screen.queryByRole("article", { name: /Cartons Titre et Fin/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /Assembler le film final/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /Créer un aperçu rapide/i })).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
