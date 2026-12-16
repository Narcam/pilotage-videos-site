import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import { StudioProvider } from "../hooks/useStudioStore";

function renderFilmFixtureApp(initialRoute = "/film") {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <StudioProvider>
        <App />
      </StudioProvider>
    </MemoryRouter>,
  );
}

describe("Atelier Film final J5b (?fixture=1)", () => {
  let fetchSpy: ReturnType<typeof vi.fn>;
  let writeTextMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    window.history.replaceState({}, "", "/?fixture=1#/film");
    fetchSpy = vi.fn(() => Promise.reject(new Error("Network forbidden in fixture mode")));
    vi.stubGlobal("fetch", fetchSpy);
    writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: writeTextMock },
      configurable: true,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    window.history.replaceState({}, "", "/");
  });

  it("renders player, version selector (V2/V1/Aperçu rapide), scene cache summary, and non-blocking diagnostic", async () => {
    const { container } = renderFilmFixtureApp("/film");

    const versionSelect = (await screen.findByLabelText(/Version affichée/i)) as HTMLSelectElement;
    const optionTexts = Array.from(versionSelect.options).map((opt) => opt.textContent ?? "");
    expect(optionTexts.some((t) => t.includes("Film final V2"))).toBe(true);
    expect(optionTexts.some((t) => t.includes("Film final V1"))).toBe(true);
    expect(optionTexts.some((t) => t.includes("Aperçu rapide"))).toBe(true);

    expect(screen.getByText(/20 plans/i)).toBeInTheDocument();
    expect(screen.getByText(/3 scène\(s\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Diagnostic visuel informatif \(non bloquant\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Clip C012/)).toBeInTheDocument();
    const initialText = container.textContent ?? "";
    expect(initialText).not.toMatch(/SC\d+_PL\w+/);
    expect(initialText).not.toMatch(/REF_(PERSO|DECOR|AUTRE)_/);
    expect(screen.getByLabelText(/Marc/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Claire/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Plage Galets Noirs/i)).toBeInTheDocument();

    fireEvent.change(versionSelect, { target: { value: "__preview__" } });
    expect(screen.getByText("Aperçu rapide")).toBeInTheDocument();

    for (const el of container.querySelectorAll("img, video, audio")) {
      expect(el.getAttribute("src") ?? "").not.toContain("127.0.0.1:5185");
    }
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("runs quick preview, enforces 409 guard on C012 with redirect to Montage, then allows final render once resolved despite qc_diagnostic", async () => {
    const { container } = renderFilmFixtureApp("/film");

    // 1. Quick preview is never blocked by C012 or qc_diagnostic
    fireEvent.click(await screen.findByRole("button", { name: /Créer un aperçu rapide/i }));
    await waitFor(() => {
      expect(screen.getByText(/Création de l'aperçu rapide lancée/i)).toBeInTheDocument();
    });

    // 2. Final render blocked by C012 -> displays clear French guidance without HTTP 409 / LatentSync
    fireEvent.click(screen.getByRole("button", { name: /Assembler le film final/i }));
    await waitFor(() => {
      expect(
        screen.getByText(/L'assemblage final a été bloqué car un ou plusieurs plans parlants/i),
      ).toBeInTheDocument();
    });
    expect(screen.getByText(/Plan C012/i)).toBeInTheDocument();

    // 3. Resolve simulated blocking clip C012, then run final render -> produces V3 despite qc_diagnostic
    fireEvent.click(
      screen.getByRole("button", { name: /Marquer les visages synchronisés \(test\)/i }),
    );
    await waitFor(() => {
      expect(screen.getByText(/Prêt pour le film final/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Assembler le film final/i }));
    await waitFor(() => {
      const versionSelect = screen.getByLabelText(/Version affichée/i) as HTMLSelectElement;
      const optionTexts = Array.from(versionSelect.options).map((o) => o.textContent ?? "");
      expect(optionTexts.some((t) => t.includes("Film final V3"))).toBe(true);
    });

    // 4. Button "Ouvrir dans Montage" navigates to Montage
    // Re-open Montage check on a fresh render or after final render? Let's verify in next block or here
    const text = container.textContent ?? "";
    for (const forbidden of [
      "h264_nvenc",
      "libx264",
      "sm_120",
      "LatentSync",
      "ffmpeg",
      "HTTP 409",
      "SHFileOperationW",
      "€",
      "$",
      "D:\\",
      "C:\\",
    ]) {
      expect(text).not.toContain(forbidden);
    }
    expect(text).not.toMatch(/powershell/i);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("navigates to Montage from the blocking alert button", async () => {
    renderFilmFixtureApp("/film");

    fireEvent.click(await screen.findByRole("button", { name: /Ouvrir dans Montage/i }));
    expect(await screen.findByText(/20 clips actifs/i)).toBeInTheDocument();
  });

  it("supports Bible closure (Issue 1 + copyable @ag-bible-keeper prompt), Option A reopen, without-Bible closure (Issue 2), and Recycle Bin cleanup (Issue 3)", async () => {
    const { container } = renderFilmFixtureApp("/film");

    // Issue 1: toggle checklist item Plage Galets Noirs & prepare lot
    const decorCheckbox = (await screen.findByLabelText(/Plage Galets Noirs/i)) as HTMLInputElement;
    const closureSection = screen.getByLabelText(/Clôturer avec mise à jour de la Bible/i);
    expect(closureSection.textContent ?? "").not.toMatch(/REF_(PERSO|DECOR|AUTRE)_/);
    expect(decorCheckbox.checked).toBe(false);
    fireEvent.click(decorCheckbox);
    expect(decorCheckbox.checked).toBe(true);

    fireEvent.change(screen.getByLabelText(/Notes complémentaires pour la Bible/i), {
      target: { value: "Validation du phare et de la grève." },
    });
    fireEvent.click(screen.getByRole("button", { name: /Préparer le lot pour la Bible/i }));

    await waitFor(() => {
      expect(screen.getByText(/Vérification de la Bible réussie \(0 erreur\)/i)).toBeInTheDocument();
    });
    const promptRegion = screen.getByLabelText(/Prompt relais pour @ag-bible-keeper/i);
    expect(promptRegion.textContent).toContain("@ag-bible-keeper");
    expect(promptRegion.textContent).toContain("REF_DECOR_PlageGaletsNoirs");

    fireEvent.click(
      within(promptRegion).getByRole("button", { name: /Copier le prompt relais/i }),
    );
    await waitFor(() => {
      expect(writeTextMock).toHaveBeenCalledTimes(1);
      expect(writeTextMock.mock.calls[0]?.[0]).toContain("@ag-bible-keeper");
    });

    // Option A reopen from READY_FOR_BIBLE_MERGE -> En cours
    fireEvent.click(screen.getByRole("button", { name: /Rouvrir l'épisode pour retouches/i }));
    await waitFor(() => {
      expect(screen.getByText(/Épisode rouvert pour retouches/i)).toBeInTheDocument();
      expect(screen.getAllByText(/En cours/i).length).toBeGreaterThan(0);
    });

    // Issue 2: close without Bible (simple confirmation)
    fireEvent.click(screen.getByRole("button", { name: /Clôturer sans modifier la Bible/i }));
    fireEvent.click(screen.getByRole("button", { name: /Confirmer la clôture sans Bible/i }));
    await waitFor(() => {
      expect(
        screen.getAllByText(/Terminé \(sans synchro Bible\)/i).length,
      ).toBeGreaterThan(0);
    });

    // Option A post-merge technical warning appears and confirms reopen
    expect(
      screen.getByText(/réouverture technique après clôture/i),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Rouvrir l'épisode pour retouches/i }));
    fireEvent.click(screen.getByRole("button", { name: /Confirmer la réouverture technique/i }));
    await waitFor(() => {
      expect(screen.getByText(/Épisode rouvert pour retouches/i)).toBeInTheDocument();
    });

    // Issue 3: Windows Recycle Bin cleanup updates counts immediately
    const cleanupSection = screen.getByLabelText(/Libérer l'espace temporaire/i);
    expect(within(cleanupSection).getByText(/13 fichier\(s\)/i)).toBeInTheDocument();

    fireEvent.click(
      within(cleanupSection).getByRole("button", { name: /Déplacer dans la Corbeille/i }),
    );
    fireEvent.click(
      within(cleanupSection).getByRole("button", { name: /Confirmer l'envoi dans la Corbeille/i }),
    );

    await waitFor(() => {
      expect(within(cleanupSection).getByText(/5 fichier\(s\) envoyé\(s\) dans la Corbeille/i)).toBeInTheDocument();
      expect(within(cleanupSection).getByText(/8 fichier\(s\)/i)).toBeInTheDocument();
    });

    const text = container.textContent ?? "";
    for (const forbidden of [
      "h264_nvenc",
      "libx264",
      "sm_120",
      "LatentSync",
      "ffmpeg",
      "HTTP 409",
      "SHFileOperationW",
      "€",
      "$",
      "D:\\",
      "C:\\",
    ]) {
      expect(text).not.toContain(forbidden);
    }
    expect(text).not.toMatch(/powershell/i);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("hides 100% of assembly, closure, Recycle Bin, and reopen buttons in consultation_drive mode", async () => {
    renderFilmFixtureApp("/film");
    await screen.findByLabelText(/Version affichée/i);

    fireEvent.click(screen.getByRole("button", { name: "Paramètres" }));
    fireEvent.click(await screen.findByRole("button", { name: /^Mode Consultation$/i }));
    fireEvent.click(screen.getByRole("button", { name: /Fermer les paramètres/i }));

    await waitFor(() => {
      expect(screen.getByText(/Consultation en lecture seule/i)).toBeInTheDocument();
    });

    // Read-only player and diagnostic remain visible
    expect(screen.getByLabelText(/Version affichée/i)).toBeInTheDocument();
    expect(screen.getByText(/Diagnostic visuel informatif \(non bloquant\)/i)).toBeInTheDocument();

    // All write/assembly/closure/cleanup/reopen buttons strictly absent
    expect(screen.queryByRole("button", { name: /Créer un aperçu rapide/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Assembler le film final/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Préparer le lot pour la Bible/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Clôturer sans modifier la Bible/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Déplacer dans la Corbeille/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Rouvrir l'épisode pour retouches/i })).not.toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
