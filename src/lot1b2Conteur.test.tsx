// Tests unitaires et d'intégration ciblés Lot 1b-2 : Allègement visuel Conteur (REX-PV-70 / DEC-33 / US-08.8 / T-35)
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { FilmClosureSection } from "./components/film/FilmClosureSection";
import { FilmPlayerSection } from "./components/film/FilmPlayerSection";
import { ReferenceCard } from "./components/histoire/ReferenceCard";
import {
  MUSIC_DURATION_ALERT_THRESHOLD_SEC,
  resolveMusicDurationWarningFr,
} from "./components/montage/AudioTracksPanel";
import { ClipVideoPanel } from "./components/montage/ClipVideoPanel";
import type {
  ClosureStateResponse,
  EpisodeDetailResponse,
  EpisodePlan,
  EpisodeReference,
} from "./contracts/companionSchemas";
import { StudioProvider } from "./hooks/useStudioStore";
import { EP01_ID, FIXTURE_EPISODE_DETAILS } from "./lib/fixtureData";
import { compactMontagePlanWarnings } from "./lib/montagePlanLabels";

function makeBaseDetail(): EpisodeDetailResponse {
  return FIXTURE_EPISODE_DETAILS[EP01_ID]!;
}

function makeVideoReadyPlan(overrides: Partial<EpisodePlan> = {}): EpisodePlan {
  const base = makeBaseDetail().plans.find((p) => p.has_before_after) ?? makeBaseDetail().plans[0]!;
  return {
    ...base,
    has_flow_rush: true,
    has_lipsync: true,
    has_before_after: true,
    flow_rush_media_url: "https://media.example.test/rush.mp4",
    video_source_url: "https://media.example.test/rush.mp4",
    lipsync_media_url: "https://media.example.test/lipsync.mp4",
    lipsync_url: "https://media.example.test/lipsync.mp4",
    ...overrides,
  };
}

function makeValidatedRef(): EpisodeReference {
  return {
    ref_id: "REF_PERSO_Claire",
    ref_type: "PERSO",
    nom_lisible: "Claire",
    rel_path: "references/claire.png",
    media_url: "https://media.example.test/claire.png",
    validated: true,
    validated_version_id: "v1",
    active_version: 1,
    active_version_id: "v1",
    active_index: 0,
    total_versions: 1,
    sha256: "abc123",
    versions: [
      {
        version: 1,
        version_id: "v1",
        label: "Essai 1",
        filename: "ref_v1.png",
        rel_path: "references/claire.png",
        media_url: "https://media.example.test/claire.png",
        sha256: "abc123",
        size_bytes: 1024,
        created_at: "2026-12-20T10:00:00Z",
        metadata: {},
      },
    ],
  };
}

function makeClosureState(overrides: Partial<ClosureStateResponse> = {}): ClosureStateResponse {
  return {
    project_id: "chasse-brume",
    episode_id: EP01_ID,
    episode_status: "En cours",
    has_bible_draft_dir: false,
    lock_status: "UNLOCKED",
    lock: null,
    other_episode_locked: false,
    can_reopen: false,
    reopen_mode_candidate: null,
    latest_staging_lot: null,
    candidates: {
      characters: [],
      locations: [],
      notes: [],
    },
    temp_inventory: {
      file_count: 3,
      total_bytes: 3072,
      files: [],
      categories: {
        scenes_cache: { file_count: 0, total_bytes: 0 },
        archive: { file_count: 0, total_bytes: 0 },
        inactive_versions: { file_count: 0, total_bytes: 0 },
        temp_backups: { file_count: 3, total_bytes: 3072 },
      },
    },
    ...overrides,
    closure_mode: overrides?.closure_mode ?? null,
  };
}

function renderFixtureRoute(route: string) {
  window.history.replaceState({}, "", `/?fixture=1#${route}`);
  return render(
    <MemoryRouter initialEntries={[route]}>
      <StudioProvider>
        <App />
      </StudioProvider>
    </MemoryRouter>,
  );
}

describe("Lot 1b-2 — Allègement visuel Conteur (REX-PV-70 / T-35)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState({}, "", "/?fixture=1#/montage");
  });

  afterEach(() => {
    vi.restoreAllMocks();
    window.history.replaceState({}, "", "/");
  });

  it("Points 1 & 2 : 0 <video> hors Côte à côte et 2 en Côte à côte dans ClipVideoPanel ; Rognage replié et Carte Flow au-dessus", () => {
    const plan = makeVideoReadyPlan();
    const { container } = render(
      <MemoryRouter>
        <StudioProvider>
          <ClipVideoPanel
            projectId="chasse-brume"
            episodeId={EP01_ID}
            plan={plan}
            aspectRatio="9 / 16"
            readOnly={false}
            canLoadCompanionMedia={true}
          />
        </StudioProvider>
      </MemoryRouter>,
    );

    // Hors Côte à côte : aucun double lecteur <video> dans Vidéo & Flow
    expect(container.querySelectorAll("video")).toHaveLength(0);

    // Passage en Côte à côte : exactement 2 lecteurs <video>
    fireEvent.click(screen.getByRole("button", { name: /^Côte à côte$/i }));
    expect(container.querySelectorAll("video")).toHaveLength(2);

    // Retour en Avant : 0 lecteur <video> dans ClipVideoPanel
    fireEvent.click(screen.getByRole("button", { name: /Avant \(vidéo brute\)/i }));
    expect(container.querySelectorAll("video")).toHaveLength(0);

    // Rognage vidéo fermé par défaut
    const trimToggle = screen.getByRole("button", { name: /Rognage vidéo/i });
    expect(trimToggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("button", { name: /Rogner la vidéo/i })).not.toBeInTheDocument();

    // Carte Google Flow visible sans dépliage et placée au-dessus de Rognage vidéo
    const flowHeading = screen.getByText(/Carte Google Flow/i);
    expect(
      flowHeading.compareDocumentPosition(trimToggle) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    // Ouverture de Rognage vidéo en un clic
    fireEvent.click(trimToggle);
    expect(trimToggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: /Rogner la vidéo/i })).toBeInTheDocument();
  });

  it("Points 3 & 4 : Entités du clip en tête d'Image & Voix ; Consigne EN repliée et Plan de montage remonté dans Fiche & réglages", async () => {
    renderFixtureRoute("/montage");
    await screen.findByText(/Clip 1 \(C001\)/i);

    fireEvent.click(screen.getAllByRole("button", { name: /C004/i })[0]!);

    // Point 3 : Image & Voix -> bandeau Entités du clip en tête devant Image clé & retouche
    fireEvent.click(screen.getByRole("tab", { name: /Image & Voix/i }));
    const entitiesStrip = screen.getByLabelText("Entités du clip");
    const keyframeHeading = screen.getByText(/Image clé & retouche/i);
    expect(
      entitiesStrip.compareDocumentPosition(keyframeHeading) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    // Point 4 : Fiche & réglages -> Consigne visuelle (anglais) repliée par défaut
    fireEvent.click(screen.getByRole("tab", { name: /Fiche & réglages/i }));
    const enToggle = screen.getByRole("button", { name: /Consigne visuelle \(anglais\)/i });
    expect(enToggle).toHaveAttribute("aria-expanded", "false");
    expect(document.getElementById("clip-prompt-en")).toBeNull();

    // Dépliage accessible
    fireEvent.click(enToggle);
    expect(enToggle).toHaveAttribute("aria-expanded", "true");
    expect(document.getElementById("clip-prompt-en")).not.toBeNull();

    // Plan de montage remonté au-dessus de Réglages créatifs du clip
    const planMontageSection = screen.getByText(/Plan de montage/i);
    const creativeSettingsHeading = screen.getByText(/Réglages créatifs du clip/i);
    expect(
      planMontageSection.compareDocumentPosition(creativeSettingsHeading) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    // Voix unifiée présente dans un seul groupe
    expect(screen.getByRole("group", { name: /Voix et interprétation/i })).toBeInTheDocument();
  });

  it("Point 5 : carte Histoire validée compactée derrière Modifier / Nouvel essai, et absente en consultation_drive (négatif)", () => {
    const validatedRef = makeValidatedRef();
    const commonProps = {
      reference: validatedRef,
      projectId: "chasse-brume",
      episodeId: EP01_ID,
      aspectRatio: "9 / 16",
      bibleLocked: false,
      isHighlighted: false,
      busy: false,
      isCardGenerating: false,
      isDeleting: false,
      refreshNonce: 0,
      inspirations: [],
      onGenerateTrial: vi.fn(async () => undefined),
      onStepVersion: vi.fn(async () => undefined),
      onValidateTrial: vi.fn(async () => undefined),
      onDeleteTrial: vi.fn(async () => undefined),
      onRequestDelete: vi.fn(),
      onOpenLightbox: vi.fn(),
    };

    // Mode édition PC : carte validée compactée
    const { rerender } = render(<ReferenceCard {...commonProps} readOnly={false} />);
    expect(screen.getByText(/Validée pour la Bible/i)).toBeInTheDocument();
    const toggleBtn = screen.getByRole("button", { name: /Modifier \/ Nouvel essai/i });
    expect(toggleBtn).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("button", { name: /Retirer la validation Bible/i })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Description visuelle \(français\)/i)).not.toBeInTheDocument();

    fireEvent.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: /Retirer la validation Bible/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/Description visuelle \(français\)/i)).toBeInTheDocument();

    // Mode lecture seule consultation_drive (test négatif) : zéro bouton d'édition
    rerender(<ReferenceCard {...commonProps} readOnly={true} />);
    expect(screen.queryByRole("button", { name: /Modifier \/ Nouvel essai/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Retirer la validation Bible/i })).not.toBeInTheDocument();
  });

  it("Point 6 : textarea musique à rows=2 et seuil d'alerte de durée strictement > 5 s", async () => {
    expect(MUSIC_DURATION_ALERT_THRESHOLD_SEC).toBe(5);

    // Test négatif : écart de 5 s exactement -> aucune alerte même si le backend envoie un warning
    expect(
      resolveMusicDurationWarningFr({
        target_duration_sec: 30,
        actual_duration_sec: 35,
        duration_mismatch_warning_fr: "Ancienne alerte à ignorer",
      }),
    ).toBeNull();

    // Test positif : écart > 5 s -> alerte affichée
    expect(
      resolveMusicDurationWarningFr({
        target_duration_sec: 30,
        actual_duration_sec: 36,
        duration_mismatch_warning_fr: null,
      }),
    ).toMatch(/Écart de durée musicale/i);

    renderFixtureRoute("/montage");
    await screen.findByText(/Clip 1 \(C001\)/i);
    const musicTab = screen.getByRole("tab", { name: /Musiques multi-scènes/i });
    fireEvent.mouseDown(musicTab);
    fireEvent.click(musicTab);

    const promptFields = screen.getAllByLabelText("Consigne musicale envoyée à l'IA");
    expect(promptFields.length).toBeGreaterThan(0);
    for (const field of promptFields) {
      expect(field.tagName).toBe("TEXTAREA");
      expect(field).toHaveAttribute("rows", "2");
    }
  });

  it("Point 7 : lecteur Film final reçoit un poster non noir basé sur la première keyframe", () => {
    const detail = makeBaseDetail();
    const { container } = render(
      <MemoryRouter>
        <FilmPlayerSection
          projectId="chasse-brume"
          episodeId={EP01_ID}
          episodeDetail={detail}
          filmState={{
            project_id: "chasse-brume",
            episode_id: EP01_ID,
            ratio_image: "9:16",
            fps: 25,
            audio_sample_rate_hz: 48000,
            latest_final_rel_path: "renders/film_v1.mp4",
            latest_final_media_url: "https://media.example.test/film_v1.mp4",
            blocking_lipsync_clips: [],
            can_render_final: true,
            can_render_preview: true,
            lock_status: "UNLOCKED",
            lock: null,
            renders: [
              {
                version_label: "v1",
                version_number: 1,
                filename: "film_v1.mp4",
                rel_path: "renders/film_v1.mp4",
                media_url: "https://media.example.test/film_v1.mp4",
                size_bytes: 1024,
                is_latest: true,
              },
            ],
            preview: null,
            chapters: [],
            qc_diagnostic: {
              is_blocking: false,
              present: false,
              rel_path: null,
              item_count: 0,
              warning_count: 0,
              items: [],
              note_fr: "",
            },
            scenes_cache: {
              cache_dir_rel: "04_Montage/scenes_cache",
              exists: false,
              cached_scene_count: 0,
              total_bytes: 0,
              cached_scenes: [],
            },
          }}
          isFixture={false}
          canStreamCompanion={true}
        />
      </MemoryRouter>,
    );

    const videoEl = container.querySelector("video");
    expect(videoEl).not.toBeNull();
    expect(videoEl?.getAttribute("preload")).toBe("metadata");
    expect(videoEl?.getAttribute("poster")).toBeTruthy();
  });

  it("Point 8 : regroupe les alertes face caméra en 1 seule ligne synthétique", () => {
    const compacted = compactMontagePlanWarnings([
      "C004 (Scène 1, face caméra) : le chevauchement sonore s'applique aux ambiances.",
      "C009 (Scène 2, face caméra) : le chevauchement sonore s'applique aux ambiances.",
      "C012 (Scène 3, face_camera) : attention synchro.",
      "Transition d'entrée scène 1 ignorée.",
    ]);

    expect(compacted).toHaveLength(2);
    expect(compacted[0]).toContain("3 clips face caméra");
    expect(compacted[0]).toContain("C004");
    expect(compacted[0]).toContain("C009");
    expect(compacted[0]).toContain("C012");
    expect(compacted[1]).toBe("Transition d'entrée scène 1 ignorée.");
  });

  it("Points 9 & 10 : Clôture repliée par défaut si En cours et 0 case Corbeille pré-cochée à 0 fichier", () => {
    const closureState = makeClosureState();
    render(
      <MemoryRouter>
        <FilmClosureSection
          episodeId={EP01_ID}
          episodeStatus="En cours"
          closureState={closureState}
          lastBibleClosureResult={null}
          onCloseWithBible={vi.fn(async () => null)}
          onCloseWithoutBible={vi.fn(async () => null)}
          onCleanupTemp={vi.fn(async () => null)}
          onReopenEpisode={vi.fn(async () => null)}
        />
      </MemoryRouter>,
    );

    // Point 9 : Clôture repliée par défaut quand En cours
    const toggleBtn = screen.getByRole("button", { name: /Clôture de l'épisode/i });
    expect(toggleBtn).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByLabelText(/Libérer l'espace temporaire/i)).not.toBeInTheDocument();

    // Dépliage en un clic
    fireEvent.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute("aria-expanded", "true");

    // Point 10 : la catégorie scenes_cache à 0 fichier n'est NI cochée NI active (test négatif)
    const cleanupSection = screen.getByLabelText(/Libérer l'espace temporaire/i);
    const emptyCheckbox = within(cleanupSection).getByLabelText(/Cache des scènes/i) as HTMLInputElement;
    expect(emptyCheckbox.checked).toBe(false);
    expect(emptyCheckbox.disabled).toBe(true);

    // La catégorie temp_backups à 3 fichiers reste pré-cochée et active
    const nonEmptyCheckbox = within(cleanupSection).getByLabelText(/Sauvegardes temporaires/i) as HTMLInputElement;
    expect(nonEmptyCheckbox.checked).toBe(true);
    expect(nonEmptyCheckbox.disabled).toBe(false);
  });

  it("Point 10 (négatif) : 0 case Corbeille pré-cochée quand tous les compteurs sont à 0", () => {
    const emptyState = makeClosureState({
      temp_inventory: {
        file_count: 0,
        total_bytes: 0,
        files: [],
        categories: {
          scenes_cache: { file_count: 0, total_bytes: 0 },
          archive: { file_count: 0, total_bytes: 0 },
          inactive_versions: { file_count: 0, total_bytes: 0 },
          temp_backups: { file_count: 0, total_bytes: 0 },
        },
      },
    });
    render(
      <MemoryRouter>
        <FilmClosureSection
          episodeId={EP01_ID}
          episodeStatus="En cours"
          closureState={emptyState}
          lastBibleClosureResult={null}
          onCloseWithBible={vi.fn(async () => null)}
          onCloseWithoutBible={vi.fn(async () => null)}
          onCleanupTemp={vi.fn(async () => null)}
          onReopenEpisode={vi.fn(async () => null)}
        />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: /Clôture de l'épisode/i }));
    const cleanupSection = screen.getByLabelText(/Libérer l'espace temporaire/i);
    const checkboxes = within(cleanupSection).getAllByRole("checkbox") as HTMLInputElement[];
    expect(checkboxes.length).toBeGreaterThan(0);
    for (const cb of checkboxes) {
      expect(cb.checked).toBe(false);
      expect(cb.disabled).toBe(true);
    }
  });
});
