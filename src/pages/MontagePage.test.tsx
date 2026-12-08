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
    fireEvent.click(screen.getByRole("tab", { name: /Fiche & réglages/i }));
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

    // Switch to Fiche & réglages tab
    fireEvent.click(screen.getByRole("tab", { name: /Fiche & réglages/i }));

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

    // Switch to Image & Voix tab
    fireEvent.click(screen.getByRole("tab", { name: /Image & Voix/i }));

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

describe("Atelier Montage J4b (?fixture=1)", () => {
  let fetchSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    window.history.replaceState({}, "", "/?fixture=1#/montage");
    fetchSpy = vi.fn(() => Promise.reject(new Error("Network forbidden in fixture mode")));
    vi.stubGlobal("fetch", fetchSpy);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
      configurable: true,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    window.history.replaceState({}, "", "/");
  });

  it("displays Flow card (EN prompt + duration + copy), Flow inbox suggestion and rush import (C005)", async () => {
    const { container } = renderMontageFixtureApp("/montage");

    expect(screen.getByText(/Vidéos prêtes : \d+ \/ 20/i)).toBeInTheDocument();

    // Select C005 (stale_rush: true, matches C005_SC01_PL05_flow_v2.mp4 in inbox)
    fireEvent.click(screen.getAllByRole("button", { name: /C005/i })[0]!);
    expect(screen.getByText(/SC01_PL05 \(C005\)/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Vidéo à rafraîchir/i).length).toBeGreaterThan(0);

    // Flow Card shows EN prompt with duration and copies on click
    expect(screen.getByText(/Carte Google Flow/i)).toBeInTheDocument();
    expect(screen.getByText(/Duration: 8s \(8 seconds\)/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Copier la consigne Flow/i }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /^Copié$/i })).toBeInTheDocument();
    });

    // Flow Inbox shows suggestion badge and imports rush -> clears stale_rush & increments Vidéo take
    expect(screen.getByText(/Boîte de réception \(3\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Suggéré pour ce clip/i)).toBeInTheDocument();
    expect(screen.getByText("Vidéo 1 / 1")).toBeInTheDocument();

    const suggestedRow = screen.getByText("C005_SC01_PL05_flow_v2.mp4").closest("li");
    expect(suggestedRow).not.toBeNull();
    fireEvent.click(within(suggestedRow!).getByRole("button", { name: /Importer ce fichier/i }));

    await waitFor(() => {
      expect(screen.getByText("Vidéo 2 / 2")).toBeInTheDocument();
    });
    expect(screen.queryByText(/Vidéo à rafraîchir/i)).not.toBeInTheDocument();

    expect(fetchSpy).not.toHaveBeenCalled();
    for (const el of container.querySelectorAll("img, video, audio")) {
      expect(el.getAttribute("src") ?? "").not.toContain("127.0.0.1:5185");
    }
  });

  it("renders Ken Burns 2D (C014), runs single & batch Lip-Sync, handles 409 prereq error, and switches Avant / Après + Synchro takes", async () => {
    const { container } = renderMontageFixtureApp("/montage");

    // 1. Ken Burns 2D on C014
    fireEvent.click(screen.getAllByRole("button", { name: /C014/i })[0]!);
    expect(screen.getByText(/SC02_PL07 \(C014\)/i)).toBeInTheDocument();
    expect(screen.getByText("Vidéo 1 / 1")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Mouvement de caméra/i), {
      target: { value: "pan_left" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Créer l'image animée 2D/i }));

    await waitFor(() => {
      expect(screen.getByText("Vidéo 2 / 2")).toBeInTheDocument();
    });

    // 2. Single Lip-Sync + Avant / Après + Synchro navigation on C004
    fireEvent.click(screen.getAllByRole("button", { name: /C004/i })[0]!);
    expect(screen.getByText(/SC01_PL04 \(C004\)/i)).toBeInTheDocument();
    expect(screen.getByText("Synchro 2 / 2")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Prise synchro précédente/i }));
    await waitFor(() => {
      expect(screen.getByText("Synchro 1 / 2")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Avant \(vidéo brute\)/i }));
    expect(screen.getByText(/Avant — Vidéo brute/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Après \(visage synchronisé\)/i }));
    expect(screen.getByText(/Après — Visage synchronisé/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Synchroniser le visage sur ce clip/i }));
    await waitFor(() => {
      expect(screen.getByText("Synchro 3 / 3")).toBeInTheDocument();
    });

    // 3. Batch Lip-Sync from header clears C012 stale lipsync
    const batchBtn = screen.getByRole("button", {
      name: /Synchroniser les visages à mettre à jour/i,
    });
    fireEvent.click(batchBtn);
    await waitFor(() => {
      expect(
        screen.queryByRole("button", { name: /Synchroniser les visages à mettre à jour/i }),
      ).not.toBeInTheDocument();
    });

    // 4. Missing prerequisite 409 French message on a newly inserted LIPSYNC_LOCAL clip without rush/voice
    fireEvent.click(screen.getByRole("button", { name: /\+ Clip/i }));
    const newClipDialog = screen.getByRole("dialog");
    fireEvent.change(within(newClipDialog).getByLabelText(/Description visuelle du clip/i), {
      target: { value: "Gros plan parlant sans rush" },
    });
    fireEvent.change(within(newClipDialog).getByLabelText(/Mode de fabrication/i), {
      target: { value: "LIPSYNC_LOCAL" },
    });
    fireEvent.click(within(newClipDialog).getByRole("button", { name: /Créer ce clip/i }));

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /Synchroniser le visage sur ce clip/i }),
      ).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: /Synchroniser le visage sur ce clip/i }));
    await waitFor(() => {
      expect(
        screen.getByText(/Ajoutez d'abord la vidéo source et la voix de ce clip\./i),
      ).toBeInTheDocument();
    });

    // Strict check: zero jargon, zero €, zero $, zero PowerShell, zero :5185
    const text = container.textContent ?? "";
    for (const forbidden of [
      "h264_nvenc",
      "libx264",
      "sm_120",
      "LatentSync",
      "ffmpeg",
      "HTTP 409",
      "KEN_BURNS_2D",
      "ANIMATION_FLOW",
      "LIPSYNC_LOCAL",
      "stale_rush",
      "stale_lipsync",
      "clip_code",
      "SHA-256",
      "Range 206",
      "€",
      "$",
    ]) {
      expect(text).not.toContain(forbidden);
    }
    expect(text).not.toMatch(/powershell/i);
    expect(fetchSpy).not.toHaveBeenCalled();
  }, 15000);

  it("hides all Flow, Ken Burns 2D, Lip-Sync, batch and take-switching controls in consultation_drive while keeping Avant / Après read-only", async () => {
    renderMontageFixtureApp("/montage");

    // Select C004 which has has_before_after: true
    fireEvent.click(screen.getAllByRole("button", { name: /C004/i })[0]!);
    expect(screen.getByRole("button", { name: /Avant \(vidéo brute\)/i })).toBeInTheDocument();

    // Switch to consultation_drive
    fireEvent.click(screen.getByRole("button", { name: "Paramètres" }));
    fireEvent.click(screen.getByRole("button", { name: /^Mode Consultation$/i }));
    fireEvent.click(screen.getByRole("button", { name: /Fermer les paramètres/i }));

    await waitFor(() => {
      expect(screen.getByText(/Consultation en lecture seule/i)).toBeInTheDocument();
    });

    // Avant / Après comparator remains visible and functional in read-only
    expect(screen.getByRole("button", { name: /Avant \(vidéo brute\)/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Après \(visage synchronisé\)/i })).toBeInTheDocument();

    // All write/import/render/sync/take-switching controls are strictly hidden
    expect(screen.queryByRole("button", { name: /Copier la consigne Flow/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Importer ce fichier/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Importer depuis un autre dossier/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Créer l'image animée 2D/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Synchroniser le visage sur ce clip/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Synchroniser les visages à mettre à jour/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Prise vidéo précédente/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Prise synchro précédente/i })).not.toBeInTheDocument();
  });

  it("navigates the 3 inspector tabs, uses short comparator labels with full tooltips, and confirms preflight refresh timestamp", async () => {
    renderMontageFixtureApp("/montage");

    // Select C004 which has has_before_after: true
    fireEvent.click(screen.getAllByRole("button", { name: /C004/i })[0]!);

    // 3 accessible inspector tabs (Vidéo & Flow active by default)
    const inspector = screen.getByRole("complementary", { name: /Inspecteur du clip/i });
    const inspectorTablist = within(inspector).getByRole("tablist", {
      name: /Sections de l'inspecteur du clip/i,
    });
    const tabs = within(inspectorTablist).getAllByRole("tab");
    expect(tabs).toHaveLength(3);
    expect(tabs[0]).toHaveTextContent("Vidéo & Flow");
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
    expect(tabs[1]).toHaveTextContent("Image & Voix");
    expect(tabs[1]).toHaveAttribute("aria-selected", "false");
    expect(tabs[2]).toHaveTextContent("Fiche & réglages");
    expect(tabs[2]).toHaveAttribute("aria-selected", "false");
    expect(within(inspector).getByRole("tabpanel")).toHaveAttribute(
      "aria-labelledby",
      "inspector-tab-video",
    );

    // Comparator short labels + full aria-label / title + new Flow upload label
    const beforeBtn = screen.getByRole("button", { name: /Avant \(vidéo brute\)/i });
    const afterBtn = screen.getByRole("button", { name: /Après \(visage synchronisé\)/i });
    const splitBtn = screen.getByRole("button", { name: /^Côte à côte$/i });
    expect(beforeBtn).toHaveTextContent(/^Avant$/);
    expect(beforeBtn).toHaveAttribute("title", "Avant (vidéo brute)");
    expect(afterBtn).toHaveTextContent(/^Après$/);
    expect(afterBtn).toHaveAttribute("title", "Après (visage synchronisé)");
    expect(splitBtn).toHaveTextContent(/^Côte à côte$/);
    expect(
      screen.getByRole("button", { name: /Importer depuis un autre dossier \(\.mp4\)/i }),
    ).toBeInTheDocument();

    // Navigate to Image & Voix tab
    fireEvent.click(tabs[1]!);
    expect(tabs[1]).toHaveAttribute("aria-selected", "true");
    expect(within(inspector).getByRole("tabpanel")).toHaveAttribute(
      "aria-labelledby",
      "inspector-tab-media",
    );
    expect(screen.getByRole("button", { name: /Régénérer l'image clé/i })).toBeInTheDocument();

    // Navigate to Fiche & réglages tab
    fireEvent.click(tabs[2]!);
    expect(tabs[2]).toHaveAttribute("aria-selected", "true");
    expect(within(inspector).getByRole("tabpanel")).toHaveAttribute(
      "aria-labelledby",
      "inspector-tab-sheet",
    );
    expect(screen.getByRole("button", { name: /Enregistrer la fiche/i })).toBeInTheDocument();

    // Open SettingsDrawer and verify preflight timestamp + Actualiser feedback
    fireEvent.click(screen.getByRole("button", { name: "Paramètres" }));
    expect(screen.getByText(/Vérifié à \d{2}:\d{2}:\d{2}/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^Actualiser$/i }));
    await waitFor(() => {
      expect(screen.getByText(/Vérifié à \d{2}:\d{2}:\d{2}/)).toBeInTheDocument();
    });
  });
});
