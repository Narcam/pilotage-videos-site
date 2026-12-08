import { z } from "zod";

let jitlessConfigured = false;

export function ensureZodJitless(): void {
  if (!jitlessConfigured) {
    z.config({ jitless: true });
    jitlessConfigured = true;
  }
}

ensureZodJitless();

export const HealthResponseSchema = z.object({
  status: z.literal("ok"),
  service: z.string().min(1),
  version: z.string().min(1),
  port: z.number().int().positive(),
  timestamp: z.string().min(1),
  jobs_running: z.number().int().nonnegative(),
});

export const MirrorSyncStatusSchema = z.enum(["SYNCED", "DRIFT", "MISSING", "UNKNOWN"]);

export const MirrorSyncSchema = z.object({
  status: MirrorSyncStatusSchema,
  bible_exists: z.boolean(),
  mirror_exists: z.boolean(),
  hub_file_count: z.number().int().nonnegative(),
  mirror_file_count: z.number().int().nonnegative(),
  missing_in_mirror: z.array(z.string()),
  extra_in_mirror: z.array(z.string()),
  modified_files: z.array(z.string()),
  checked_at: z.string().min(1),
});

export const PreflightResponseSchema = z.object({
  checked_at: z.string().min(1),
  ffmpeg: z.object({
    imageio_ffmpeg_ok: z.boolean(),
    executable: z.string().nullable(),
    nvenc_ok: z.boolean(),
    error: z.string().nullable(),
  }),
  latentsync: z.object({
    detected: z.boolean(),
    latentsync_dir: z.string(),
    venv_python_exists: z.boolean(),
    torch_version: z.string().nullable(),
    cuda_available: z.boolean(),
    device_name: z.string().nullable(),
    compute_capability: z.array(z.number().int()).nullable(),
    cuda_sm120_ok: z.boolean(),
    error: z.string().nullable(),
  }),
  google_genai: z.object({
    package_available: z.boolean(),
    gemini_api_key_present: z.boolean(),
  }),
  paths: z.object({
    studio_registry_ok: z.boolean(),
    studio_registry_path: z.string().optional(),
    studio_registry_error: z.string().nullable().optional(),
    active_locks_ok: z.boolean(),
    active_locks_path: z.string().nullable().optional(),
    active_locks_error: z.string().nullable().optional(),
    temp_media_root_ok: z.boolean(),
    temp_media_root: z.string().nullable().optional(),
    sfx_library_ok: z.boolean(),
    sfx_library_path: z.string().nullable().optional(),
    sfx_family_count: z.number().int().nonnegative(),
    sfx_families: z.array(z.string()),
    scripts_dir_ok: z.boolean(),
    scripts_dir: z.string().optional(),
  }),
  bible_mirrors: z.record(z.string(), MirrorSyncSchema).optional(),
  bible_mirror_sync_ok: z.boolean(),
});

export const ProjectLockEntrySchema = z.object({
  project_id: z.string().min(1),
  status: z.enum(["IDLE", "IN_PROGRESS", "READY_FOR_BIBLE_MERGE"]),
  bible_root: z.string().nullable().optional(),
  episode_id: z.string().nullable().optional(),
  episode_dir: z.string().nullable().optional(),
  current_phase: z.string().nullable().optional(),
  staging_lot_path: z.string().nullable().optional(),
  locked_at: z.string().nullable().optional(),
  updated_at: z.string().nullable().optional(),
  last_completed_episode: z.string().nullable().optional(),
  last_merged_lot: z.string().nullable().optional(),
  note: z.string().nullable().optional(),
});

const BaseProjectFields = {
  project_id: z.string().min(1),
  display_name: z.string().min(1),
  status: z.string().min(1),
  mode: z.string().min(1),
  mode_univers: z.enum(["simplifie", "detaille"]),
  universe_mode: z.enum(["express", "approfondi"]),
  default_ratio: z.string().min(1),
  archived: z.boolean(),
  bible_exists: z.boolean(),
  bible_mirror_sync_ok: z.boolean(),
  mirror_sync_status: MirrorSyncStatusSchema,
  work_media_exists: z.boolean(),
  orphan_lock: z.boolean(),
  orphan_lock_episode_dir: z.string().nullable(),
  lock: ProjectLockEntrySchema.nullable(),
};

export const OfficialProjectSchema = z.object({
  ...BaseProjectFields,
  is_draft: z.literal(false),
  work_media_root: z.string().nullable(),
  bible_root: z.string().nullable(),
  drive_mirror_root: z.string().nullable(),
});

export const DraftProjectSchema = z.object({
  ...BaseProjectFields,
  is_draft: z.literal(true),
  slug: z.string().min(1),
  draft_dir: z.string().min(1),
  moodboard_count: z.number().int().nonnegative(),
});

export const CompanionProjectSchema = z.discriminatedUnion("is_draft", [
  OfficialProjectSchema,
  DraftProjectSchema,
]);

export const ProjectsResponseSchema = z.object({
  registry_ok: z.boolean(),
  registry_error: z.string().nullable(),
  active_locks_accessible: z.boolean(),
  active_locks_error: z.string().nullable(),
  projects: z.array(CompanionProjectSchema),
});

export const EpisodeStatusSchema = z.enum([
  "En cours",
  "Essai en veille (archivé)",
  "Terminé",
  "Terminé (sans synchro Bible)",
  "Publié (synchronisé Bible)",
  "Publié (médias locaux retirés)",
]);

export const EpisodeSummarySchema = z.object({
  episode_id: z.string().min(1),
  episode_dir: z.string().nullable(),
  episode_code: z.string().nullable(),
  title: z.string().min(1),
  created_date: z.string().nullable(),
  episode_status: EpisodeStatusSchema,
  local_media_missing: z.boolean(),
  has_bible_draft_dir: z.boolean(),
  is_legacy_without_bible_draft: z.boolean(),
  plan_count: z.number().int().nonnegative(),
  final_video_count: z.number().int().nonnegative(),
  latest_final_rel_path: z.string().nullable(),
  trial_of: z.string().nullable(),
});

export const EpisodesResponseSchema = z.object({
  project_id: z.string().min(1),
  is_draft: z.boolean(),
  work_media_exists: z.boolean(),
  active_locks_accessible: z.boolean().optional(),
  orphan_lock: z.boolean(),
  orphan_lock_episode_dir: z.string().nullable(),
  episodes: z.array(EpisodeSummarySchema),
});

export const DialogueEntrySchema = z.object({
  ordre: z.number().int().positive(),
  locuteur: z.string().min(1),
  replique: z.string().min(1),
  emotion: z.string().nullable().optional(),
  duree_reelle_sec: z.number().nonnegative().nullable().optional(),
});

export const FinalVideoVersionSchema = z.object({
  version_label: z.string().min(1),
  version_number: z.number().int().positive().optional(),
  filename: z.string().min(1).optional(),
  rel_path: z.string().min(1),
  is_latest: z.boolean(),
  media_url: z.string().min(1).optional(),
  drive_web_view_link: z.string().nullable().optional(),
  created_at: z.string().nullable().optional(),
});

export const EpisodePlanSchema = z.object({
  index_1based: z.number().int().positive(),
  index_c: z.string().regex(/^C\d{3,}[A-Z]?$/),
  clip_code: z.string().regex(/^C\d{3,}[A-Z]?$/),
  plan_id: z.string().min(1),
  scene_id: z.string().min(1),
  acte: z.number().int().positive(),
  statut_sync: z.string().min(1),
  is_cut: z.boolean(),
  niveau_fabrication: z.enum(["ANIMATION_FLOW", "LIPSYNC_LOCAL", "KEN_BURNS_2D"]),
  cadrage_lip_sync: z.string().nullable(),
  face_side: z.string().nullable(),
  duree_estimee_sec: z.number().positive(),
  duree_rush_reelle_sec: z.number().nonnegative().nullable(),
  duree_audio_reelle_sec: z.number().nonnegative().nullable(),
  palier_flow_sec: z.number().int().nullable(),
  description_visuelle: z.string(),
  voix_off: z.string().nullable(),
  dialogues: z.array(DialogueEntrySchema),
  has_keyframe: z.boolean(),
  keyframe_rel_path: z.string().nullable(),
  keyframe_media_url: z.string().nullable(),
  has_flow_rush: z.boolean(),
  flow_rush_rel_path: z.string().nullable(),
  flow_rush_media_url: z.string().nullable(),
  stale_rush: z.boolean(),
  lipsync_required: z.boolean(),
  has_lipsync: z.boolean(),
  lipsync_rel_path: z.string().nullable(),
  lipsync_media_url: z.string().nullable(),
  lipsync_qc_png_rel_path: z.string().nullable(),
  lipsync_qc_verdict: z.string().nullable(),
  audio_rel_paths: z.array(z.string()),
  sfx_rel_path: z.string().nullable(),
});

export const QcLipsyncDiagnosticSchema = z
  .object({
    plan_id: z.string().min(1).optional(),
    verdict: z.string().min(1).optional(),
  })
  .loose();

export const EpisodeDetailResponseSchema = z.object({
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  episode_dir: z.string().nullable(),
  title: z.string().min(1),
  episode_status: EpisodeStatusSchema,
  local_media_missing: z.boolean(),
  has_bible_draft_dir: z.boolean(),
  is_legacy_without_bible_draft: z.boolean(),
  ratio_image: z.string().min(1),
  mode_generation_video: z.string().min(1),
  can_assemble_final: z.boolean(),
  missing_lipsync_plan_ids: z.array(z.string()),
  stale_lipsync_plan_ids: z.array(z.string()).default([]),
  final_video_rel_path: z.string().nullable(),
  final_video_versions: z.array(FinalVideoVersionSchema),
  preview_video_rel_path: z.string().nullable(),
  qc_lipsync_diagnostics: z.array(QcLipsyncDiagnosticSchema),
  qc_lipsync_is_blocking: z.boolean(),
  docs_present: z.record(z.string(), z.boolean()),
  reference_images: z.array(z.string()),
  music_takes: z.array(z.string()),
  contact_sheets: z.array(z.string()),
  plans: z.array(EpisodePlanSchema),
});

export const BibleSummaryResponseSchema = z.object({
  project_id: z.string().min(1),
  read_only: z.literal(true),
  bible_exists: z.boolean(),
  bible_root: z.string().nullable(),
  drive_mirror_root: z.string().nullable(),
  mirror_sync: MirrorSyncSchema,
  schema: z
    .object({
      schema_version: z.string().nullable(),
      universe_name: z.string().nullable(),
      mode: z.string().nullable(),
    })
    .nullable(),
  univers_docs: z.array(
    z.object({
      filename: z.string().min(1),
      rel_path: z.string().min(1),
      preview: z.string().nullable(),
    }),
  ),
  characters: z.array(
    z.object({
      id: z.string().min(1),
      rel_path: z.string().min(1),
    }),
  ),
  locations: z.array(
    z.object({
      id: z.string().min(1),
      rel_path: z.string().min(1),
    }),
  ),
  visual_refs: z.object({
    personnages: z.array(z.string()),
    decors: z.array(z.string()),
  }),
  casting_voix: z.record(z.string(), z.unknown()),
  episodes_index: z.array(z.record(z.string(), z.unknown())),
});

export const JobStatusSchema = z.enum([
  "QUEUED",
  "RUNNING",
  "SUCCEEDED",
  "FAILED",
  "CANCELLED",
  "INTERRUPTED",
]);

export const JobSchema = z.object({
  job_id: z.string().min(1),
  action: z.string().min(1),
  status: JobStatusSchema,
  resumable: z.boolean(),
  cancellable: z.boolean(),
  exit_code: z.number().int().nullable(),
  created_at: z.string().nullable(),
  started_at: z.string().nullable(),
  finished_at: z.string().nullable(),
  lines: z.array(z.string()),
  next_line: z.number().int().nonnegative(),
  result: z.unknown().nullable(),
  error: z.string().nullable(),
  metadata: z.record(z.string(), z.unknown()),
});

export const JobsListResponseSchema = z.object({
  jobs: z.array(JobSchema),
});

export const ApiErrorSchema = z.object({
  error: z.string().min(1),
  message: z.string().min(1),
});

export const ContractDumpSchema = z.object({
  schema_version: z.string().min(1),
  health: HealthResponseSchema,
  preflight: PreflightResponseSchema,
  projects: ProjectsResponseSchema,
  episodes: EpisodesResponseSchema,
  episode_detail: EpisodeDetailResponseSchema,
  bible: BibleSummaryResponseSchema,
  jobs: JobsListResponseSchema,
  error: ApiErrorSchema,
});

export const CallCountersSchema = z.object({
  imagen: z.number().int().nonnegative(),
  tts_gemini: z.number().int().nonnegative(),
  tts_brouillon: z.number().int().nonnegative().default(0),
  lyria: z.number().int().nonnegative(),
  sfx_locaux: z.number().int().nonnegative().default(0),
  elevenlabs: z.number().int().nonnegative().default(0),
});

export const VideoSnapshotPlanSchema = z.object({
  index_1based: z.number().int().positive(),
  index_c: z.string().regex(/^C\d{3,}[A-Z]?$/),
  clip_code: z.string().regex(/^C\d{3,}[A-Z]?$/).optional(),
  plan_id: z.string().min(1),
  scene_id: z.string().min(1),
  acte: z.number().int().positive(),
  statut_sync: z.string().min(1),
  is_cut: z.boolean(),
  niveau_fabrication: z
    .enum(["ANIMATION_FLOW", "LIPSYNC_LOCAL", "KEN_BURNS_2D"])
    .default("ANIMATION_FLOW"),
  cadrage_lip_sync: z.string().nullable(),
  face_side: z.string().nullable(),
  palier_flow_sec: z.number().int().nullable(),
  duree_estimee_sec: z.number().positive(),
  duree_rush_reelle_sec: z.number().nonnegative().nullable(),
  duree_audio_reelle_sec: z.number().nonnegative().nullable(),
  description_visuelle: z.string(),
  voix_off: z.string().nullable(),
  dialogues: z.array(DialogueEntrySchema),
  keyframe_rel_path: z.string().nullable(),
  has_keyframe: z.boolean(),
  flow_rush_rel_path: z.string().nullable(),
  has_flow_rush: z.boolean(),
  stale_rush: z.boolean(),
  lipsync_required: z.boolean(),
  lipsync_rel_path: z.string().nullable(),
  has_lipsync: z.boolean(),
  lipsync_qc_png_rel_path: z.string().nullable(),
  lipsync_qc_verdict: z.string().nullable(),
  audio_rel_paths: z.array(z.string()),
  sfx_rel_path: z.string().nullable(),
});

export const VideoSnapshotEpisodeSchema = z.object({
  episode_id: z.string().min(1),
  episode_dir: z.string().min(1),
  created_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  title: z.string().min(1),
  current_phase: z.string().min(1),
  is_ready_to_produce: z.boolean(),
  has_bible_draft_dir: z.boolean(),
  is_legacy_without_bible_draft: z.boolean(),
  episode_status: EpisodeStatusSchema.default("En cours"),
  local_media_missing: z.boolean().default(false),
  trial_of: z.string().nullable().optional(),
  ratio_image: z.string().default("9:16"),
  mode_generation_video: z.string().default("MODE_ECONOMIE_PRO"),
  call_counters: CallCountersSchema.optional(),
  docs_present: z.record(z.string(), z.boolean()).default({}),
  mirror_paths: z.record(z.string(), z.string()).default({}),
  reference_images: z.array(z.string()).default([]),
  music_takes: z.array(z.string()).default([]),
  final_video_rel_path: z.string().nullable(),
  final_video_versions: z.array(FinalVideoVersionSchema).default([]),
  preview_video_rel_path: z.string().nullable(),
  can_assemble_final: z.boolean(),
  missing_lipsync_plan_ids: z.array(z.string()),
  plans: z.array(VideoSnapshotPlanSchema),
});

export const VideoSnapshotProjectSchema = z.object({
  project_id: z.string().min(1),
  display_name: z.string().min(1),
  mode: z.string().min(1),
  universe_mode: z.enum(["express", "approfondi"]).default("approfondi"),
  mode_univers: z.enum(["simplifie", "detaille"]).default("detaille"),
  archived: z.boolean().default(false),
  is_draft: z.boolean().default(false),
  orphan_lock: z.boolean().default(false),
  orphan_lock_episode_dir: z.string().nullable().optional(),
  default_ratio: z.string().min(1),
  bible_exists: z.boolean(),
  bible_mirror_sync_ok: z.boolean().default(true),
  mirror_sync_status: MirrorSyncStatusSchema.default("UNKNOWN"),
  lock: ProjectLockEntrySchema.nullable(),
  episodes: z.array(VideoSnapshotEpisodeSchema),
});

export const VideoSnapshotSchema = z.object({
  schema_version: z.string().min(1),
  generated_at: z.string().min(1),
  companion_version: z.string().min(1),
  projects: z.array(VideoSnapshotProjectSchema),
});

export type HealthResponse = z.infer<typeof HealthResponseSchema>;
export type MirrorSync = z.infer<typeof MirrorSyncSchema>;
export type PreflightResponse = z.infer<typeof PreflightResponseSchema>;
export type CompanionProject = z.infer<typeof CompanionProjectSchema>;
export type ProjectsResponse = z.infer<typeof ProjectsResponseSchema>;
export type EpisodeSummary = z.infer<typeof EpisodeSummarySchema>;
export type EpisodesResponse = z.infer<typeof EpisodesResponseSchema>;
export type EpisodePlan = z.infer<typeof EpisodePlanSchema>;
export type EpisodeDetailResponse = z.infer<typeof EpisodeDetailResponseSchema>;
export type BibleSummaryResponse = z.infer<typeof BibleSummaryResponseSchema>;
export type Job = z.infer<typeof JobSchema>;
export type JobsListResponse = z.infer<typeof JobsListResponseSchema>;
export type ContractDump = z.infer<typeof ContractDumpSchema>;
export type VideoSnapshot = z.infer<typeof VideoSnapshotSchema>;
