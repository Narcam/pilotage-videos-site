import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import { JobProgressCard } from "../components/JobProgressCard";
import type { Job } from "../contracts/companionSchemas";
import { StudioProvider, useStudioStore } from "../hooks/useStudioStore";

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

    expect(await screen.findByText("20 clips actifs")).toBeInTheDocument();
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
    expect(screen.getByText(/Clip 4 \(C004\)/i)).toBeInTheDocument();

    // Switch to Fiche & réglages tab
    fireEvent.click(screen.getByRole("tab", { name: /Fiche & réglages/i }));

    // Edit description + translate FR -> EN
    fireEvent.change(screen.getByLabelText(/^Description visuelle$/i), {
      target: { value: "Claire regarde la lanterne dans la brume." },
    });
    fireEvent.click(screen.getByRole("button", { name: /Traduire en consigne visuelle/i }));
    // Consigne visuelle (anglais) is collapsed by default (Lot 1b-2)
    const enToggle = screen.getByRole("button", { name: /Consigne visuelle \(anglais\)/i });
    fireEvent.click(enToggle);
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
    fireEvent.change(screen.getByLabelText(/Style d'animation/i), {
      target: { value: "KEN_BURNS_2D" },
    });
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
    fireEvent.click(screen.getByRole("button", { name: /^Générer l'image clé$/i }));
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
    fireEvent.click(await screen.findByRole("button", { name: /^Mode Consultation$/i }));
    fireEvent.click(screen.getByRole("button", { name: /Fermer les paramètres/i }));

    await waitFor(() => {
      expect(screen.getByText(/Consultation en lecture seule/i)).toBeInTheDocument();
    });

    expect(screen.queryByRole("button", { name: /Dupliquer en nouvel essai/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /\+ Scène/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /\+ Clip/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Générer l'image clé$/i })).not.toBeInTheDocument();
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
    expect(screen.getByText(/Clip 5 \(C005\)/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Vidéo à rafraîchir/i).length).toBeGreaterThan(0);

    // Flow Card shows EN prompt with duration, quality tip (Omni Flash 1.2, 360p -> Mettre à l'échelle en 1080p) and copies on click
    expect(screen.getByText(/Carte Google Flow/i)).toBeInTheDocument();
    expect(screen.getByText("C005_flow.mp4")).toBeInTheDocument();
    expect(screen.getByText(/Duration: 8s \(8 seconds\)/i)).toBeInTheDocument();
    expect(
      screen.getByText(
        /Dans Google Flow \(Omni Flash 1\.2\) : réglez la résolution sur 360p.*Mettre à l'échelle en 1080p/i,
      ),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Copier la consigne Flow/i }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /^Copié$/i })).toBeInTheDocument();
    });

    // Flow Inbox shows suggestion badge and imports rush -> clears stale_rush & increments Vidéo take
    expect(screen.getByText(/Boîte de réception \(3\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Suggéré pour ce clip/i)).toBeInTheDocument();
    expect(screen.getByText("Vidéo 1 / 1")).toBeInTheDocument();

    const videoPanel = screen.getByLabelText(/Vidéo du clip et comparaison/i);
    expect(videoPanel.textContent ?? "").not.toMatch(/SC\d+_PL\w+/);

    const suggestedRow = screen.getByText("C005_flow_v2.mp4").closest("li");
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
    expect(screen.getByText(/Clip 14 \(C014\)/i)).toBeInTheDocument();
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
    expect(screen.getByText(/Clip 4 \(C004\)/i)).toBeInTheDocument();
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
      name: /Synchroniser 1 visage à faire/i,
    });
    fireEvent.click(batchBtn);
    await waitFor(() => {
      expect(
        screen.queryByRole("button", { name: /Synchroniser .*visage.* à faire/i }),
      ).not.toBeInTheDocument();
    });

    // 4. Missing prerequisite 409 French message on a newly inserted LIPSYNC_LOCAL clip without rush/voice
    fireEvent.click(screen.getByRole("button", { name: /\+ Clip/i }));
    const newClipDialog = screen.getByRole("dialog");
    fireEvent.change(within(newClipDialog).getByLabelText(/Description visuelle du clip/i), {
      target: { value: "Gros plan parlant sans rush" },
    });
    fireEvent.click(
      within(newClipDialog).getByRole("checkbox", {
        name: /Synchronisation labiale PC/i,
      }),
    );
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
    fireEvent.click(await screen.findByRole("button", { name: /^Mode Consultation$/i }));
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
    expect(screen.queryByRole("button", { name: /Synchroniser .*visage.* à faire/i })).not.toBeInTheDocument();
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
    expect(screen.getByRole("button", { name: /^Générer l'image clé$/i })).toBeInTheDocument();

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
    expect(await screen.findByText(/Vérifié à \d{2}:\d{2}:\d{2}/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^Actualiser$/i }));
    await waitFor(() => {
      expect(screen.getByText(/Vérifié à \d{2}:\d{2}:\d{2}/)).toBeInTheDocument();
    });
  });
});

describe("Atelier Montage J5b-fix (?fixture=1)", () => {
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

  it("displays readable take label, deletes a non-unique rush take with confirmation, and hides delete in consultation_drive", async () => {
    renderMontageFixtureApp("/montage");

    // C004 has 2 rush versions with readable labels
    fireEvent.click(screen.getAllByRole("button", { name: /C004/i })[0]!);
    expect(screen.getByText("Vidéo 2 / 2")).toBeInTheDocument();
    expect(screen.getByText("Google Flow · 25/11 13:15")).toBeInTheDocument();
    expect(screen.getAllByText("Synchro labiale · 25/11 14:20").length).toBeGreaterThan(0);

    const deleteBtn = screen.getByRole("button", { name: /^Supprimer cette prise$/i });
    fireEvent.click(deleteBtn);

    expect(screen.getByText(/Envoyer la prise « Google Flow · 25\/11 13:15 » à la Corbeille/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Confirmer la suppression/i }));

    await waitFor(() => {
      expect(screen.getByText("Vidéo 1 / 1")).toBeInTheDocument();
      expect(screen.getByText("Google Flow · 25/11 13:00")).toBeInTheDocument();
      expect(screen.getByText(/Prise vidéo envoyée à la Corbeille/i)).toBeInTheDocument();
    });

    // Only 1 take left -> delete button is hidden
    expect(screen.queryByRole("button", { name: /^Supprimer cette prise$/i })).not.toBeInTheDocument();

    // Select C008 (also 2 takes) and switch to consultation_drive -> delete button strictly hidden
    fireEvent.click(screen.getAllByRole("button", { name: /C008/i })[0]!);
    expect(screen.getByText("Vidéo 2 / 2")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Supprimer cette prise$/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Paramètres" }));
    fireEvent.click(await screen.findByRole("button", { name: /^Mode Consultation$/i }));
    fireEvent.click(screen.getByRole("button", { name: /Fermer les paramètres/i }));

    await waitFor(() => {
      expect(screen.getByText(/Consultation en lecture seule/i)).toBeInTheDocument();
    });
    expect(screen.queryByRole("button", { name: /^Supprimer cette prise$/i })).not.toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("renders a single <audio> control without duplicate Écouter button on music segments in fixture and read-only mode", async () => {
    const { container } = renderMontageFixtureApp("/montage");

    expect(screen.queryByRole("button", { name: /Écouter Thème de la Brume/i })).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Thème de la Brume — Prise 1/i).tagName).toBe("AUDIO");

    // Switch to consultation_drive: audio playback stays available while edit controls are hidden
    fireEvent.click(screen.getByRole("button", { name: "Paramètres" }));
    fireEvent.click(await screen.findByRole("button", { name: /^Mode Consultation$/i }));
    fireEvent.click(screen.getByRole("button", { name: /Fermer les paramètres/i }));

    await waitFor(() => {
      expect(screen.getByText(/Consultation en lecture seule/i)).toBeInTheDocument();
    });
    expect(screen.queryByRole("button", { name: /Écouter Thème de la Brume/i })).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Thème de la Brume — Prise 1/i).tagName).toBe("AUDIO");
    expect(screen.queryByRole("button", { name: /Générer une nouvelle prise/i })).not.toBeInTheDocument();

    for (const el of container.querySelectorAll("img, video, audio")) {
      expect(el.getAttribute("src") ?? "").not.toContain("127.0.0.1:5185");
    }
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("shows honest amber warning on used_fallback translation, Flow 360p->1080p tip, and batch lipsync launch + 409 skipped_reasons", async () => {
    renderMontageFixtureApp("/montage");

    // 1. Google Flow tip wording on C005
    fireEvent.click(screen.getAllByRole("button", { name: /C005/i })[0]!);
    expect(
      screen.getByText(
        /Dans Google Flow \(Omni Flash 1\.2\) : réglez la résolution sur 360p pour tester le mouvement, puis cliquez « Mettre à l'échelle en 1080p » sur la prise validée avant de la télécharger\./i,
      ),
    ).toBeInTheDocument();

    // 2. Fallback warning on FR -> EN translation
    fireEvent.click(screen.getByRole("tab", { name: /Fiche & réglages/i }));
    fireEvent.click(screen.getByRole("button", { name: /Traduire en consigne visuelle/i }));
    await waitFor(() => {
      expect(
        screen.getByText(/Traduction IA indisponible — texte de secours utilisé/i),
      ).toBeInTheDocument();
    });
    expect(screen.queryByText(/Consigne visuelle traduite/i)).not.toBeInTheDocument();

    // 3. Switch back to Vidéo & Flow tab, import suggested Flow rush on C005 to clear stale_rush, then run batch lipsync on C005 + C012
    fireEvent.click(screen.getByRole("tab", { name: /Vidéo & Flow/i }));
    const c005Row = screen.getByText("C005_flow_v2.mp4").closest("li");
    expect(c005Row).not.toBeNull();
    fireEvent.click(within(c005Row!).getByRole("button", { name: /Importer ce fichier/i }));
    await waitFor(() => {
      expect(screen.getByText("Vidéo 2 / 2")).toBeInTheDocument();
    });

    fireEvent.click(
      screen.getByRole("button", { name: /Synchroniser 1 visage à faire/i }),
    );
    await waitFor(() => {
      expect(
        screen.getByText(/1 plan en cours de synchronisation \(C012\)/i),
      ).toBeInTheDocument();
    });

    // Wait for fixture batch job completion
    await waitFor(() => {
      expect(
        screen.queryByRole("button", { name: /Synchroniser .*visage.* à faire/i }),
      ).not.toBeInTheDocument();
    });

    // 4. Insert unready LIPSYNC_LOCAL clip without video/voice -> batch returns 409 with skipped_reasons
    fireEvent.click(screen.getByRole("button", { name: /\+ Clip/i }));
    const dialog = screen.getByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText(/Description visuelle du clip/i), {
      target: { value: "Plan parlant sans vidéo ni voix" },
    });
    fireEvent.click(
      within(dialog).getByRole("checkbox", {
        name: /Synchronisation labiale PC/i,
      }),
    );
    fireEvent.click(within(dialog).getByRole("button", { name: /Créer ce clip/i }));

    await waitFor(() => {
      const batchBtn = screen.getByRole("button", { name: /Synchroniser 1 visage à faire/i });
      expect(batchBtn).toBeDisabled();
    });
    expect(screen.getByText(/Ajoutez d'abord la vidéo source et la voix des clips à synchroniser\./i)).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

function FailedJobTestTrigger() {
  const { reportFixtureFailedJobAction } = useStudioStore();
  return (
    <button
      type="button"
      onClick={() =>
        reportFixtureFailedJobAction({
          action: "lipsync_local",
          error:
            "Erreur lecture C:\\Users\\test\\rush.mp4 et D:\\Antigravity_Work\\Videos\\C004.mp4 : fichier corrompu",
          plan_id: "SC01_PL04",
          clip_code: "C004",
        })
      }
    >
      Déclencher job en échec de test
    </button>
  );
}

describe("Atelier Montage J5b-fix2 (?fixture=1)", () => {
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

  it("auto-switches Avant / Après comparator on rush & lipsync take navigation while preserving Côte à côte", async () => {
    renderMontageFixtureApp("/montage");

    // Select C004 which has Avant/Après and 2 rush + 2 lipsync versions
    fireEvent.click(screen.getAllByRole("button", { name: /C004/i })[0]!);
    const beforeBtn = screen.getByRole("button", { name: /Avant \(vidéo brute\)/i });
    const afterBtn = screen.getByRole("button", { name: /Après \(visage synchronisé\)/i });
    const splitBtn = screen.getByRole("button", { name: /^Côte à côte$/i });

    expect(afterBtn).toHaveAttribute("aria-pressed", "true");
    expect(beforeBtn).toHaveAttribute("aria-pressed", "false");

    // Step rush take -> auto-switches comparator to Avant
    fireEvent.click(screen.getByRole("button", { name: /Prise vidéo précédente/i }));
    await waitFor(() => {
      expect(screen.getByText("Vidéo 1 / 2")).toBeInTheDocument();
      expect(beforeBtn).toHaveAttribute("aria-pressed", "true");
    });

    // Step lipsync take -> auto-switches comparator back to Après
    fireEvent.click(screen.getByRole("button", { name: /Prise synchro précédente/i }));
    await waitFor(() => {
      expect(screen.getByText("Synchro 1 / 2")).toBeInTheDocument();
      expect(afterBtn).toHaveAttribute("aria-pressed", "true");
    });

    // Switch to Côte à côte -> stepping rush preserves split mode
    fireEvent.click(splitBtn);
    expect(splitBtn).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: /Prise vidéo suivante/i }));
    await waitFor(() => {
      expect(screen.getByText("Vidéo 2 / 2")).toBeInTheDocument();
    });
    expect(splitBtn).toHaveAttribute("aria-pressed", "true");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("updates <audio> src immediately when switching voice takes on Image & Voix", async () => {
    const { container } = renderMontageFixtureApp("/montage");

    fireEvent.click(screen.getAllByRole("button", { name: /C004/i })[0]!);
    fireEvent.click(screen.getByRole("tab", { name: /Image & Voix/i }));

    fireEvent.click(screen.getByRole("button", { name: /Régénérer la voix/i }));
    await waitFor(() => {
      expect(screen.getByText("Voix 2 / 2")).toBeInTheDocument();
    });

    const audioAfterRegen = screen.getByLabelText(/Écouter la voix/i) as HTMLAudioElement;
    const srcV2 = audioAfterRegen.getAttribute("src") ?? "";
    expect(srcV2).toBeTruthy();
    expect(srcV2).not.toContain("127.0.0.1:5185");

    fireEvent.click(screen.getByRole("button", { name: /Voix précédente/i }));
    await waitFor(() => {
      expect(screen.getByText("Voix 1 / 2")).toBeInTheDocument();
    });

    const audioAfterPrev = screen.getByLabelText(/Écouter la voix/i) as HTMLAudioElement;
    const srcV1 = audioAfterPrev.getAttribute("src") ?? "";
    expect(srcV1).toBeTruthy();
    expect(srcV1).not.toBe(srcV2);
    expect(srcV1).not.toContain("127.0.0.1:5185");

    for (const el of container.querySelectorAll("img, video, audio")) {
      expect(el.getAttribute("src") ?? "").not.toContain("127.0.0.1:5185");
    }
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("surfaces FAILED job errors in a visible alert banner without exposing raw disk paths", async () => {
    const { container } = render(
      <MemoryRouter initialEntries={["/montage"]}>
        <StudioProvider>
          <FailedJobTestTrigger />
          <App />
        </StudioProvider>
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole("button", { name: /Déclencher job en échec de test/i }));

    await waitFor(() => {
      const alertBanner = screen.getByRole("alert");
      expect(alertBanner).toHaveTextContent(/C004 — Erreur lecture/i);
      expect(alertBanner).toHaveTextContent(/fichier corrompu/i);
    });

    const domText = container.textContent ?? "";
    expect(domText).not.toMatch(/[A-Za-z]:\\/);
    expect(domText).not.toContain("C:\\");
    expect(domText).not.toContain("D:\\");

    fireEvent.click(screen.getByRole("button", { name: /Fermer l'alerte d'erreur/i }));
    await waitFor(() => {
      expect(screen.queryByText(/C004 — Erreur lecture/i)).not.toBeInTheDocument();
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe("Atelier Montage J5.5b (?fixture=1)", () => {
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

  it("supports 1-click continuity keyframe (and 409 on first clip), surgical trim + validation + reset", async () => {
    renderMontageFixtureApp("/montage");

    // First clip C001 -> bouton désactivé avec raison explicite
    expect(screen.getByText(/Clip 1 \(C001\)/i)).toBeInTheDocument();
    const firstClipExtractBtn = screen.getByRole("button", {
      name: /Reprendre la dernière image du clip précédent/i,
    });
    expect(firstClipExtractBtn).toBeDisabled();
    expect(
      screen.getByText(/Aucun clip actif précédent dans le montage pour reprendre une image\./i),
    ).toBeInTheDocument();

    // Second clip C002 -> extracts last frame from C001
    fireEvent.click(screen.getAllByRole("button", { name: /C002/i })[0]!);
    expect(screen.getByText(/Clip 2 \(C002\)/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Reprendre la dernière image du clip précédent/i }));
    await waitFor(() => {
      expect(screen.getByText(/Dernière image du clip C001 reprise \(Image 2 \/ 2\)/i)).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("tab", { name: /Image & Voix/i }));
    expect(screen.getByText("Image 2 / 2")).toBeInTheDocument();

    // Surgical trim on C004 (with Avant/Après comparator) — Rognage vidéo is collapsed by default (Lot 1b-2)
    fireEvent.click(screen.getAllByRole("button", { name: /C004/i })[0]!);
    fireEvent.click(screen.getByRole("tab", { name: /Vidéo & Flow/i }));
    fireEvent.click(screen.getByRole("button", { name: /Rognage vidéo/i }));

    // Invalid trim (< 0.5s) shows French validation message
    fireEvent.change(screen.getByLabelText(/Début \(s\)/i), { target: { value: "2.0" } });
    fireEvent.change(screen.getByLabelText(/Fin \(s\)/i), { target: { value: "2.2" } });
    fireEvent.click(screen.getByRole("button", { name: /Rogner la vidéo/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/au moins 0,5 s/i);

    // Valid trim (1.0s - 4.5s) -> Vidéo 3 / 3, switches comparator to Avant, updates duration
    fireEvent.change(screen.getByLabelText(/Début \(s\)/i), { target: { value: "1.0" } });
    fireEvent.change(screen.getByLabelText(/Fin \(s\)/i), { target: { value: "4.5" } });
    fireEvent.click(screen.getByRole("button", { name: /Rogner la vidéo/i }));

    await waitFor(() => {
      expect(screen.getByText("Vidéo 3 / 3")).toBeInTheDocument();
      expect(screen.getByText(/Rush : 3\.50 s/i)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Avant \(vidéo brute\)/i })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
    });

    // Reset trim -> restores original duration (6.04 s)
    fireEvent.click(screen.getByRole("button", { name: /Réinitialiser le rognage/i }));
    await waitFor(() => {
      expect(screen.getByText(/Rush : 6\.04 s/i)).toBeInTheDocument();
      expect(screen.getByText(/Rognage réinitialisé/i)).toBeInTheDocument();
    });

    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("supports batch 3 keyframes, Mix & Match retouch, expressive voice cues, and episode character state variants", async () => {
    renderMontageFixtureApp("/montage");

    // Select C004 and open Image & Voix
    fireEvent.click(screen.getAllByRole("button", { name: /C004/i })[0]!);
    fireEvent.click(screen.getByRole("tab", { name: /Image & Voix/i }));
    expect(screen.getByText("Image 1 / 1")).toBeInTheDocument();

    // Generate 3 proposals -> Image 4 / 4
    fireEvent.click(screen.getByRole("button", { name: /Générer 3 propositions/i }));
    await waitFor(() => {
      expect(screen.getByText("Image 4 / 4")).toBeInTheDocument();
    });

    // Create episode state variant -> visible
    fireEvent.click(screen.getByRole("button", { name: /\+ Créer une variante d'état \(épisode\)/i }));
    fireEvent.change(screen.getByLabelText(/^Entité$/i), {
      target: { value: "REF_PERSO_Marc" },
    });
    fireEvent.change(screen.getByLabelText(/Nom de variante/i), {
      target: { value: "manteau_mouille" },
    });
    fireEvent.change(screen.getByLabelText(/Apparence \(français\)/i), {
      target: { value: "Manteau bleu pétrole trempé par la pluie" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Créer la variante d'état/i }));

    await waitFor(() => {
      expect(screen.getByText(/Marc.*manteau/i)).toBeInTheDocument();
    });

    // Retouch keyframe using the newly created variant
    fireEvent.click(screen.getByRole("button", { name: /Retoucher l'image clé actuelle/i }));
    fireEvent.change(screen.getByLabelText(/Consigne de retouche/i), {
      target: { value: "Ajouter une lueur ambrée sur la manche et densifier la brume." },
    });
    const variantCheckbox = screen.getByLabelText(/Marc.*manteau/i);
    fireEvent.click(variantCheckbox);
    fireEvent.click(screen.getByRole("button", { name: /Appliquer la retouche/i }));

    await waitFor(() => {
      expect(screen.getByText("Image 5 / 5")).toBeInTheDocument();
    });

    // Expressive voice cues & natural vocal style in Fiche & réglages
    fireEvent.click(screen.getByRole("tab", { name: /Fiche & réglages/i }));
    fireEvent.click(screen.getByRole("button", { name: "[soupir]" }));
    const dialogueBox = screen.getByLabelText(/Réplique ou voix-off/i) as HTMLTextAreaElement;
    expect(dialogueBox.value).toContain("[soupir]");

    fireEvent.change(screen.getByLabelText(/Style vocal naturel/i), {
      target: { value: "Intime et chuchotée" },
    });
    expect((screen.getByLabelText(/Émotion vocale/i) as HTMLInputElement).value).toBe(
      "Intime et chuchotée",
    );
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("chains 'Écouter la scène' across active speaking clips and works in consultation_drive", async () => {
    const { container } = renderMontageFixtureApp("/montage");

    // In SC01, speaking clips are C004, C005, C006
    const listenSceneBtn = screen.getByRole("button", { name: /Écouter la scène/i });
    fireEvent.click(listenSceneBtn);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Arrêter la scène/i })).toBeInTheDocument();
      expect(screen.getByText(/En lecture · SC01 · C004 \(1 \/ 3\)/i)).toBeInTheDocument();
    });

    const sceneAudio = screen.getByTestId("scene-voice-audio") as HTMLAudioElement;
    expect(sceneAudio.getAttribute("src") ?? "").toBeTruthy();
    expect(sceneAudio.getAttribute("src") ?? "").not.toContain("127.0.0.1:5185");

    // Advance on audio ended -> C005 -> C006 -> stops
    fireEvent.ended(sceneAudio);
    await waitFor(() => {
      expect(screen.getByText(/En lecture · SC01 · C005 \(2 \/ 3\)/i)).toBeInTheDocument();
    });

    fireEvent.ended(sceneAudio);
    await waitFor(() => {
      expect(screen.getByText(/En lecture · SC01 · C006 \(3 \/ 3\)/i)).toBeInTheDocument();
    });

    fireEvent.ended(sceneAudio);
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Écouter la scène/i })).toBeInTheDocument();
    });

    // Switch to consultation_drive: Écouter la scène stays usable while all Niveau 2 write controls are hidden
    fireEvent.click(screen.getByRole("button", { name: "Paramètres" }));
    fireEvent.click(await screen.findByRole("button", { name: /^Mode Consultation$/i }));
    fireEvent.click(screen.getByRole("button", { name: /Fermer les paramètres/i }));

    await waitFor(() => {
      expect(screen.getByText(/Consultation en lecture seule/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Écouter la scène/i }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Arrêter la scène/i })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: /Arrêter la scène/i }));
    expect(screen.getByRole("button", { name: /Écouter la scène/i })).toBeInTheDocument();

    // Strict hiding of Niveau 2 write controls & SFX variant arrows in consultation_drive
    expect(
      screen.queryByRole("button", { name: /Reprendre la dernière image du clip précédent/i }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Rogner la vidéo/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Générer 3 propositions/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Retoucher l'image/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Créer la variante d'état/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "[soupir]" })).not.toBeInTheDocument();

    const sfxTab = screen.getByRole("tab", { name: /Bruitages/i });
    fireEvent.mouseDown(sfxTab);
    fireEvent.click(sfxTab);
    expect(
      screen.queryByRole("button", { name: /Variante suivante pour/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Variante précédente pour/i }),
    ).not.toBeInTheDocument();

    for (const el of container.querySelectorAll("img, video, audio")) {
      expect(el.getAttribute("src") ?? "").not.toContain("127.0.0.1:5185");
    }
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("ignores pre-existing FAILED jobs on initial load, shows live timer/progress on long jobs, and steps placed SFX within same family", async () => {
    renderMontageFixtureApp("/montage");

    // Pre-existing job_fixture_old_failed must NOT show an active error alert on load
    expect(screen.queryByText(/Ancien échec d'une session précédente/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    // Launch a long job (Ken Burns 2D on C014) -> shows elapsed mm:ss, progressbar, percentage, stage label
    fireEvent.click(screen.getAllByRole("button", { name: /C014/i })[0]!);
    vi.useFakeTimers();
    try {
      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: /Créer l'image animée 2D/i }));
      });
      const progressBar = screen.getByRole("progressbar");
      expect(progressBar).toHaveAttribute("aria-valuenow", "45");
      expect(screen.getByText("45 %")).toBeInTheDocument();
      expect(screen.getByText("Rendu image animée 2D")).toBeInTheDocument();
      expect(within(progressBar.parentElement!).getByText(/^\d{2}:\d{2}$/)).toBeInTheDocument();

      await act(async () => {
        vi.advanceTimersByTime(200);
      });
    } finally {
      vi.useRealTimers();
    }

    // Step placed SFX within same family while keeping clip/scene target and volume intact
    const sfxTab = screen.getByRole("tab", { name: /Bruitages/i });
    fireEvent.mouseDown(sfxTab);
    fireEvent.click(sfxTab);

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /Variante suivante pour Ressac sur galets/i }),
      ).toBeInTheDocument();
    });
    expect(screen.getByText(/Scènes SC01 → SC02/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Variante suivante pour Ressac sur galets/i }));
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /Variante suivante pour Clapotis contre la digue/i }),
      ).toBeInTheDocument();
      expect(screen.getByText(/Variante 2 \/ 3/i)).toBeInTheDocument();
    });
    // Scope & volume stay untouched
    expect(screen.getByText(/Scènes SC01 → SC02/i)).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe("Atelier Montage J5.5b-fix (?fixture=1)", () => {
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

  it("renders monotonic dual progress bars in JobProgressCard and strips ANSI/disk paths", () => {
    const baseJob: Job = {
      job_id: "job_dual_1",
      action: "lipsync_local",
      kind: "lipsync_local",
      status: "RUNNING",
      resumable: false,
      cancellable: true,
      exit_code: null,
      created_at: new Date().toISOString(),
      started_at: new Date().toISOString(),
      finished_at: null,
      lines: [
        "\u001b[32mInférence C008\u001b[0m sur D:\\Antigravity_Work\\Videos\\C008.mp4",
      ],
      next_line: 1,
      result: null,
      error: null,
      metadata: {
        progress_pct: 62,
        stage_label: "Clip 1/2 (C008) · Segment 4/13",
        sub_progress_pct: 56,
        sub_stage_label: "\u001b[36mInférence segment 4/13 : étape 14/25\u001b[0m",
      },
    };

    const { rerender, container } = render(
      <JobProgressCard job={baseJob} title="Synchronisation en cours…" accent="violet" />,
    );

    const bars = screen.getAllByRole("progressbar");
    expect(bars).toHaveLength(2);
    expect(bars[0]).toHaveAttribute("aria-valuenow", "62");
    expect(bars[1]).toHaveAttribute("aria-valuenow", "56");
    expect(screen.getByText("62 %")).toBeInTheDocument();
    expect(screen.getByText("56 %")).toBeInTheDocument();
    expect(screen.getByText("Clip 1/2 (C008) · Segment 4/13")).toBeInTheDocument();
    expect(screen.getByText("Inférence segment 4/13 : étape 14/25")).toBeInTheDocument();
    expect(container.textContent).not.toContain("D:\\");
    expect(container.textContent).not.toContain("\u001b");

    // Regression in backend percentage must stay monotonic (still >= 62 %)
    rerender(
      <JobProgressCard
        job={{
          ...baseJob,
          metadata: {
            ...baseJob.metadata,
            progress_pct: 48,
            sub_progress_pct: 72,
          },
        }}
        title="Synchronisation en cours…"
        accent="violet"
      />,
    );
    expect(screen.getAllByRole("progressbar")[0]).toHaveAttribute("aria-valuenow", "62");
    expect(screen.getByText("62 %")).toBeInTheDocument();
    expect(screen.getAllByRole("progressbar")[1]).toHaveAttribute("aria-valuenow", "72");
  });

  it("displays lipsync status pills on timeline cards, cycles via clickable header pill, and uses explicit batch label", async () => {
    renderMontageFixtureApp("/montage");

    // C004 -> Synchro OK, C012 -> À resynchroniser
    const c004Btn = screen.getAllByRole("button", { name: /C004/i })[0]!;
    const c012Btn = screen.getAllByRole("button", { name: /C012/i })[0]!;
    expect(within(c004Btn).getByText("Synchro OK")).toBeInTheDocument();
    expect(within(c012Btn).getByText("À resynchroniser")).toBeInTheDocument();

    // Header pill is a clickable <button> that selects C012 directly
    const headerPill = screen.getByRole("button", { name: /1 synchro visage à faire/i });
    fireEvent.click(headerPill);
    expect(screen.getByText(/Clip 12 \(C012\)/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Synchroniser 1 visage à faire/i }),
    ).toBeInTheDocument();

    // Add a new LIPSYNC_LOCAL clip -> badge "Synchro à faire" and cycling between C012 & C012A
    fireEvent.click(screen.getByRole("button", { name: /\+ Clip/i }));
    const dialog = screen.getByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText(/Description visuelle du clip/i), {
      target: { value: "Nouveau plan parlant test" },
    });
    fireEvent.click(
      within(dialog).getByRole("checkbox", {
        name: /Synchronisation labiale PC/i,
      }),
    );
    fireEvent.click(within(dialog).getByRole("button", { name: /Créer ce clip/i }));

    await waitFor(() => {
      const newClipBtn = screen.getAllByRole("button", { name: /C012A/i })[0]!;
      expect(within(newClipBtn).getByText("Synchro à faire")).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /2 synchros visage à faire/i }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /Synchroniser les 2 visages à faire/i }),
      ).toBeInTheDocument();
    });

    // Clicking the pill cycles to C012 then back to C012A
    fireEvent.click(screen.getByRole("button", { name: /2 synchros visage à faire/i }));
    expect(screen.getByText(/Clip 12 \(C012\)/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /2 synchros visage à faire/i }));
    expect(
      within(screen.getByRole("complementary", { name: /Inspecteur du clip/i })).getByRole(
        "heading",
        { name: /\(C012A\)/i },
      ),
    ).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("supports CC0 family switching on placed SFX with <audio> reload, scope switching, and hides controls in consultation_drive", async () => {
    renderMontageFixtureApp("/montage");

    const sfxTab = screen.getByRole("tab", { name: /Bruitages/i });
    fireEvent.mouseDown(sfxTab);
    fireEvent.click(sfxTab);

    await waitFor(() => {
      expect(screen.getByLabelText(/Famille pour Ressac sur galets/i)).toBeInTheDocument();
    });

    const audioBefore = screen.getByLabelText("Ressac sur galets") as HTMLAudioElement;
    const srcBefore = audioBefore.getAttribute("src") ?? "";
    expect(srcBefore).toBeTruthy();

    // Switch placed SFX family from Eau_et_Mer to Vent_et_Meteo while keeping scope
    const placedFamilySelect = screen.getByLabelText(
      /Famille pour Ressac sur galets/i,
    ) as HTMLSelectElement;
    expect(placedFamilySelect.options).toHaveLength(8);
    fireEvent.change(placedFamilySelect, { target: { value: "Vent_et_Meteo" } });

    await waitFor(() => {
      expect(screen.getByText(/Famille : Vent et météo · Scènes SC01 → SC02/i)).toBeInTheDocument();
    });

    const audioAfter = screen.getByLabelText("Brise froide continue") as HTMLAudioElement;
    const srcAfter = audioAfter.getAttribute("src") ?? "";
    expect(srcAfter).toBeTruthy();
    expect(srcAfter).not.toBe(srcBefore);
    expect(srcAfter).not.toContain("127.0.0.1:5185");

    // Switch scope to "Ce clip"
    const sfxCard = screen.getByLabelText(/Portée de Brise froide continue/i);
    fireEvent.click(within(sfxCard).getByRole("button", { name: "Ce clip" }));
    await waitFor(() => {
      expect(
        within(sfxCard).getByRole("button", { name: "Ce clip" }),
      ).toHaveAttribute("aria-pressed", "true");
    });

    // Switch to consultation_drive -> family selector and scope buttons are hidden
    fireEvent.click(screen.getByRole("button", { name: "Paramètres" }));
    fireEvent.click(await screen.findByRole("button", { name: /^Mode Consultation$/i }));
    fireEvent.click(screen.getByRole("button", { name: /Fermer les paramètres/i }));

    await waitFor(() => {
      expect(screen.getByText(/Consultation en lecture seule/i)).toBeInTheDocument();
    });
    expect(screen.queryByLabelText(/Famille pour Brise froide continue/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Portée de Brise froide continue/i)).not.toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
