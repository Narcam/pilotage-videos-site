import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import { VideoSnapshotSchema } from "../contracts/companionSchemas";
import { StudioProvider } from "../hooks/useStudioStore";
import { snapshotToEpisodeDetailResponse } from "../lib/driveAdapters";

function renderMobileFixtureApp(initialRoute = "/histoire") {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <StudioProvider>
        <App />
      </StudioProvider>
    </MemoryRouter>,
  );
}

describe("Vue Mobile drive.readonly (consultation_drive) — Parcours complet J6a (?fixture=1)", () => {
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

  it("navigates Histoire -> Montage -> Film final in consultation_drive with read-only playback, Drive settings, and zero write controls", async () => {
    const { container } = renderMobileFixtureApp("/histoire");

    await screen.findByText(/Mémoire de l'univers \(lecture seule\)/i);

    // 1. Open Paramètres, switch to consultation_drive, verify hardened Drive ID + OAuth and absence of PC write actions
    fireEvent.click(screen.getByRole("button", { name: "Paramètres" }));
    fireEvent.click(await screen.findByRole("button", { name: /^Mode Consultation$/i }));

    const drawer = await screen.findByRole("dialog");
    expect(within(drawer).getByRole("button", { name: /Se connecter à Google Drive/i })).toBeInTheDocument();
    const driveInput = within(drawer).getByLabelText(/Identifiant ou lien du dossier Données/i);
    fireEvent.change(driveInput, { target: { value: "test@example.com" } });
    fireEvent.click(within(drawer).getByRole("button", { name: /Enregistrer le dossier/i }));
    expect(within(drawer).getByText(/pas une adresse e-mail/i)).toBeInTheDocument();

    expect(within(drawer).queryByRole("button", { name: /Mettre à jour le miroir Drive/i })).not.toBeInTheDocument();
    expect(within(drawer).queryByRole("button", { name: /Mettre à jour la copie Mobile/i })).not.toBeInTheDocument();
    expect(within(drawer).queryByRole("button", { name: /Archiver ce projet/i })).not.toBeInTheDocument();
    expect(within(drawer).queryByRole("button", { name: /Annuler la tâche en cours/i })).not.toBeInTheDocument();

    fireEvent.click(within(drawer).getByRole("button", { name: /Fermer les paramètres/i }));

    // Global consultation_drive banner & Topbar read-only guard
    await waitFor(() => {
      expect(screen.getByText(/Mode consultation \(Mobile \/ PC éteint\) — Lecture seule/i)).toBeInTheDocument();
    });
    expect(screen.queryByRole("button", { name: /Créer ou relier un projet/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Créer un nouvel épisode/i })).not.toBeInTheDocument();

    // 2. Histoire: read-only story docs, accordion Rapports de suivi générés, zero write controls
    const storyEditor = screen.getByRole("textbox", { name: /Récit & dialogues/i });
    expect(storyEditor).toHaveAttribute("readonly");

    const reportsToggle = screen.getByRole("button", {
      name: /Rapports de suivi générés \(consultation\)/i,
    });
    fireEvent.click(reportsToggle);
    expect(reportsToggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText(/Préparation des plans/i)).toBeInTheDocument();

    const forbiddenHistoireButtons = [
      /Utiliser ce texte pour l'épisode/i,
      /Enregistrer ce texte/i,
      /Préparer le découpage avec l'IA/i,
      /Traduire en anglais/i,
      /Générer une référence/i,
      /Nouvel essai/i,
      /Valider cet essai pour la Bible/i,
      /Retirer la validation Bible/i,
      /Supprimer cet essai/i,
      /Générer un essai voix finale/i,
      /Essai précédent/i,
      /Essai suivant/i,
      /Supprimer/i,
    ];
    for (const pattern of forbiddenHistoireButtons) {
      expect(screen.queryByRole("button", { name: pattern })).not.toBeInTheDocument();
    }

    // 3. Navigate to Montage via Topbar link
    fireEvent.click(screen.getAllByRole("link", { name: /^Montage$/i })[0]!);
    expect(await screen.findByText("20 clips actifs")).toBeInTheDocument();
    expect(screen.getByText(/Consultation en lecture seule/i)).toBeInTheDocument();

    // Écouter la scène works in consultation_drive
    const playSceneBtn = screen.getByRole("button", { name: /Écouter la scène/i });
    expect(playSceneBtn).toBeEnabled();
    fireEvent.click(playSceneBtn);
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Arrêter la scène/i })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: /Arrêter la scène/i }));
    expect(screen.getByRole("button", { name: /Écouter la scène/i })).toBeInTheDocument();

    // Select C004 -> Avant / Après read-only comparator works
    fireEvent.click(screen.getAllByRole("button", { name: /C004/i })[0]!);
    const beforeBtn = screen.getByRole("button", { name: /Avant \(vidéo brute\)/i });
    const afterBtn = screen.getByRole("button", { name: /Après \(visage synchronisé\)/i });
    expect(beforeBtn).toBeInTheDocument();
    expect(afterBtn).toBeInTheDocument();
    fireEvent.click(beforeBtn);
    expect(beforeBtn).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(afterBtn);
    expect(afterBtn).toHaveAttribute("aria-pressed", "true");

    // Clips écartés modal allows preview without restore
    fireEvent.click(screen.getByRole("button", { name: /Clips écartés \(1\)/i }));
    const discardedDialog = await screen.findByRole("dialog");
    expect(within(discardedDialog).getByRole("button", { name: /Prévisualiser/i })).toBeInTheDocument();
    expect(
      within(discardedDialog).queryByRole("button", { name: /Réintégrer à sa place d'origine/i }),
    ).not.toBeInTheDocument();
    fireEvent.click(within(discardedDialog).getByRole("button", { name: /Fermer les clips écartés/i }));

    // Bruitages tab readable without write controls
    const sfxTab = screen.getByRole("tab", { name: /Bruitages/i });
    fireEvent.mouseDown(sfxTab);
    fireEvent.click(sfxTab);
    expect(await screen.findByText(/Famille : Eau et Mer/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Ressac sur galets/i).length).toBeGreaterThan(0);

    const forbiddenMontageButtons = [
      /\+ Scène/i,
      /\+ Clip/i,
      /Dupliquer en nouvel essai/i,
      /Synchroniser les/i,
      /Synchroniser le visage/i,
      /Rogner la vidéo/i,
      /Réinitialiser le rognage/i,
      /Reprendre la dernière image/i,
      /Retoucher/i,
      /Variante d'état/i,
      /Régénérer l'image clé/i,
      /Régénérer la voix/i,
      /Supprimer cette prise/i,
      /Écarter ce clip/i,
      /Enregistrer/i,
      /\+ Ajouter un bruitage/i,
      /Placer sur l'épisode/i,
      /Retirer ce bruitage/i,
      /Prise précédente/i,
      /Variante précédente/i,
      /Générer les images clés manquantes/i,
    ];
    for (const pattern of forbiddenMontageButtons) {
      expect(screen.queryByRole("button", { name: pattern })).not.toBeInTheDocument();
    }

    // 4. Navigate to Film final via Topbar link
    fireEvent.click(screen.getAllByRole("link", { name: /^Film final$/i })[0]!);
    expect(await screen.findByLabelText(/Version affichée/i)).toBeInTheDocument();
    expect(screen.getByText(/Diagnostic visuel informatif \(non bloquant\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Consultation en lecture seule/i)).toBeInTheDocument();

    const forbiddenFilmButtons = [
      /Créer un aperçu rapide/i,
      /Assembler le film final/i,
      /Préparer le lot pour la Bible/i,
      /Clôturer sans modifier la Bible/i,
      /Déplacer dans la Corbeille/i,
      /Rouvrir l'épisode/i,
    ];
    for (const pattern of forbiddenFilmButtons) {
      expect(screen.queryByRole("button", { name: pattern })).not.toBeInTheDocument();
    }

    // 5. Global invariants: zero network calls, zero forbidden text
    expect(fetchSpy).not.toHaveBeenCalled();
    const domText = container.textContent ?? "";
    expect(domText).not.toContain("€");
    expect(domText).not.toMatch(/powershell/i);
  }, 15000);

  it("parses and adapts an imported episode in Mobile Drive snapshot (takes: [], bruitages_sfx, source_external_id) strictly read-only", () => {
    const rawSnapshot = {
      schema_version: "1.0",
      generated_at: "2026-12-10T10:00:00+00:00",
      companion_version: "0.1.0",
      projects: [
        {
          project_id: "chasse-brume",
          display_name: "Le Chasse-Brume",
          mode: "serie",
          default_ratio: "9:16",
          bible_exists: true,
          lock: { project_id: "chasse-brume", status: "IDLE" },
          episodes: [
            {
              episode_id: "2026-12-10_Le_Chasse_Brume_Ep03_Le_Signal",
              episode_dir: "2026-12-10_Le_Chasse_Brume_Ep03_Le_Signal",
              source_external_id: "ep03-signal-du-mole",
              episode_number: 3,
              title: "Épisode 3 — Le Signal du Môle",
              has_bible_draft_dir: true,
              is_legacy_without_bible_draft: false,
              final_video_rel_path: null,
              can_assemble_final: false,
              music_segments: [
                {
                  id: "mus_01",
                  label: "Le môle",
                  start_scene_id: "SC01",
                  end_scene_id: "SC01",
                  prompt_fr: "Nappe grave analogique",
                  volume: 65,
                  active_take_index: 0,
                  takes: [],
                },
              ],
              plans: [
                {
                  index_1based: 1,
                  index_c: "C001",
                  clip_code: "C001",
                  plan_id: "SC01_PL01",
                  source_external_id: "sc01-pl01-signal",
                  scene_id: "SC01",
                  acte: 1,
                  titre: "Signal lointain",
                  statut_sync: "CALIBRE_MOTS",
                  is_cut: false,
                  cadrage_lip_sync: "FACE_CAM_LIPSYNC",
                  face_side: "center",
                  palier_flow_sec: 6,
                  duree_estimee_sec: 6,
                  duree_rush_reelle_sec: null,
                  duree_audio_reelle_sec: null,
                  description_visuelle: "Claire observe le fanal.",
                  elements_presents: ["fanal-cuivre"],
                  voix_off: null,
                  dialogues: [],
                  bruitages_sfx: "Clapotis régulier contre la pierre.",
                  continuite_sfx: "nouveau_son",
                  intention_musicale: "Entrée douce de la nappe.",
                  keyframe_rel_path: null,
                  has_keyframe: false,
                  flow_rush_rel_path: null,
                  has_flow_rush: false,
                  stale_rush: false,
                  lipsync_required: false,
                  lipsync_rel_path: null,
                  has_lipsync: false,
                  lipsync_qc_png_rel_path: null,
                  lipsync_qc_verdict: null,
                  audio_rel_paths: [],
                  sfx_rel_path: null,
                },
              ],
            },
          ],
        },
      ],
    };

    const parsed = VideoSnapshotSchema.parse(rawSnapshot);
    const detail = snapshotToEpisodeDetailResponse(
      parsed,
      "chasse-brume",
      "2026-12-10_Le_Chasse_Brume_Ep03_Le_Signal",
    );
    expect(detail).not.toBeNull();
    expect(detail?.source_external_id).toBe("ep03-signal-du-mole");
    expect(detail?.episode_number).toBe(3);
    expect(detail?.music_segments[0]?.start_scene).toBe("SC01");
    expect(detail?.music_segments[0]?.takes).toEqual([]);
    expect(detail?.plans[0]?.bruitages_sfx).toBe("Clapotis régulier contre la pierre.");
    expect(detail?.plans[0]?.intention_musicale).toBe("Entrée douce de la nappe.");
    expect(detail?.plans[0]?.elements_presents).toEqual(["fanal-cuivre"]);
  });
});
