import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import { StudioProvider } from "../hooks/useStudioStore";

function renderHistoireApp(initialRoute = "/histoire") {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <StudioProvider>
        <App />
      </StudioProvider>
    </MemoryRouter>,
  );
}

describe("Lot 4a v1.4 — Mode Scène complète, Signature vocale & Planche Décor", () => {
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

  it("bascule SCENE_COMPLETE_IA dans le sélecteur d'épisode sans régression sur ANIMATION_FLOW / KEN_BURNS_2D", async () => {
    renderHistoireApp("/histoire");
    await screen.findByText(/Mémoire de l'univers \(lecture seule\)/i);

    const modeSelect = screen.getByLabelText(
      /Mode de fabrication de l'épisode/i,
    ) as HTMLSelectElement;
    expect(modeSelect).toBeInTheDocument();

    fireEvent.change(modeSelect, { target: { value: "SCENE_COMPLETE_IA" } });
    await waitFor(() => {
      expect(modeSelect.value).toBe("SCENE_COMPLETE_IA");
    });

    const castingSection = screen.getByRole("region", { name: /Casting vocal/i });
    expect(within(castingSection).getAllByText(/Signature vocale \(anglais\)/i).length).toBeGreaterThan(0);
    expect(within(castingSection).getAllByText(/Voix de secours \(optionnelle\)/i).length).toBeGreaterThan(0);

    // Non-régression sur les deux modes historiques
    fireEvent.change(modeSelect, { target: { value: "KEN_BURNS_2D" } });
    await waitFor(() => {
      expect(modeSelect.value).toBe("KEN_BURNS_2D");
    });
    expect(within(castingSection).queryByText(/Voix de secours \(optionnelle\)/i)).toBeNull();

    fireEvent.change(modeSelect, { target: { value: "ANIMATION_FLOW" } });
    await waitFor(() => {
      expect(modeSelect.value).toBe("ANIMATION_FLOW");
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("édite et sauvegarde voice_prompt_en (Signature vocale) sur un personnage modifiable", async () => {
    renderHistoireApp("/histoire");
    await screen.findByText(/Mémoire de l'univers \(lecture seule\)/i);

    const promptInput = screen.getByLabelText(
      /Signature vocale \(anglais\) pour Thomas/i,
    ) as HTMLTextAreaElement;
    const card = promptInput.closest("li");
    expect(card).not.toBeNull();

    fireEvent.change(promptInput, {
      target: { value: "Warm gravelly baritone, calm coastal cadence" },
    });
    const saveBtn = within(card as HTMLElement).getByRole("button", { name: /Enregistrer/i });
    expect(saveBtn).not.toBeDisabled();
    fireEvent.click(saveBtn);

    await waitFor(() => {
      expect(screen.getByText(/Signature vocale de Thomas enregistrée\./i)).toBeInTheDocument();
    });
    expect(promptInput.value).toBe("Warm gravelly baritone, calm coastal cadence");
    expect(saveBtn).toBeDisabled();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("affiche location_sheet uniquement sur les décors et jamais sur personnages ni éléments", async () => {
    renderHistoireApp("/histoire");
    await screen.findByText(/Mémoire de l'univers \(lecture seule\)/i);

    const articles = Array.from(document.querySelectorAll<HTMLElement>("article[data-ref-id]"));
    const decorArticles = articles.filter((a) => a.dataset.refId?.startsWith("REF_DECOR_"));
    const persoArticles = articles.filter((a) => a.dataset.refId?.startsWith("REF_PERSO_"));
    const otherArticles = articles.filter((a) => a.dataset.refId?.startsWith("REF_AUTRE_"));

    expect(decorArticles.length).toBeGreaterThan(0);
    for (const art of decorArticles) {
      expect(
        within(art as HTMLElement).getByText(/Planche multi-angles \(3–4 vues, 16:9\)/i),
      ).toBeInTheDocument();
      expect(
        within(art as HTMLElement).queryByText(/Planche de rotation \(multi-vues\)/i),
      ).toBeNull();
    }

    expect(persoArticles.length).toBeGreaterThan(0);
    for (const art of persoArticles) {
      expect(
        within(art as HTMLElement).queryByText(/Planche multi-angles \(3–4 vues, 16:9\)/i),
      ).toBeNull();
    }

    expect(otherArticles.length).toBeGreaterThan(0);
    for (const art of otherArticles) {
      expect(
        within(art as HTMLElement).queryByText(/Planche multi-angles \(3–4 vues, 16:9\)/i),
      ).toBeNull();
    }

    // Formulaire de création : bascule PERSO -> DECOR -> AUTRE
    const refTypeSelect = screen.getByLabelText(/Type d'élément/i) as HTMLSelectElement;
    const createSheetSelect = document.getElementById("new-ref-sheet-mode") as HTMLSelectElement;
    expect(createSheetSelect).not.toBeNull();

    expect(
      within(createSheetSelect).queryByText(/Planche multi-angles \(3–4 vues, 16:9\)/i),
    ).toBeNull();

    fireEvent.change(refTypeSelect, { target: { value: "DECOR" } });
    expect(
      within(createSheetSelect).getByText(/Planche multi-angles \(3–4 vues, 16:9\)/i),
    ).toBeInTheDocument();
    expect(
      within(createSheetSelect).queryByText(/Planche de rotation \(multi-vues\)/i),
    ).toBeNull();

    fireEvent.change(refTypeSelect, { target: { value: "autre" } });
    expect(
      within(createSheetSelect).queryByText(/Planche multi-angles \(3–4 vues, 16:9\)/i),
    ).toBeNull();
    expect(
      within(createSheetSelect).getByText(/Planche de rotation \(multi-vues\)/i),
    ).toBeInTheDocument();

    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
