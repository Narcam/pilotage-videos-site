import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  ContractDumpSchema,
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
  "atelier_exports",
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
] as const;

describe("Contract Test Python <-> Zod (jitless)", () => {
  it("validates all 25 keys (9 J1a + 6 J2a + 6 J3a + 4 J4a) on the checked-in companion_contract_dump.json snapshot", () => {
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
    expect(parsed.atelier_exports.list.files.length).toBeGreaterThan(0);
    expect(parsed.atelier_exports.imported.imported).toBe(true);
    expect(parsed.compile_fr_en.prompt_en.length).toBeGreaterThan(0);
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
    expect(parsed.episode_detail.video_readiness.ready_for_assembly).toBe(true);
    expect(parsed.episode_detail.plans[0]?.has_before_after).toBe(true);
    expect(parsed.flow_inbox.exists).toBe(true);
    expect(parsed.flow_inbox.items.length).toBeGreaterThanOrEqual(1);
    expect(parsed.flow_inbox.items[0]?.suggested_clip_code).toBe("C001A");
    expect(parsed.flow_card.target_duration_sec).toBeGreaterThanOrEqual(3);
    expect(parsed.flow_card.prompt_en).toContain("6s");
    expect(parsed.clip_video_import.imported).toBe(true);
    expect(parsed.clip_video_import.version).toBe(1);
    expect(parsed.clip_video_import.clip?.versions?.rush?.total_versions).toBe(1);
    expect(parsed.video_job.kind).toBe("lipsync_local");
    expect(parsed.video_job.status).toBe("SUCCEEDED");
    expect(parsed.video_job.result).not.toBeNull();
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
});
