import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { StudioProvider } from "./hooks/useStudioStore";

function renderFixtureApp(initialRoute = "/montage") {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <StudioProvider>
        <App />
      </StudioProvider>
    </MemoryRouter>,
  );
}

describe("Studio Vidéo — Mode Fixture (?fixture=1)", () => {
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

  it("renders Montage with 20 active clips, Clips écartés (1) C019, and zero network calls", async () => {
    const { container } = renderFixtureApp("/montage");

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(screen.getAllByText("Studio Vidéo").length).toBeGreaterThan(0);
    expect(await screen.findByText("20 clips actifs")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Clips écartés \(1\)/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /C019/ })).not.toBeInTheDocument();

    // Navigate with ArrowRight keyboard shortcut
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getByText(/SC01 · Clip 2/)).toBeInTheDocument();

    // Open Clips écartés dialog to inspect C019
    fireEvent.click(screen.getByRole("button", { name: /Clips écartés \(1\)/i }));
    expect(screen.getByText(/C019 · Clip 19/)).toBeInTheDocument();

    // No € or PowerShell in rendered UI
    const textContent = container.textContent ?? "";
    expect(textContent).not.toContain("€");
    expect(textContent).not.toMatch(/powershell/i);
  });

  it("renders Histoire (read-only Bible) and Film final (non-blocking diagnostic)", async () => {
    renderFixtureApp("/histoire");
    expect(await screen.findByText(/Mémoire de l'univers \(lecture seule\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Miroir Drive synchronisé/i)).toBeInTheDocument();

    const { container: filmContainer } = renderFixtureApp("/film");
    expect(await screen.findByText(/Diagnostic visuel informatif \(non bloquant\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Clip C012/)).toBeInTheDocument();
    const filmText = filmContainer.textContent ?? "";
    expect(filmText).not.toMatch(/SC\d+_PL\w+/);
    expect(filmText).not.toMatch(/REF_(PERSO|DECOR|AUTRE)_/);
  });

  it("opens global SettingsDrawer, formats French job queue (10/20 cap + timestamps), and supports Drive ID validation", async () => {
    renderFixtureApp("/montage");
    await screen.findByText("20 clips actifs");
    fireEvent.click(screen.getByRole("button", { name: "Paramètres" }));
    expect(await screen.findByText("Paramètres du studio")).toBeInTheDocument();
    expect(screen.getByText(/File des tâches en cours/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Annuler la tâche en cours/i })).toBeInTheDocument();

    const jobsList = screen.getByRole("list", { name: /Liste des tâches récentes/i });
    const initialItems = within(jobsList).getAllByRole("listitem");
    expect(initialItems).toHaveLength(10);
    expect(within(jobsList).getByText("Contrôle matériel")).toBeInTheDocument();
    expect(within(jobsList).getAllByText("Synchronisation labiale").length).toBeGreaterThan(0);
    expect(jobsList.textContent).not.toContain("lipsync_local");
    expect(jobsList.textContent).not.toContain("preflight");
    expect(within(initialItems[0]!).getByText(/^\d{2}\/\d{2} \d{2}:\d{2}$/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Voir jusqu'à 20 tâches/i }));
    expect(within(jobsList).getAllByRole("listitem")).toHaveLength(20);

    fireEvent.click(screen.getByRole("button", { name: /Réduire à 10/i }));
    expect(within(jobsList).getAllByRole("listitem")).toHaveLength(10);

    const input = screen.getByLabelText(/Identifiant ou lien du dossier Données/i);
    fireEvent.change(input, { target: { value: "test@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: /Enregistrer le dossier/i }));
    expect(screen.getByText(/pas une adresse e-mail/i)).toBeInTheDocument();
  });
});
