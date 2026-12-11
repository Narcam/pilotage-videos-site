import { describe, expect, it } from "vitest";
import {
  VideoSnapshotSchema,
  ensureZodJitless,
  type VideoSnapshot,
} from "../contracts/companionSchemas";
import {
  snapshotToBibleResponse,
  snapshotToEpisodeDetailResponse,
  snapshotToEpisodeReferences,
  snapshotToEpisodeStoryResponse,
  snapshotToFilmStateResponse,
} from "./driveAdapters";

function buildV101aSnapshot(): VideoSnapshot {
  ensureZodJitless();
  return VideoSnapshotSchema.parse({
    schema_version: "1.0",
    generated_at: "2026-12-10T12:00:00+00:00",
    companion_version: "1.0.1a",
    active_locks_accessible: true,
    projects: [
      {
        project_id: "chasse-brume",
        display_name: "Le Chasse-Brume",
        mode: "serie",
        universe_mode: "approfondi",
        mode_univers: "detaille",
        archived: false,
        default_ratio: "9:16",
        bible_exists: true,
        bible_mirror_sync_ok: true,
        mirror_sync_status: "SYNCED",
        orphan_lock: false,
        orphan_lock_episode_dir: null,
        lock: {
          project_id: "chasse-brume",
          status: "IN_PROGRESS",
          episode_id: "ep-01",
          episode_dir: "ep-01",
          current_phase: "04",
        },
        bible: {
          project_id: "chasse-brume",
          read_only: true,
          bible_exists: true,
          bible_root: null,
          drive_mirror_root: null,
          mirror_sync: {
            status: "SYNCED",
            bible_exists: true,
            mirror_exists: true,
            hub_file_count: 8,
            mirror_file_count: 8,
            missing_in_mirror: [],
            extra_in_mirror: [],
            modified_files: [],
            checked_at: "2026-12-10T12:00:00+00:00",
          },
          schema: {
            schema_version: "1.0",
            universe_name: "Le Chasse-Brume",
            mode: "serie",
          },
          univers_docs: [
            {
              filename: "histoire_et_regles.md",
              rel_path: "01_Univers/histoire_et_regles.md",
              preview: "Résumé court...",
              content:
                "# Histoire et règles complètes\n\nParagraphe 1 détaillé non tronqué.\n\nParagraphe 2 complet avec toutes les règles immuables de l'univers.",
            },
          ],
          characters: [
            {
              id: "Marc (44 ans · Plombier)",
              rel_path: "02_Personnages/Marc.md",
              content: "# Marc\n\nFiche complète du personnage Marc.",
              ref_id: "REF_PERSO_Marc",
            },
          ],
          locations: [
            {
              id: "Plage de Galets Noirs",
              rel_path: "03_Lieux/PlageGaletsNoirs.md",
              content: "# Plage de Galets Noirs\n\nDescription complète du décor.",
              ref_id: "REF_DECOR_PlageGaletsNoirs",
            },
          ],
          visual_refs: {
            personnages: ["REF_PERSO_Marc.png"],
            decors: ["REF_DECOR_PlageGaletsNoirs.png"],
          },
          casting_voix: {
            REF_PERSO_Marc: {
              voice_id: "Charon",
              nom_voix: "Charon",
              genre: "homme",
              langue: "fr",
            },
          },
          episodes_index: [
            {
              id: "Ep01",
              titre: "Le Réveil sur la Plage de Galets Noirs",
              statut: "PUBLIE",
            },
          ],
        },
        episodes: [
          {
            episode_id: "ep-01",
            episode_dir: "ep-01",
            title: "Ép. 1 — La Plage de Galets Noirs",
            has_bible_draft_dir: true,
            is_legacy_without_bible_draft: false,
            episode_status: "En cours",
            local_media_missing: false,
            ratio_image: "9:16",
            mode_generation_video: "MODE_ECONOMIE_PRO",
            can_assemble_final: true,
            final_video_rel_path: "04_RUSHS_PRETS_FLOW/EP01_FINAL_V2.mp4",
            final_video_versions: [
              {
                version_label: "V2",
                version_number: 2,
                filename: "EP01_FINAL_V2.mp4",
                rel_path: "04_RUSHS_PRETS_FLOW/EP01_FINAL_V2.mp4",
                is_latest: true,
                drive_web_view_link: "https://drive.google.com/file/d/finalv2/view",
              },
            ],
            preview_video_rel_path: null,
            missing_lipsync_plan_ids: [],
            stale_lipsync_plan_ids: [],
            video_readiness: {
              active_clips: 1,
              ready_clips: 1,
              missing_rushes: 0,
              stale_rushes: 0,
              missing_lipsync: 0,
              stale_lipsync: 0,
              ready_for_assembly: true,
            },
            qc_lipsync_diagnostics: [
              { plan_id: "SC01_PL01", verdict: "PASS" },
            ],
            qc_lipsync_is_blocking: false,
            docs_present: { brief_technique: true, script_narratif: true },
            reference_images: ["REF_PERSO_Marc.png"],
            music_takes: ["mus_01_v1.wav"],
            contact_sheets: ["02_ASSETS_VISUELS/contact_01.png"],
            story_documents: {
              brief_technique: {
                filename: "brief_technique.md",
                rel_path: "00_BRIEF_ET_LORE/brief_technique.md",
                readonly: false,
                exists: true,
                content: "# Brief technique complet",
                total_versions: 1,
              },
              script_narratif: {
                filename: "script_narratif.md",
                rel_path: "00_BRIEF_ET_LORE/script_narratif.md",
                readonly: false,
                exists: true,
                content: "# Script narratif complet\n\nMarc ouvre les yeux.",
                total_versions: 2,
              },
            },
            references: [
              {
                ref_id: "REF_PERSO_Marc",
                ref_type: "PERSO",
                rel_path: "00_BRIEF_ET_LORE/references/REF_PERSO_Marc.png",
                media_url: null,
                source: "bible",
                validated: true,
                active_version: 1,
                active_index: 0,
                total_versions: 1,
                sha256: "abc123",
                versions: [
                  {
                    version: 1,
                    label: "Essai 1",
                    filename: "v001_marc.png",
                    rel_path: "_versions/references/REF_PERSO_Marc/v001_marc.png",
                    sha256: "abc123",
                    size_bytes: 1024,
                    created_at: "2026-12-10T10:00:00+00:00",
                    metadata: {},
                  },
                ],
              },
            ],
            scenes: [
              {
                scene_id: "SC01",
                acte: 1,
                titre: "Plage de Galets Noirs",
                atmosphere: "Brume immobile",
                decor_id: "REF_DECOR_PlageGaletsNoirs",
                clip_count: 2,
                active_clip_count: 1,
                discarded_clip_count: 1,
                clip_ids: ["SC01_PL01", "SC01_PL02"],
              },
            ],
            music_segments: [
              {
                id: "mus_01",
                label: "Thème de la Brume",
                start_scene: "SC01",
                end_scene: "SC01",
                start_scene_id: "SC01",
                end_scene_id: "SC01",
                volume: 60,
                prompt_fr: "Piano feutré",
                prompt_en: "soft muted piano",
                active_take_index: 0,
                takes: [
                  {
                    id: "take_1",
                    version: 1,
                    title: "Prise 1",
                    mood: "Piano feutré",
                    sha256: "mus123",
                    audio_rel_path: "03_ASSETS_AUDIO/03c_MUSIQUE_FLOW/mus_01_v1.wav",
                    media_url: "",
                    duration_sec: 12.5,
                    created_at: "2026-12-10T10:00:00+00:00",
                  },
                ],
              },
            ],
            sfx_items: [
              {
                id: "sfx_01",
                family: "Eau_et_Mer",
                filename: "ressac.wav",
                label: "Ressac sur galets",
                scope: "scene",
                clip_id: null,
                target_clip_id: null,
                scene_ids: ["SC01"],
                start_scene_id: "SC01",
                end_scene_id: "SC01",
                variant_index: 0,
                volume: 70,
                removed: false,
                audio_rel_path: "Eau_et_Mer/ressac.wav",
              },
            ],
            plans: [
              {
                index_1based: 1,
                index_c: "C001",
                clip_code: "C001",
                plan_id: "SC01_PL01",
                scene_id: "SC01",
                acte: 1,
                statut_sync: "OK",
                is_cut: false,
                niveau_fabrication: "ANIMATION_FLOW",
                cadrage_lip_sync: "MUET",
                face_side: null,
                palier_flow_sec: 5,
                duree_estimee_sec: 4.0,
                duree_rush_reelle_sec: 4.0,
                duree_audio_reelle_sec: 0,
                description_visuelle: "Marc ouvre les yeux sur les galets noirs.",
                voix_off: null,
                dialogues: [],
                keyframe_rel_path: "02_ASSETS_VISUELS/C001.png",
                has_keyframe: true,
                flow_rush_rel_path: "04_RUSHS_PRETS_FLOW/C001.mp4",
                has_flow_rush: true,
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
            discarded_clips: [
              {
                index_1based: 2,
                index_c: "C002",
                clip_code: "C002",
                plan_id: "SC01_PL02",
                scene_id: "SC01",
                acte: 1,
                statut_sync: "COUPE",
                is_cut: true,
                niveau_fabrication: "ANIMATION_FLOW",
                cadrage_lip_sync: "MUET",
                face_side: null,
                palier_flow_sec: 5,
                duree_estimee_sec: 3.0,
                duree_rush_reelle_sec: null,
                duree_audio_reelle_sec: null,
                description_visuelle: "Plan écarté.",
                voix_off: null,
                dialogues: [],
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
            film_state: {
              project_id: "chasse-brume",
              episode_id: "ep-01",
              ratio_image: "9:16",
              fps: 25,
              audio_sample_rate_hz: 48000,
              latest_final_rel_path: "04_RUSHS_PRETS_FLOW/EP01_FINAL_V2.mp4",
              latest_final_media_url: null,
              renders: [
                {
                  version_label: "V2",
                  version_number: 2,
                  filename: "EP01_FINAL_V2.mp4",
                  rel_path: "04_RUSHS_PRETS_FLOW/EP01_FINAL_V2.mp4",
                  media_url: "",
                  size_bytes: 204800,
                  is_latest: true,
                  drive_web_view_link: "https://drive.google.com/file/d/finalv2/view",
                },
              ],
              preview: null,
              blocking_lipsync_clips: [],
              can_render_final: true,
              can_render_preview: true,
              qc_diagnostic: {
                is_blocking: false,
                present: true,
                rel_path: "05b_LIPSYNC_PRETS/qc_lipsync_report.json",
                item_count: 1,
                warning_count: 0,
                items: [{ plan_id: "SC01_PL01", verdict: "PASS" }],
                note_fr: "Diagnostic informatif uniquement.",
              },
              scenes_cache: {
                cache_dir_rel: "04_RUSHS_PRETS_FLOW/scenes_cache",
                exists: true,
                cached_scene_count: 1,
                total_bytes: 1024,
                cached_scenes: [],
              },
              chapters: [
                {
                  scene_id: "SC01",
                  titre: "Plage de Galets Noirs",
                  start_sec: 0,
                  duration_sec: 4,
                  active_clip_count: 1,
                },
              ],
              lock_status: "IN_PROGRESS",
              lock: null,
            },
          },
        ],
      },
    ],
  });
}

describe("driveAdapters (hydratation v1.0.1a + rétrocompatibilité)", () => {
  it("hydrates full Bible documents, characters/locations with content & ref_id, casting and episodes", () => {
    const snapshot = buildV101aSnapshot();
    const bible = snapshotToBibleResponse(snapshot, "chasse-brume");

    expect(bible).not.toBeNull();
    expect(bible?.read_only).toBe(true);
    expect(bible?.univers_docs[0]?.content).toContain("Paragraphe 2 complet");
    expect(bible?.characters[0]?.content).toContain("Fiche complète du personnage Marc");
    expect(bible?.characters[0]?.ref_id).toBe("REF_PERSO_Marc");
    expect(bible?.locations[0]?.content).toContain("Description complète du décor");
    expect(bible?.locations[0]?.ref_id).toBe("REF_DECOR_PlageGaletsNoirs");
    expect(bible?.casting_voix.REF_PERSO_Marc).toMatchObject({ nom_voix: "Charon" });
    expect(bible?.episodes_index).toHaveLength(1);
  });

  it("gracefully falls back to bible_summary for legacy snapshots without project.bible", () => {
    const legacySnapshot = VideoSnapshotSchema.parse({
      schema_version: "1.0",
      generated_at: "2026-12-01T10:00:00+00:00",
      companion_version: "0.1.0",
      projects: [
        {
          project_id: "legacy-proj",
          display_name: "Projet Ancien",
          mode: "serie",
          default_ratio: "9:16",
          bible_exists: true,
          lock: null,
          bible_summary: {
            schema: { schema_version: "1.0", universe_name: "Projet Ancien", mode: "serie" },
            characters_count: 1,
            locations_count: 0,
            casting_keys: ["REF_PERSO_Claire"],
            mirror_sync: {
              status: "SYNCED",
              bible_exists: true,
              mirror_exists: true,
              hub_file_count: 3,
              mirror_file_count: 3,
              missing_in_mirror: [],
              extra_in_mirror: [],
              modified_files: [],
              checked_at: "2026-12-01T10:00:00+00:00",
            },
          },
          episodes: [],
        },
      ],
    });

    const bible = snapshotToBibleResponse(legacySnapshot, "legacy-proj");
    expect(bible).not.toBeNull();
    expect(bible?.univers_docs).toEqual([]);
    expect(bible?.casting_voix.REF_PERSO_Claire).toEqual({ nom_voix: "Voix assignée" });
  });

  it("hydrates full episode detail (story_documents, scenes, plans, music_segments, sfx_items, references, discarded_clips)", () => {
    const snapshot = buildV101aSnapshot();
    const detail = snapshotToEpisodeDetailResponse(snapshot, "chasse-brume", "ep-01");
    const story = snapshotToEpisodeStoryResponse(snapshot, "chasse-brume", "ep-01");
    const refs = snapshotToEpisodeReferences(snapshot, "chasse-brume", "ep-01");

    expect(detail).not.toBeNull();
    expect(detail?.scenes[0]?.titre).toBe("Plage de Galets Noirs");
    expect(detail?.plans).toHaveLength(1);
    expect(detail?.discarded_clips).toHaveLength(1);
    expect(detail?.discarded_clips[0]?.clip_code).toBe("C002");
    expect(detail?.music_segments).toHaveLength(1);
    expect(detail?.music_segments[0]?.label).toBe("Thème de la Brume");
    expect(detail?.sfx_items).toHaveLength(1);
    expect(detail?.sfx_items[0]?.label).toBe("Ressac sur galets");
    expect(detail?.contact_sheets).toEqual(["02_ASSETS_VISUELS/contact_01.png"]);
    expect(detail?.video_readiness.ready_for_assembly).toBe(true);
    expect(detail?.qc_lipsync_diagnostics).toHaveLength(1);
    expect(detail?.story_documents?.script_narratif?.content).toContain("Marc ouvre les yeux");
    expect(detail?.references).toHaveLength(1);

    expect(story?.documents.brief_technique?.content).toBe("# Brief technique complet");
    expect(refs[0]?.ref_id).toBe("REF_PERSO_Marc");
  });

  it("hydrates filmState from ep.film_state while enforcing read-only render flags", () => {
    const snapshot = buildV101aSnapshot();
    const film = snapshotToFilmStateResponse(snapshot, "chasse-brume", "ep-01");

    expect(film).not.toBeNull();
    expect(film?.renders).toHaveLength(1);
    expect(film?.renders[0]?.version_label).toBe("V2");
    expect(film?.latest_final_rel_path).toBe("04_RUSHS_PRETS_FLOW/EP01_FINAL_V2.mp4");
    expect(film?.chapters[0]?.titre).toBe("Plage de Galets Noirs");
    expect(film?.qc_diagnostic.present).toBe(true);
    expect(film?.can_render_final).toBe(false);
    expect(film?.can_render_preview).toBe(false);
  });
});
