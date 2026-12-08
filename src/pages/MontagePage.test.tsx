import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import { StudioProvider } from "../hooks/useStudioStore";

function renderMontageFixtureApp(initialRoute = "/montage") {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <StudioProvider>
        <App />
      </StudioProvider>
    </MemoryRouter>,
  );
}

describe("Atelier Montage J3b (?fixture=1)", () => {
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

  it("supports + Scène, + Clip intercalaire (C005A without renumbering C006), discard and restore", async () => {
    const { container } = renderMontageFixtureApp("/montage");

    expect(screen.getByText("20 clips actifs")).toBeInTheDocument();
    expect(container.querySelectorAll('[data-waveform="true"]').length).toBeGreaterThan(0);

    // Select C005 first
    const c005Btn = screen.getAllByRole("button", { name: /C005/i })[0]!;
    fireEvent.click(c005Btn);

    // + Clip intercalaire after C005 -> C005A while keeping C006 untouched
    fireEvent.click(screen.getByRole("button", { name: /\+ Clip/i }));
    fireEvent.change(screen.getByLabelText(/Description visuelle du clip/i), {
      target: { value: "Insert main sur le câble coaxial" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Créer ce clip/i }));

    await waitFor(() => {
      expect(screen.getByText("21 clips actifs")).toBeInTheDocument();
      expect(screen.getAllByRole("button", { name: /C005A/i }).length).toBeGreaterThan(0);
      expect(screen.getAllByRole("button", { name: /C006/i }).length).toBeGreaterThan(0);
    });

    // + Scène creates SC04 with initial clip
    fireEvent.click(screen.getByRole("button", { name: /\+ Scène/i }));
    fireEvent.change(screen.getByLabelText(/Titre de la scène/i), {
      target: { value: "Le Phare" },
    });
    fireEvent.change(screen.getByLabelText(/Atmosphère de la scène/i), {
      target: { value: "Brume dorée" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Créer cette scène/i }));

    await waitFor(() => {
      expect(screen.getByText(/SC04 — Le Phare/i)).toBeInTheDocument();
      expect(screen.getByText("22 clips actifs")).toBeInTheDocument();
    });

    // Discard current clip C005A -> Clips écartés (2), then restore it
    fireEvent.click(screen.getAllByRole("button", { name: /C005A/i })[0]!);
    fireEvent.click(screen.getByRole("button", { name: /Écarter ce clip/i }));

    await waitFor(() => {
      expect(screen.getByText("21 clips actifs")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Clips écartés \(2\)/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Clips écartés \(2\)/i }));
    const c005aEntry = screen.getByText(/C005A ·/i).closest("li");
    expect(c005aEntry).not.toBeNull();
    fireEvent.click(
      within(c005aEntry!).getByRole("button", {
        name: /Réintégrer à sa place d'origine/i,
      }),
    );

    await waitFor(() => {
      expect(screen.getByText("22 clips actifs")).toBeInTheDocument();
      expect(screen.getAllByRole("button", { name: /C005A/i }).length).toBeGreaterThan(0);
    });

    expect(fetchSpy).not.toHaveBeenCalled();
  }, 15000);

  it("edits creative sheet, 3 micro-settings (auto Image animée 2D), versioned keyframe & voice regens", async () => {
    const { container } = renderMontageFixtureApp("/montage");

    // Select C004 (speaking clip with rush)
    fireEvent.click(screen.getAllByRole("button", { name: /C004/i })[0]!);
    expect(screen.getByText(/SC01_PL04 \(C004\)/i)).toBeInTheDocument();

    // Edit description + translate FR -> EN
    fireEvent.change(screen.getByLabelText(/^Description visuelle$/i), {
      target: { value: "Claire regarde la lanterne dans la brume." },
    });
    fireEvent.click(screen.getByRole("button", { name: /Traduire en consigne visuelle/i }));
    await waitFor(() => {
      const enBox = screen.getByLabelText(/Consigne visuelle \(anglais\)/i) as HTMLTextAreaElement;
      expect(enBox.value).toContain("warm glowing brass lantern");
    });

    // Micro-setting 1: Visage qui parle -> Gauche
    fireEvent.click(screen.getByRole("button", { name: /^Gauche$/i }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /^Gauche$/i })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
    });

    // Micro-setting 3: Son ambiant du clip enabled on rush clip
    const ambientSlider = screen.getByLabelText(/Son ambiant du clip/i) as HTMLInputElement;
    expect(ambientSlider).not.toBeDisabled();
    fireEvent.change(ambientSlider, { target: { value: "40" } });
    fireEvent.blur(ambientSlider);

    // Micro-setting 2: Switch to Image animée 2D -> voice_fit automatic
    fireEvent.click(screen.getByRole("button", { name: /^Image animée 2D$/i }));
    await waitFor(() => {
      expect(screen.getByText(/Automatique \(Image animée 2D\)/i)).toBeInTheDocument();
      expect(
        screen.getByText(/Durée automatique \(calée sur la voix en Image animée 2D\)/i),
      ).toBeInTheDocument();
    });

    // Save creative sheet
    fireEvent.click(screen.getByRole("button", { name: /Enregistrer la fiche/i }));
    await waitFor(() => {
      expect(screen.getByText(/Fiche du clip enregistrée/i)).toBeInTheDocument();
    });

    // Regenerate keyframe -> 2 / 2 & badge "Vidéo à rafraîchir"
    fireEvent.click(screen.getByRole("button", { name: /Régénérer l'image clé/i }));
    await waitFor(() => {
      expect(screen.getByText("Image 2 / 2")).toBeInTheDocument();
      expect(screen.getAllByText(/Vidéo à rafraîchir/i).length).toBeGreaterThan(0);
    });
    fireEvent.click(screen.getByRole("button", { name: /Image clé précédente/i }));
    await waitFor(() => {
      expect(screen.getByText("Image 1 / 2")).toBeInTheDocument();
    });

    // Regenerate voice -> Voix 2 / 2 & navigate back
    fireEvent.click(screen.getByRole("button", { name: /Régénérer la voix/i }));
    await waitFor(() => {
      expect(screen.getByText("Voix 2 / 2")).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: /Voix précédente/i }));
    await waitFor(() => {
      expect(screen.getByText("Voix 1 / 2")).toBeInTheDocument();
    });

    // Zero raw technical jargon, zero €, zero PowerShell, zero :5185 URLs
    const text = container.textContent ?? "";
    expect(text).not.toContain("KEN_BURNS_2D");
    expect(text).not.toContain("ANIMATION_FLOW");
    expect(text).not.toContain("stale_rush");
    expect(text).not.toContain("clip_code");
    expect(text).not.toContain("SHA-256");
    expect(text).not.toContain("Range 206");
    expect(text).not.toContain("€");
    expect(text).not.toMatch(/powershell/i);
    for (const el of container.querySelectorAll("img, video, audio")) {
      expect(el.getAttribute("src") ?? "").not.toContain("127.0.0.1:5185");
    }
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("supports music segments navigation/generation, SFX 8 families + upload modal, and episode trial duplication", async () => {
    const { container } = renderMontageFixtureApp("/montage");

    // Music segments: step Prise 1 / 2 -> 2 / 2, generate Prise 3 / 3
    expect(screen.getByText("Prise 1 / 2")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Prise suivante pour Thème de la Brume/i }));
    await waitFor(() => {
      expect(screen.getByText("Prise 2 / 2")).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: /Générer une nouvelle prise/i }));
    await waitFor(() => {
      expect(screen.getByText("Prise 3 / 3")).toBeInTheDocument();
    });

    // Switch to Bruitages tab (Radix Tabs)
    const sfxTab = screen.getByRole("tab", { name: /Bruitages/i });
    fireEvent.mouseDown(sfxTab);
    fireEvent.click(sfxTab);

    await waitFor(() => {
      expect(screen.getAllByText(/Variante 1 \/ 3/i).length).toBeGreaterThan(0);
    });

    // Step SFX variant
    fireEvent.click(screen.getByRole("button", { name: /Variante suivante pour Ressac sur galets/i }));
    await waitFor(() => {
      expect(screen.getByText(/Variante 2 \/ 3/i)).toBeInTheDocument();
    });

    // Verify 8 SFX families in selector
    const familySelect = screen.getByLabelText(/Famille sonore \(8\)/i) as HTMLSelectElement;
    expect(familySelect.options).toHaveLength(8);

    // Open + Ajouter un bruitage modal and upload mock WAV
    fireEvent.click(screen.getByRole("button", { name: /\+ Ajouter un bruitage/i }));
    const fileInput = screen.getByLabelText(/Fichier audio/i) as HTMLInputElement;
    const mockFile = new File([new Uint8Array([82, 73, 70, 70, 0, 0, 0, 0])], "cloche_brume.wav", {
      type: "audio/wav",
    });
    fireEvent.change(fileInput, { target: { files: [mockFile] } });
    fireEvent.click(screen.getByRole("button", { name: /Enregistrer le bruitage/i }));

    await waitFor(() => {
      expect(screen.getByText(/Bruitage « cloche_brume\.wav » ajouté/i)).toBeInTheDocument();
    });

    // Duplicate episode trial
    fireEvent.click(screen.getByRole("button", { name: /Dupliquer en nouvel essai/i }));
    fireEvent.change(screen.getByLabelText(/Nom de l'essai/i), {
      target: { value: "Essai Rythme Nerveux" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Créer ce nouvel essai/i }));

    await waitFor(() => {
      expect(screen.getByText(/Essai · Essai Rythme Nerveux/i)).toBeInTheDocument();
    });

    for (const el of container.querySelectorAll("img, video, audio")) {
      expect(el.getAttribute("src") ?? "").not.toContain("127.0.0.1:5185");
    }
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("hides all write, create, duplicate, edit, regen, and SFX upload controls in consultation_drive mode", async () => {
    renderMontageFixtureApp("/montage");

    fireEvent.click(screen.getByRole("button", { name: "Paramètres" }));
    fireEvent.click(screen.getByRole("button", { name: /^Mode Consultation$/i }));
    fireEvent.click(screen.getByRole("button", { name: /Fermer les paramètres/i }));

    await waitFor(() => {
      expect(screen.getByText(/Consultation en lecture seule/i)).toBeInTheDocument();
    });

    expect(screen.queryByRole("button", { name: /Dupliquer en nouvel essai/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /\+ Scène/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /\+ Clip/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Régénérer l'image clé/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Régénérer la voix/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Enregistrer la fiche/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Écarter ce clip/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /\+ Ajouter un bruitage/i })).not.toBeInTheDocument();
  });
});
