import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  ContractDumpSchema,
  EpisodeImportPreviewResponseSchema,
  EpisodeImportsListResponseSchema,
  SceneKeyframesBatch409ErrorSchema,
  SceneKeyframesBatchContractSchema,
  SceneKeyframesBatchJobSchema,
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
] as const;

describe("Contract Test Python <-> Zod (jitless)", () => {
  it("validates all 33 keys (9 J1a + 6 J2a + 6 J3a + 4 J4a + 5 J5a + 2 J5.5a + 1 Lot4) on the checked-in companion_contract_dump.json snapshot", () => {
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
    expect(parsed.episode_imports.imported.copied_draft_files.length).toBeGreaterThan(0);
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
    expect(parsed.clip_video_trim.versions.total_versions).toBe(2);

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

    expect(Object.keys(parsedLive)).toHaveLength(EXPECTED_CONTRACT_KEYS.length);
    expect(parsedLive).toEqual(ContractDumpSchema.parse(fixtureDump));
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
});
