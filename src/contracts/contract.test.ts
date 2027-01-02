import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  ContractDumpSchema,
  DefaultFabricationModeSchema,
  DeleteClipLipsyncVersionResponseSchema,
  EpisodeImportPreviewResponseSchema,
  EpisodeImportsListResponseSchema,
  EpisodePlanSchema,
  EpisodeSfxItemSchema,
  FilmQcDiagnosticSchema,
  FlowModeSchema,
  FlowPromptLintCodeSchema,
  FlowPromptLintWarningSchema,
  Lot1aV13ContractSchema,
  Lot2aV12ContractSchema,
  Lot2aV13ContractSchema,
  Lot3aV12ContractSchema,
  Lot3aV13ContractSchema,
  Lot4aV12ContractSchema,
  Lot4aV13ContractSchema,
  MontagePlanConflict422Schema,
  MusicSegmentSchema,
  PlanEntreeEnCoursSchema,
  SceneKeyframesBatch409ErrorSchema,
  SceneKeyframesBatchContractSchema,
  SceneKeyframesBatchJobSchema,
  SfxCategorySchema,
  V131ImportEndframeContractSchema,
  V14SceneCompleteContractSchema,
  ActingNotesSchema,
  CartonCardSchema,
  ScenePromptResultSchema,
  SceneRushSchema,
  VoiceRescueSchema,
  ensureZodJitless,
} from "./companionSchemas";
import fixtureDump from "./__fixtures__/companion_contract_dump.json";

const EXPECTED_CONTRACT_KEYS = [
  "schema_version",
  "health",
  "preflight",
  "projects",
  "episodes",
  "episode_detail",
  "bible",
  "jobs",
  "error",
  "draft_universes",
  "episode_imports",
  "compile_fr_en",
  "references",
  "voice_test",
  "snapshot_export",
  "sfx_library",
  "waveform",
  "montage_clip_mutation",
  "music_segments",
  "sfx_items",
  "episode_duplicate",
  "flow_inbox",
  "flow_card",
  "clip_video_import",
  "video_job",
  "film_state",
  "render_final_409",
  "closure_state",
  "closure_result",
  "cleanup_result",
  "clip_video_trim",
  "image_retouch",
  "scene_keyframes_batch",
  "lot2a_v12",
  "lot3a_v12",
  "lot4a_v12",
  "lot5a_v121",
  "lot1a_v13",
  "lot2a_v13",
  "lot3a_v13",
  "lot4a_v13",
  "v131_import_endframe",
  "v14_scene_complete",
] as const;

describe("Contract Test Python <-> Zod (jitless)", () => {
  it("validates all 43 keys (9 J1a + 6 J2a + 6 J3a + 4 J4a + 5 J5a + 2 J5.5a + 1 Lot4 + 4 v1.2/v1.2.1 + 1 lot1a_v13 + 1 lot2a_v13 + 1 lot3a_v13 + 1 lot4a_v13 + 1 v131_import_endframe + 1 v14_scene_complete) on the checked-in companion_contract_dump.json snapshot", () => {
    ensureZodJitless();
    const parsed = ContractDumpSchema.parse(fixtureDump);

    for (const key of EXPECTED_CONTRACT_KEYS) {
      expect(Object.prototype.hasOwnProperty.call(parsed, key)).toBe(true);
    }
    expect(Object.keys(parsed)).toHaveLength(EXPECTED_CONTRACT_KEYS.length);

    expect(parsed.health.status).toBe("ok");
    expect(parsed.projects.projects.length).toBeGreaterThanOrEqual(2);
    expect(parsed.episode_detail.plans.length).toBe(2);

    const unicodePlan = parsed.episode_detail.plans[0];
    expect(unicodePlan?.flow_rush_rel_path).toContain("\u2026");
    expect(unicodePlan?.flow_rush_media_url).toContain("%E2%80%A6");

    const cutPlan = parsed.episode_detail.plans[1];
    expect(cutPlan?.statut_sync).toBe("COUPE");
    expect(cutPlan?.is_cut).toBe(true);
    expect(parsed.episode_detail.qc_lipsync_is_blocking).toBe(false);
    expect(parsed.bible.read_only).toBe(true);

    // J2a contract invariants
    expect(parsed.draft_universes.created.status).toBe("En préparation");
    expect(parsed.draft_universes.moodboard.total_versions).toBe(1);
    expect(parsed.draft_universes.validated.validated).toBe(true);
    expect(parsed.draft_universes.validated.relay_prompt).toContain("@ag-bible-keeper");
    expect(parsed.episode_imports.list.configured).toBe(true);
    expect(parsed.episode_imports.list.files.length).toBeGreaterThan(0);
    expect(parsed.episode_imports.list.imports.length).toBe(
      parsed.episode_imports.list.files.length,
    );
    expect(parsed.episode_imports.preview.dry_run).toBe(true);
    expect(parsed.episode_imports.preview.valid).toBe(true);
    expect(parsed.episode_imports.imported.imported).toBe(true);
    // v1.1 (DEC-10 / REX-PV-37): references_brouillon/ replaced by imported_inspirations
    expect(parsed.episode_imports.imported.copied_draft_files).toEqual([]);
    expect(parsed.episode_imports.imported.imported_inspirations?.length ?? 0).toBeGreaterThan(0);
    expect(parsed.episode_imports.imported.summary.inspirations_count).toBe(1);
    expect(parsed.compile_fr_en.prompt_en.length).toBeGreaterThan(0);
    expect(parsed.compile_fr_en.used_fallback).toBe(true);
    expect(parsed.references.patched.reference.validated).toBe(true);
    expect(parsed.voice_test.sample_rate_hz).toBe(48000);
    expect(parsed.snapshot_export.exported).toBe(true);

    // J3a contract invariants
    expect(parsed.episode_detail.scenes.length).toBe(2);
    expect(parsed.episode_detail.discarded_clips.length).toBe(1);
    expect(parsed.sfx_library.added.added).toBe(true);
    expect(parsed.sfx_library.library.families.length).toBe(1);
    expect(parsed.sfx_library.library.families[0]?.items[0]?.url).toContain("/api/sfx/media/");
    expect(parsed.waveform.buckets).toBe(120);
    expect(parsed.waveform.peaks).toHaveLength(120);
    expect(parsed.montage_clip_mutation.clip_inserted.clip_code).toBe("C001A");
    expect(parsed.montage_clip_mutation.clip_updated.face_side).toBe("left");
    expect(parsed.montage_clip_mutation.keyframe_regenerated.version).toBe(1);
    expect(parsed.montage_clip_mutation.voice_regenerated.version).toBe(1);
    expect(parsed.montage_clip_mutation.clip_discarded.is_cut).toBe(true);
    expect(parsed.montage_clip_mutation.clip_restored.is_cut).toBe(false);
    expect(parsed.music_segments.created.segment.start_scene).toBe("SC01");
    expect(parsed.music_segments.generated.take.version).toBe(1);
    expect(parsed.sfx_items.created.sfx_item.scope).toBe("multi_scenes");
    expect(parsed.sfx_items.deleted.removed).toBe(true);
    expect(parsed.episode_duplicate.duplicated).toBe(true);
    expect(parsed.episode_duplicate.episode_id).toContain("_essai_2");

    // J4a contract invariants
    expect(parsed.episode_detail.video_readiness.active_clips).toBe(1);
    expect(typeof parsed.episode_detail.video_readiness.ready_for_assembly).toBe("boolean");
    expect(parsed.episode_detail.plans[0]?.has_before_after).toBe(true);
    expect(parsed.flow_inbox.exists).toBe(true);
    expect(parsed.flow_inbox.items.length).toBeGreaterThanOrEqual(1);
    expect(parsed.flow_inbox.items[0]?.suggested_clip_code).toBe("C001A");
    expect(parsed.flow_card.target_duration_sec).toBeGreaterThanOrEqual(3);
    expect(parsed.flow_card.prompt_en).toContain("6s");
    expect(parsed.clip_video_import.imported).toBe(true);
    expect(parsed.clip_video_import.version).toBe(1);
    expect(parsed.clip_video_import.clip?.versions?.rush?.total_versions).toBe(1);
    expect(parsed.clip_video_import.versions.versions[0]?.label).toBeTruthy();
    expect(parsed.video_job.kind).toBe("lipsync_local");
    expect(parsed.video_job.status).toBe("SUCCEEDED");
    expect(parsed.video_job.result).not.toBeNull();

    // J5a contract invariants
    expect(parsed.film_state.fps).toBe(25);
    expect(parsed.film_state.audio_sample_rate_hz).toBe(48000);
    expect(parsed.film_state.qc_diagnostic.is_blocking).toBe(false);
    expect(parsed.film_state.renders.length).toBeGreaterThanOrEqual(1);
    expect(parsed.film_state.can_render_preview).toBe(true);

    expect(parsed.render_final_409.error).toBe("lipsync_required_or_stale");
    expect(parsed.render_final_409.qc_lipsync_is_blocking).toBe(false);
    expect(parsed.render_final_409.clip_codes).toContain("C002");
    expect(parsed.render_final_409.blocking_clips.length).toBeGreaterThanOrEqual(1);

    expect(parsed.closure_state.candidates.characters.length).toBeGreaterThanOrEqual(1);
    expect(parsed.closure_state.temp_inventory.file_count).toBeGreaterThanOrEqual(1);

    expect(parsed.closure_result.closed).toBe(true);
    expect(parsed.closure_result.issue).toBe("with_bible");
    expect(parsed.closure_result.bible_dry_run.ok).toBe(true);
    expect(parsed.closure_result.bible_dry_run.exit_code).toBe(0);
    expect(parsed.closure_result.relay_prompt_fr).toContain("@ag-bible-keeper");
    expect(parsed.closure_result.lock_status).toBe("READY_FOR_BIBLE_MERGE");

    expect(parsed.cleanup_result.cleaned).toBe(true);
    expect(parsed.cleanup_result.deleted_count).toBe(1);
    expect(parsed.cleanup_result.remaining_temp_inventory.file_count).toBeLessThan(
      parsed.closure_state.temp_inventory.file_count,
    );

    // J5.5a contract invariants
    expect(parsed.clip_video_trim.trimmed).toBe(true);
    expect(parsed.clip_video_trim.reset).toBe(false);
    expect(parsed.clip_video_trim.trim_start_sec).toBe(1);
    expect(parsed.clip_video_trim.trim_end_sec).toBe(4.5);
    expect(parsed.clip_video_trim.duration_sec).toBe(3.5);
    expect(parsed.clip_video_trim.clip?.trim_start_sec).toBe(1);
    expect(parsed.clip_video_trim.clip?.trim_end_sec).toBe(4.5);
    expect(parsed.clip_video_trim.non_destructive).toBe(true);
    expect(parsed.clip_video_trim.versions.total_versions).toBe(1);

    expect(parsed.image_retouch.retouched).toBe(true);
    expect(parsed.image_retouch.preserve_composition).toBe(true);
    expect(parsed.image_retouch.reference_paths.length).toBeGreaterThanOrEqual(1);
    expect(parsed.image_retouch.versions.total_versions).toBe(2);

    // Lot 4 REX-PV-11 contract invariants
    expect(parsed.scene_keyframes_batch.job.action).toBe("scene_keyframes_batch");
    expect(parsed.scene_keyframes_batch.job.status).toBe("SUCCEEDED");
    expect(parsed.scene_keyframes_batch.job.metadata.scene_id).toBe("SC01");
    expect(parsed.scene_keyframes_batch.job.result?.completed).toBe(true);
    expect(parsed.scene_keyframes_batch.job.result?.generated_count).toBeGreaterThanOrEqual(1);
    expect(parsed.scene_keyframes_batch.conflict_409.error).toBe("conflict");
    expect(parsed.scene_keyframes_batch.conflict_409.scene_id).toBe("SC01");
    expect(parsed.scene_keyframes_batch.conflict_409.eligible_clip_codes).toEqual([]);
    expect(parsed.scene_keyframes_batch.conflict_409.skipped_plan_ids.length).toBeGreaterThanOrEqual(1);
  });

  it("executes live python -m companion.contract_dump when Hub companion is present locally", () => {
    ensureZodJitless();
    const hubRoot =
      process.env.STUDIO_COMPANION_HUB_ROOT ||
      path.resolve(process.cwd(), "..", "..", "Antigravity_Hub", "Pilotage_Videos");
    const scriptPath = path.join(hubRoot, "companion", "contract_dump.py");

    if (!fs.existsSync(scriptPath)) {
      return;
    }

    const stdout = execFileSync("python", ["-m", "companion.contract_dump"], {
      cwd: hubRoot,
      encoding: "utf-8",
    });
    const liveDump: unknown = JSON.parse(stdout);
    const parsedLive = ContractDumpSchema.parse(liveDump);

    expect(parsedLive.lot2a_v12).toBeDefined();
    expect(parsedLive.lot3a_v12).toBeDefined();
    expect(parsedLive.lot4a_v12).toBeDefined();
    expect(parsedLive.lot5a_v121).toBeDefined();

    const parsedFixture = ContractDumpSchema.parse(fixtureDump);
    for (const key of EXPECTED_CONTRACT_KEYS) {
      expect(parsedLive[key]).toEqual(parsedFixture[key]);
    }
  });

  it("rejects malformed episode_imports payloads via Zod schemas", () => {
    ensureZodJitless();
    const invalidList = EpisodeImportsListResponseSchema.safeParse({
      project_id: "chasse-brume",
      configured: true,
      available: true,
      files: [
        {
          filename: "bad.studio.json",
          rel_path: "bad.studio.json",
          valid: true,
          validation_error: null,
          external_id: "bad-ep",
          numero: 0,
          titre: "Bad",
          exported_at: null,
          duree_cible_sec: -5,
          ratio_indicatif: "9:16",
          ratio_mismatch_warning: null,
          warnings: [],
          already_imported: false,
          conflict_reason: null,
          scenes_count: 1,
          plans_count: 1,
          manual_draft_targets: [
            {
              entity_id: "e1",
              nom: "Objet",
              category: "inconnue",
              ref_id: "REF_1",
              source_rel_path: "references_brouillon/x.png",
              target_dir: "00_BRIEF_ET_LORE/references",
              target_filename: "REF_1.png",
              target_rel_path: "00_BRIEF_ET_LORE/references/REF_1.png",
            },
          ],
        },
      ],
      imports: [],
    });
    expect(invalidList.success).toBe(false);

    const invalidPreview = EpisodeImportPreviewResponseSchema.safeParse({
      dry_run: false,
      valid: true,
      mode: "manual",
      project_id: "chasse-brume",
      filename: null,
      source_external_id: "ep03",
      numero: 3,
      titre: "Test",
      ratio_image: "9:16",
      ratio_indicatif: "9:16",
      ratio_warning: null,
      already_imported: false,
      conflict_kind: null,
      conflict_reason: null,
      manual_draft_instructions: [],
      summary: {
        scenes_count: 1,
        plans_count: 1,
        music_segments_count: 0,
        personnages_count: 1,
        lieux_count: 1,
        elements_count: 0,
      },
    });
    expect(invalidPreview.success).toBe(false);
  });

  it("rejects malformed scene_keyframes_batch payloads via Zod schemas", () => {
    ensureZodJitless();
    const invalidContract = SceneKeyframesBatchContractSchema.safeParse({
      job: {
        ...fixtureDump.scene_keyframes_batch.job,
        action: "wrong_action",
      },
      conflict_409: fixtureDump.scene_keyframes_batch.conflict_409,
    });
    expect(invalidContract.success).toBe(false);

    const invalidJob = SceneKeyframesBatchJobSchema.safeParse({
      ...fixtureDump.scene_keyframes_batch.job,
      metadata: {
        ...fixtureDump.scene_keyframes_batch.job.metadata,
        target_count: -1,
      },
    });
    expect(invalidJob.success).toBe(false);

    const invalid409 = SceneKeyframesBatch409ErrorSchema.safeParse({
      error: "conflict",
      message: "Aucune image clé manquante",
      scene_id: "",
      eligible_clip_codes: [],
      skipped_plan_ids: [],
      skipped_reasons: {},
    });
    expect(invalid409.success).toBe(false);
  });

  it("validates lot2a_v12, lot3a_v12 and lot4a_v12 blocks in ContractDumpSchema and rejects malformed v12 payloads", () => {
    ensureZodJitless();
    const basePlan = fixtureDump.episode_detail.plans[0]!;
    const v12Dump = {
      ...fixtureDump,
      lot2a_v12: {
        state_variants: {
          project_id: "chasse-brume",
          episode_id: fixtureDump.episode_detail.episode_id,
          variants_dir_rel_path: "02_ASSETS_VISUELS/02a_REFERENCES",
          variants: [
            {
              ref_id: "REF_PERSO_Claire__Cire_mouille",
              base_ref_id: "REF_PERSO_Claire",
              entity_type: "personnage" as const,
              entity_slug: "Claire",
              character_name: "Claire",
              label: "Claire — Ciré mouillé",
              variant_label: "Ciré mouillé",
              variant: "Cire mouille",
              filename: "REF_PERSO_Claire__Cire_mouille.png",
              rel_path: "02_ASSETS_VISUELS/02a_REFERENCES/REF_PERSO_Claire__Cire_mouille.png",
              media_url: "/api/media/chasse-brume/ep01/02_ASSETS_VISUELS/02a_REFERENCES/REF_PERSO_Claire__Cire_mouille.png",
              sha256: "abc123",
              active_version: 1,
              total_versions: 1,
              versions: [
                {
                  version: 1,
                  filename: "v001.png",
                  rel_path: "_versions/references/v001.png",
                  media_url: "/api/media/chasse-brume/ep01/_versions/references/v001.png",
                  sha256: "abc123",
                  size_bytes: 1024,
                  created_at: "2026-12-08T10:00:00+00:00",
                  metadata: {},
                },
              ],
            },
          ],
        },
        unified_keyframe_from_scratch: {
          generated: true,
          mode: "from_scratch" as const,
          count: 1,
          project_id: "chasse-brume",
          episode_id: fixtureDump.episode_detail.episode_id,
          plan_id: basePlan.plan_id,
          clip_code: basePlan.clip_code,
          prompt_image_en: "Wide shot",
          keyframe_rel_path: "02_ASSETS_VISUELS/02b_KEYFRAMES/SC01_PL01.png",
          keyframe_media_url: "/api/media/chasse-brume/ep01/02_ASSETS_VISUELS/02b_KEYFRAMES/SC01_PL01.png",
          used_inputs: [],
          stale_rush: false,
          version: 1,
          sha256: "abc123",
          versions: basePlan.versions!.keyframe!,
        },
        unified_keyframe_retouch: {
          retouched: true,
          mode: "retouch_current" as const,
          project_id: "chasse-brume",
          episode_id: fixtureDump.episode_detail.episode_id,
          plan_id: basePlan.plan_id,
          clip_code: basePlan.clip_code,
          prompt_image_en: "Warm amber glow",
          keyframe_rel_path: "02_ASSETS_VISUELS/02b_KEYFRAMES/SC01_PL01.png",
          keyframe_media_url: "/api/media/chasse-brume/ep01/02_ASSETS_VISUELS/02b_KEYFRAMES/SC01_PL01.png",
          used_inputs: [],
          stale_rush: false,
          version: 2,
          sha256: "def456",
          versions: basePlan.versions!.keyframe!,
        },
        active_keyframe_selected: {
          updated: true,
          project_id: "chasse-brume",
          episode_id: fixtureDump.episode_detail.episode_id,
          plan_id: basePlan.plan_id,
          clip_code: basePlan.clip_code,
          keyframe_rel_path: "02_ASSETS_VISUELS/02b_KEYFRAMES/SC01_PL01.png",
          keyframe_media_url: "/api/media/chasse-brume/ep01/02_ASSETS_VISUELS/02b_KEYFRAMES/SC01_PL01.png",
          stale_rush: false,
          versions: basePlan.versions!.keyframe!,
        },
        episode_detail: fixtureDump.episode_detail,
      },
      lot3a_v12: {
        routes: {
          update_voice_casting: ["PATCH /api/projects/{pid}/episodes/{ep}/voice-casting"],
          generate_missing_voices: ["POST /api/episodes/{pid}/{ep}/voices/generate-missing"],
        },
        clip_voice_fields: ["voice_status", "audio_badge_mode", "resolved_voice_name"],
        music_segment_fields: ["target_duration_sec", "actual_duration_sec"],
      },
      lot4a_v12: {
        routes: {
          update_montage_plan: ["PATCH /api/projects/{pid}/episodes/{ep}/montage-plan"],
          ai_propose: ["POST /api/projects/{pid}/episodes/{ep}/montage-plan/ai-propose"],
          ai_apply: ["POST /api/projects/{pid}/episodes/{ep}/montage-plan/ai-apply"],
          undo: ["POST /api/projects/{pid}/episodes/{ep}/montage-plan/undo"],
        },
        constants_dec17: {
          transitions_sec: { coupe_franche: 0, fondu_enchaine: 0.6 },
          respirations_extra_sec: { normale: 0.3, longue: 1.2 },
          respiration_cut_margin_sec: 0.3,
          chevauchements_sec: { aucun: 0, leger: 0.25 },
          intensites_musicales_db: { discrete: -18, marquee: -10 },
          accents_musicaux_db: { aucun: 0, fort: 4 },
          silence_suspendu_ramp_sec: 0.5,
        },
        exposed_fields: {
          episode: ["intention_montage_fr", "can_undo_montage_plan"],
          scene: ["transition_entree", "intensite_musicale"],
          plan: ["transition_montage", "respiration"],
        },
        ai_propose: {
          proposal_id: "prop_fixture_0001",
          summary_fr: "Ralentir le rythme.",
          patch: { intention_montage_fr: "Rythme posé" },
          changes: [],
          warnings: [],
          mock_ai: true,
        },
        ai_apply: {
          status: "ok" as const,
          episode_id: fixtureDump.episode_detail.episode_id,
          montage_plan: {
            intention_montage_fr: "Rythme posé",
            scenes: [],
            plans: [],
            can_undo_montage_plan: true,
            warnings: [],
          },
          changes: [],
          can_undo_montage_plan: true,
          warnings: [],
        },
        undo: {
          status: "ok" as const,
          episode_id: fixtureDump.episode_detail.episode_id,
          montage_plan: {
            intention_montage_fr: "",
            scenes: [],
            plans: [],
            can_undo_montage_plan: false,
            warnings: [],
          },
          can_undo_montage_plan: false,
          warnings: [],
        },
      },
    };

    const parsed = ContractDumpSchema.parse(v12Dump);
    expect(parsed.lot2a_v12?.state_variants.variants).toHaveLength(1);
    expect(parsed.lot3a_v12?.clip_voice_fields).toContain("voice_status");
    expect(parsed.lot4a_v12?.ai_propose.proposal_id).toBe("prop_fixture_0001");

    expect(Lot2aV12ContractSchema.safeParse({ state_variants: {} }).success).toBe(false);
    expect(Lot3aV12ContractSchema.safeParse({ routes: {} }).success).toBe(false);
    expect(Lot4aV12ContractSchema.safeParse({ constants_dec17: {} }).success).toBe(false);
  });

  it("validates lot1a_v13 contract block and rejects invalid default_fabrication_mode or malformed conflict payloads", () => {
    ensureZodJitless();
    const parsed = ContractDumpSchema.parse(fixtureDump);
    const v13 = parsed.lot1a_v13;
    expect(v13).toBeDefined();
    expect(v13?.cd_17_fabrication.allowed_values).toEqual([
      "ANIMATION_FLOW",
      "KEN_BURNS_2D",
      "SCENE_COMPLETE_IA",
    ]);
    expect(v13?.cd_18_lipsync.delete_response_fields).toContain("remaining_count");
    expect(v13?.cd_18_lipsync.delete_response_fields).toContain("needs_lipsync");
    expect(v13?.cd_19_montage_h.http_status).toBe(422);
    expect(v13?.cd_19_montage_h.error_code).toBe(
      "ERR_H_CONFLICT_CHEVAUCHEMENT_RESPIRATION",
    );

    // Validations positives des nouveaux schémas lot1a_v13
    expect(DefaultFabricationModeSchema.safeParse("ANIMATION_FLOW").success).toBe(true);
    expect(DefaultFabricationModeSchema.safeParse("KEN_BURNS_2D").success).toBe(true);
    expect(
      DeleteClipLipsyncVersionResponseSchema.safeParse({
        deleted: true,
        deleted_version: 0,
        remaining_count: 0,
        was_active: true,
        needs_lipsync: true,
        versions: null,
        clip: null,
      }).success,
    ).toBe(true);
    expect(
      MontagePlanConflict422Schema.safeParse({
        error: "validation_error",
        code: "ERR_H_CONFLICT_CHEVAUCHEMENT_RESPIRATION",
        message: "Combinaison contradictoire.",
      }).success,
    ).toBe(true);

    // Tests négatifs Zod (rejets obligatoires)
    expect(DefaultFabricationModeSchema.safeParse("INVALID_MODE").success).toBe(false);
    expect(DefaultFabricationModeSchema.safeParse("LIPSYNC_LOCAL").success).toBe(false);
    expect(
      Lot1aV13ContractSchema.safeParse({
        cd_17_fabrication: { allowed_values: ["UNKNOWN"] },
      }).success,
    ).toBe(false);
    expect(
      DeleteClipLipsyncVersionResponseSchema.safeParse({
        deleted: true,
        remaining_count: -1,
        was_active: true,
        needs_lipsync: true,
      }).success,
    ).toBe(false);
    expect(
      MontagePlanConflict422Schema.safeParse({
        error: "validation_error",
        code: "OTHER_CODE",
        message: "err",
      }).success,
    ).toBe(false);
  });

  it("validates lot2a_v13 contract block and rejects invalid sfx_category, offset_sec or trim bounds", () => {
    ensureZodJitless();
    const parsed = ContractDumpSchema.parse(fixtureDump);
    const lot2a = parsed.lot2a_v13;
    expect(lot2a).toBeDefined();
    expect(lot2a?.two_bus_audio.buses).toEqual(["amb_bus", "sfx_spot_bus"]);
    expect(lot2a?.two_bus_audio.sfx_categories).toEqual(["ambiance", "ponctuel"]);
    expect(lot2a?.two_bus_audio.sfx_spot_bus_sidechain).toBe(false);
    expect(lot2a?.native_audio_guard.default_volume).toBe(0);
    expect(lot2a?.native_audio_guard.allowed_on_spoken_plan).toBe(false);
    expect(lot2a?.non_destructive_trim.non_destructive).toBe(true);
    expect(lot2a?.non_destructive_trim.voice_margin_sec).toBe(0.18);
    expect(lot2a?.non_destructive_trim.invalidates_lipsync).toBe(false);
    expect(lot2a?.tts_prosody.silent_translation).toBe(true);
    expect(lot2a?.tts_prosody.new_ui_level1_controls).toBe(0);
    expect(lot2a?.effective_fabrication_mode_wiring.backward_compatible).toBe(true);

    const baseSfx = parsed.sfx_items.created.sfx_item;
    expect(
      EpisodeSfxItemSchema.safeParse({
        ...baseSfx,
        sfx_category: "ponctuel",
        offset_sec: 0.75,
      }).success,
    ).toBe(true);

    // Negative Zod rejections
    expect(SfxCategorySchema.safeParse("inconnu").success).toBe(false);
    expect(
      EpisodeSfxItemSchema.safeParse({
        ...baseSfx,
        sfx_category: "invalide",
      }).success,
    ).toBe(false);
    expect(
      EpisodeSfxItemSchema.safeParse({
        ...baseSfx,
        offset_sec: -0.5,
      }).success,
    ).toBe(false);

    const basePlan = parsed.episode_detail.plans[0]!;
    expect(
      EpisodePlanSchema.safeParse({
        ...basePlan,
        trim_start_sec: -1,
      }).success,
    ).toBe(false);
    expect(
      EpisodePlanSchema.safeParse({
        ...basePlan,
        trim_end_sec: -0.2,
      }).success,
    ).toBe(false);
    expect(
      Lot2aV13ContractSchema.safeParse({
        schema_version: "v1.3-lot2a",
        tts_prosody: { silent_translation: true, new_ui_level1_controls: 1, samples: {} },
      }).success,
    ).toBe(false);
  });

  it("validates lot3a_v13 contract block (40th key) and rejects invalid lint codes, flow_modes or turnaround views", () => {
    ensureZodJitless();
    const parsed = ContractDumpSchema.parse(fixtureDump);
    const lot3a = parsed.lot3a_v13;
    expect(lot3a).toBeDefined();
    expect(lot3a?.lint_non_blocking).toBe(true);
    expect(lot3a?.lint_codes).toEqual([
      "UNCHECKED_ENTITY",
      "PREFER_LAST_FRAME_LINK",
      "SINGLE_KEYFRAME_RECOMMENDED",
      "HOLLOW_ADJECTIVES",
      "CAMERA_ACTION_CONFLICT",
      "ACTION_DENSITY_HIGH",
    ]);
    expect(lot3a?.continuity_scope).toEqual([
      "projet",
      "episode",
      "scene",
      "triplet_n_minus_1_n_n_plus_1",
    ]);
    expect(lot3a?.flow_modes).toEqual(["frames_to_video", "ingredients_to_video"]);
    expect(lot3a?.end_frame_supported).toBe(true);
    expect(lot3a?.end_frame_field).toBe("use_next_clip_end_frame");
    expect(lot3a?.eight_view_sheet_requires_real_test).toBe(true);
    expect(lot3a?.default_turnaround_views).toBe(4);
    expect(lot3a?.default_sound_dialogue_block).toBe(false);

    expect(parsed.flow_card.flow_mode).toBe("frames_to_video");
    expect(parsed.flow_card.use_next_clip_end_frame).toBe(false);
    expect(Array.isArray(parsed.flow_card.lint_warnings)).toBe(true);
    const syntheticHollowWarning = {
      code: "HOLLOW_ADJECTIVES",
      severity: "warning",
      message_fr: "Adjectif creux détecté dans le prompt.",
    };
    expect(FlowPromptLintWarningSchema.safeParse(syntheticHollowWarning).success).toBe(true);
    expect(
      ContractDumpSchema.safeParse({
        ...parsed,
        flow_card: {
          ...parsed.flow_card,
          lint_warnings: [syntheticHollowWarning],
        },
      }).success,
    ).toBe(true);

    // Negative Zod rejections
    expect(FlowPromptLintCodeSchema.safeParse("CODE_LINTER_INCONNU").success).toBe(false);
    expect(
      FlowPromptLintWarningSchema.safeParse({
        code: "CODE_INVALIDE",
        severity: "warning",
        message_fr: "Test",
      }).success,
    ).toBe(false);
    expect(FlowModeSchema.safeParse("text_to_video").success).toBe(false);
    expect(
      Lot3aV13ContractSchema.safeParse({
        ...lot3a,
        flow_modes: ["frames_to_video", "invalid_mode"],
      }).success,
    ).toBe(false);
    expect(
      Lot3aV13ContractSchema.safeParse({
        ...lot3a,
        default_turnaround_views: 8,
      }).success,
    ).toBe(false);
  });

  it("validates lot4a_v13 contract block (41st key) and rejects visual_ai_review_enabled=true or animatic_allowed_on_final=true", () => {
    ensureZodJitless();
    const parsed = ContractDumpSchema.parse(fixtureDump);
    const lot4a = parsed.lot4a_v13;
    expect(lot4a).toBeDefined();
    expect(lot4a?.schema_version).toBe("v1.3-lot4a");
    expect(lot4a?.qc_local_only).toBe(true);
    expect(lot4a?.visual_ai_review_enabled).toBe(false);
    expect(lot4a?.qc_triplet_frames).toEqual(["start", "middle", "end"]);
    expect(lot4a?.scene_preview_supported).toBe(true);
    expect(lot4a?.scene_preview_route).toBe(
      "POST /api/projects/{project_id}/episodes/{episode_id}/scenes/{scene_id}/render/preview",
    );
    expect(lot4a?.animatic_preview_fallback).toBe(true);
    expect(lot4a?.animatic_allowed_on_final).toBe(false);
    expect(lot4a?.inter_scene_warnings_non_blocking).toBe(true);

    expect(parsed.film_state.qc_diagnostic.qc_local_only).toBe(true);
    expect(parsed.film_state.qc_diagnostic.visual_ai_review_enabled).toBe(false);
    expect(parsed.film_state.inter_scene_warnings_non_blocking).toBe(true);
    expect(Array.isArray(parsed.film_state.scene_previews)).toBe(true);
    expect(parsed.film_state.animatic_preview_summary).toBeDefined();

    // Negative Zod rejections
    expect(
      Lot4aV13ContractSchema.safeParse({
        ...lot4a,
        visual_ai_review_enabled: true,
      }).success,
    ).toBe(false);
    expect(
      Lot4aV13ContractSchema.safeParse({
        ...lot4a,
        animatic_allowed_on_final: true,
      }).success,
    ).toBe(false);
    expect(
      Lot4aV13ContractSchema.safeParse({
        ...lot4a,
        qc_local_only: false,
      }).success,
    ).toBe(false);
    expect(
      FilmQcDiagnosticSchema.safeParse({
        ...parsed.film_state.qc_diagnostic,
        visual_ai_review_enabled: true,
      }).success,
    ).toBe(false);
  });

  it("validates v131_import_endframe contract block (42nd key) and rejects invalid max_upload_bytes or format", () => {
    ensureZodJitless();
    const parsed = ContractDumpSchema.parse(fixtureDump);
    const v131 = parsed.v131_import_endframe;
    expect(Object.keys(fixtureDump)).toHaveLength(43);
    expect(v131).toBeDefined();
    expect(v131?.schema_version).toBe("v1.3.1");
    expect(v131?.accepted_image_formats).toEqual(["png", "jpg", "jpeg", "webp"]);
    expect(v131?.max_upload_bytes).toBe(15728640);
    expect(v131?.upload_content_types).toEqual(["multipart/form-data", "application/json"]);
    expect(v131?.end_frame_priority).toEqual(["clip_end_keyframe", "next_clip_keyframe"]);
    expect(Object.keys(v131?.routes ?? {})).toEqual([
      "upload_reference",
      "upload_keyframe",
      "upload_end_keyframe",
      "generate_end_keyframe",
      "select_end_keyframe",
      "validate_end_keyframe",
      "delete_end_keyframe_version",
    ]);
    expect(
      EpisodePlanSchema.safeParse({
        ...parsed.episode_detail.plans[0],
        end_keyframe_versions: [],
      }).success,
    ).toBe(false);
    expect(
      V131ImportEndframeContractSchema.safeParse({
        ...v131,
        routes: [],
      }).success,
    ).toBe(false);

    // Negative Zod rejections
    expect(
      V131ImportEndframeContractSchema.safeParse({
        ...v131,
        max_upload_bytes: 0,
      }).success,
    ).toBe(false);
    expect(
      V131ImportEndframeContractSchema.safeParse({
        ...v131,
        max_upload_bytes: -1,
      }).success,
    ).toBe(false);
    expect(
      V131ImportEndframeContractSchema.safeParse({
        ...v131,
        accepted_image_formats: ["png", "gif"],
      }).success,
    ).toBe(false);
    expect(
      V131ImportEndframeContractSchema.safeParse({
        ...v131,
        end_frame_priority: ["next_clip_keyframe", "clip_end_keyframe"],
      }).success,
    ).toBe(false);
  });

  it("normalizes missing MusicSegmentSchema.label and string PlanEntreeEnCoursSchema entries while keeping strict rejections", () => {
    ensureZodJitless();

    const fromTitle = MusicSegmentSchema.parse({
      id: "MUS_01",
      title: "Ouverture salon",
      description_fr: "Thème acoustique doux",
      start_scene_id: "SC01",
      end_scene_id: "SC01",
    });
    expect(fromTitle.label).toBe("Ouverture salon");
    expect(fromTitle.prompt_fr).toBe("Thème acoustique doux");
    expect(fromTitle.start_scene).toBe("SC01");
    expect(fromTitle.end_scene).toBe("SC01");

    const fromId = MusicSegmentSchema.parse({
      id: "MUS_02",
      start_scene_id: "SC02",
      end_scene_id: "SC03",
    });
    expect(fromId.label).toBe("MUS_02");
    expect(fromId.prompt_fr).toBe("");

    // Negative rejections on MusicSegmentSchema
    expect(
      MusicSegmentSchema.safeParse({
        id: "",
        start_scene_id: "SC01",
        end_scene_id: "SC01",
      }).success,
    ).toBe(false);
    expect(
      MusicSegmentSchema.safeParse({
        id: "MUS_03",
        end_scene_id: "SC01",
      }).success,
    ).toBe(false);

    // String normalization on PlanEntreeEnCoursSchema
    expect(PlanEntreeEnCoursSchema.parse("REF_PERSO_Oasis")).toEqual({
      entite_type: "personnage",
      entite_id: "REF_PERSO_Oasis",
      ref_id: "REF_PERSO_Oasis",
    });
    expect(PlanEntreeEnCoursSchema.parse("REF_AUTRE_GrosCadeau")).toEqual({
      entite_type: "element",
      entite_id: "REF_AUTRE_GrosCadeau",
      ref_id: "REF_AUTRE_GrosCadeau",
    });
    expect(PlanEntreeEnCoursSchema.parse("REF_DECOR_Salon")).toEqual({
      entite_type: "decor",
      entite_id: "REF_DECOR_Salon",
      ref_id: "REF_DECOR_Salon",
    });

    // Negative rejections on PlanEntreeEnCoursSchema
    expect(PlanEntreeEnCoursSchema.safeParse("").success).toBe(false);
    expect(PlanEntreeEnCoursSchema.safeParse("   ").success).toBe(false);
    expect(PlanEntreeEnCoursSchema.safeParse(42).success).toBe(false);
    expect(PlanEntreeEnCoursSchema.safeParse(null).success).toBe(false);
  });

  it("validates v14_scene_complete contract block (43rd key) and v1.4 schemas with negative rejections", () => {
    ensureZodJitless();
    const parsed = ContractDumpSchema.parse(fixtureDump);
    const v14 = V14SceneCompleteContractSchema.parse(parsed.v14_scene_complete);

    expect(v14.schema_version).toBe("v1.4");
    expect(v14.camera_movements.length).toBeGreaterThanOrEqual(10);
    expect(v14.sheet_modes.DECOR).toContain("location_sheet");
    expect(v14.sheet_modes.DECOR).not.toContain("turnaround_sheet");
    expect(v14.sheet_modes.PERSO).toContain("turnaround_sheet");
    expect(v14.sheet_modes.PERSO).not.toContain("location_sheet");
    expect(v14.sheet_modes.AUTRE).toContain("turnaround_sheet");
    expect(v14.sheet_modes.AUTRE).not.toContain("location_sheet");

    expect(DefaultFabricationModeSchema.safeParse("ANIMATION_FLOW").success).toBe(true);
    expect(DefaultFabricationModeSchema.safeParse("KEN_BURNS_2D").success).toBe(true);
    expect(DefaultFabricationModeSchema.safeParse("SCENE_COMPLETE_IA").success).toBe(true);
    expect(DefaultFabricationModeSchema.safeParse("UNKNOWN_MODE").success).toBe(false);

    expect(
      CartonCardSchema.safeParse({ enabled: true, text: "Titre", style: "solid_bg", duration_sec: 4 })
        .success,
    ).toBe(true);
    expect(
      CartonCardSchema.safeParse({ style: "fade_over_video", duration_sec: 15 }).success,
    ).toBe(true);
    expect(CartonCardSchema.safeParse({ duration_sec: 0 }).success).toBe(false);
    expect(CartonCardSchema.safeParse({ duration_sec: -1 }).success).toBe(false);
    expect(CartonCardSchema.safeParse({ duration_sec: 16 }).success).toBe(false);
    expect(CartonCardSchema.safeParse({ style: "wipe_diagonal", duration_sec: 3 }).success).toBe(
      false,
    );

    expect(
      ScenePromptResultSchema.safeParse({
        prompt_en: "Wide dusk harbour",
        target_tool: "google_flow",
        ingredient_refs: ["REF_DECOR_Port"],
        stages_count: 2,
        total_duration_sec: 12,
      }).success,
    ).toBe(true);
    expect(
      ScenePromptResultSchema.safeParse({
        prompt_en: "Wide dusk harbour",
        target_tool: "invalid_tool",
      }).success,
    ).toBe(false);

    expect(
      SceneRushSchema.safeParse({ rush_id: "R1", rel_path: "04_RUSHES/r1.mp4" }).success,
    ).toBe(true);
    expect(SceneRushSchema.safeParse({ rush_id: "", rel_path: "x.mp4" }).success).toBe(false);

    expect(VoiceRescueSchema.parse({})).toEqual({
      enabled: false,
      voice_rel_path: null,
      native_duck_db: -14,
    });
    expect(ActingNotesSchema.parse({})).toEqual({
      scene_direction_en: "",
      character_motives: [],
    });
  });
});
