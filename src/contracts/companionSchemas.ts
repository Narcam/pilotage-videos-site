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
  reopen_mode: z.string().nullable().optional(),
  reopen_revision: z.number().int().nonnegative().nullable().optional(),
  reopen_history: z.array(z.record(z.string(), z.unknown())).optional(),
});

export const DefaultFabricationModeSchema = z.enum([
  "ANIMATION_FLOW",
  "KEN_BURNS_2D",
  "SCENE_COMPLETE_IA",
]);
export const FabricationModeV14Schema = DefaultFabricationModeSchema;

export const SheetModeSchema = z.enum(["single", "turnaround_sheet", "location_sheet"]);
export const TargetToolV14Schema = z.enum(["google_flow", "meta_muse_2"]);
export const RaccordSceneModeSchema = z.enum(["coupe_franche", "continuer_derniere_image"]);
export const CartonStyleSchema = z.enum(["solid_bg", "fade_over_video"]);

export const CameraMovementSchema = z.object({
  id: z.string().min(1),
  label_fr: z.string().min(1),
  category_fr: z.string().min(1),
  movement_en: z.string().min(1),
  speed_en: z.string().min(1),
  framing_en: z.string().min(1),
  end_en: z.string().min(1),
  prompt_en: z.string().min(1),
});

export const CameraMovementsResponseSchema = z.object({
  movements: z.array(CameraMovementSchema),
});

export const SceneRushSchema = z
  .object({
    rush_id: z.string().min(1),
    order: z.number().int().nonnegative().optional(),
    label_fr: z.string().nullable().optional(),
    rel_path: z.string().min(1),
    media_url: z.string().nullable().optional(),
    duration_sec: z.number().nonnegative().nullable().optional(),
    has_audio: z.boolean().optional(),
    clip_ids: z.array(z.string()).optional(),
    target_tool: TargetToolV14Schema.nullable().optional(),
    sha256: z.string().nullable().optional(),
    created_at: z.string().nullable().optional(),
  })
  .loose();

export const IngredientRefSchema = z
  .object({
    ref_id: z.string().min(1),
    label_fr: z.string().nullable().optional(),
    ref_type: z.string().nullable().optional(),
    kind: z.string().nullable().optional(),
    rel_path: z.string().nullable().optional(),
    media_url: z.string().nullable().optional(),
    included: z.boolean().optional(),
  })
  .loose();

export const ActingCharacterMotiveSchema = z
  .object({
    character_key: z.string().min(1).optional(),
    speaker: z.string().min(1).optional(),
    label: z.string().optional(),
    motive_en: z.string().optional(),
    subtext_en: z.string().optional(),
    emotion_en: z.string().optional(),
  })
  .loose();

export const ActingNotesSchema = z
  .object({
    scene_direction_en: z.string().default(""),
    character_motives: z
      .array(z.union([ActingCharacterMotiveSchema, z.string()]))
      .default([]),
  })
  .loose();

export const VoiceRescueSchema = z
  .object({
    enabled: z.boolean().default(false),
    voice_rel_path: z.string().nullable().default(null),
    voice_media_url: z.string().nullable().optional(),
    native_duck_db: z.number().default(-14),
  })
  .loose();

export const ScenePromptResultSchema = z
  .object({
    prompt_en: z.string(),
    target_tool: TargetToolV14Schema,
    ingredient_refs: z.array(z.union([IngredientRefSchema, z.string()])).default([]),
    notebook_brief_md: z.string().nullable().optional(),
    recommended_ingredients_warning: z.string().nullable().optional(),
    stages_count: z.number().int().nonnegative().optional(),
    total_duration_sec: z.number().nonnegative().optional(),
  })
  .loose();

export const CartonCardSchema = z
  .object({
    enabled: z.boolean().optional(),
    text: z.string().optional(),
    subtitle: z.string().nullable().optional(),
    style: CartonStyleSchema.optional(),
    duration_sec: z.number().gt(0).lte(15).optional(),
    bg_color: z.string().optional(),
    text_color: z.string().optional(),
  })
  .loose();

export const CartonsConfigSchema = z
  .object({
    title_card: CartonCardSchema.nullable().optional(),
    end_card: CartonCardSchema.nullable().optional(),
  })
  .loose();

export const BlockingSceneCompleteItemSchema = z
  .object({
    scene_id: z.string().min(1),
    titre: z.string().optional(),
    reason_fr: z.string().optional(),
  })
  .loose();

export const UpdateSceneSettingsResponseSchema = z
  .object({
    updated: z.boolean().optional(),
    scene_id: z.string().min(1).optional(),
  })
  .loose();

export const SceneRushMutationResponseSchema = z
  .object({
    updated: z.boolean().optional(),
    deleted: z.boolean().optional(),
    imported: z.boolean().optional(),
    scene_id: z.string().min(1).optional(),
    rush_id: z.string().min(1).optional(),
    scene_rushes: z.array(SceneRushSchema).optional(),
    scene_rushes_total_duration_sec: z.number().nonnegative().optional(),
  })
  .loose();

export const ExportIngredientsPackResponseSchema = z
  .object({
    exported: z.boolean().optional(),
    scene_id: z.string().min(1).optional(),
    pack_rel_path: z.string().nullable().optional(),
    pack_url: z.string().nullable().optional(),
    ingredient_count: z.number().int().nonnegative().optional(),
  })
  .loose();

export const SceneVoiceRescueResponseSchema = z
  .object({
    updated: z.boolean().optional(),
    scene_id: z.string().min(1).optional(),
    voice_rescue: VoiceRescueSchema.optional(),
  })
  .loose();

export const UpdateEpisodeCartonsResponseSchema = z
  .object({
    updated: z.boolean().optional(),
    project_id: z.string().min(1).optional(),
    episode_id: z.string().min(1).optional(),
    cartons: CartonsConfigSchema.nullable().optional(),
  })
  .loose();

export const V14SceneCompleteContractSchema = z.object({
  schema_version: z.literal("v1.4"),
  camera_movements: z.array(CameraMovementSchema).min(1),
  sheet_modes: z.object({
    PERSO: z.array(SheetModeSchema),
    AUTRE: z.array(SheetModeSchema),
    DECOR: z.array(SheetModeSchema),
  }),
  target_tools: z.array(TargetToolV14Schema).min(1),
  raccord_scene_modes: z.array(RaccordSceneModeSchema).min(1),
  routes: z.record(z.string(), z.array(z.string().min(1))),
  exposed_fields: z.record(z.string(), z.array(z.string().min(1))),
});

const BaseProjectFields = {
  project_id: z.string().min(1),
  display_name: z.string().min(1),
  status: z.string().min(1),
  mode: z.string().min(1),
  mode_univers: z.enum(["simplifie", "detaille"]),
  universe_mode: z.enum(["express", "approfondi"]),
  default_ratio: z.string().min(1),
  default_fabrication_mode: DefaultFabricationModeSchema.nullable().optional(),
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
  source_external_id: z.string().nullable().optional(),
  episode_number: z.number().int().positive().nullable().optional(),
  title: z.string().min(1),
  created_date: z.string().nullable(),
  updated_at: z.string().nullable().optional(),
  episode_status: EpisodeStatusSchema,
  local_media_missing: z.boolean(),
  has_bible_draft_dir: z.boolean(),
  is_legacy_without_bible_draft: z.boolean(),
  plan_count: z.number().int().nonnegative(),
  final_video_count: z.number().int().nonnegative(),
  latest_final_rel_path: z.string().nullable(),
  trial_of: z.string().nullable(),
  default_fabrication_mode: DefaultFabricationModeSchema.nullable().optional(),
  project_default_fabrication_mode: DefaultFabricationModeSchema.nullable().optional(),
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

export const VoiceFitStatusSchema = z.enum([
  "ok",
  "tight",
  "overflow",
  "ken_burns_auto",
]);

export const VoiceFitSchema = z.object({
  voice_duration_sec: z.number().nonnegative(),
  clip_duration_sec: z.number().nonnegative(),
  status: VoiceFitStatusSchema,
  delta_sec: z.number(),
  message_fr: z.string(),
});

export const ClipVersionSlotSchema = z.object({
  active_version: z.number().int().nonnegative(),
  active_index: z.number().int().nonnegative(),
  total_versions: z.number().int().nonnegative(),
  sha256: z.string().nullable().optional(),
  validated: z.boolean().optional(),
  validated_version_id: z.union([z.string(), z.number().int().nonnegative()]).nullable().optional(),
  versions: z.array(z.lazy(() => VersionedAssetEntrySchema)),
});

export const ClipVersionsBundleSchema = z.object({
  keyframe: ClipVersionSlotSchema,
  end_keyframe: ClipVersionSlotSchema.optional(),
  voice: ClipVersionSlotSchema,
  rush: ClipVersionSlotSchema.optional(),
  lipsync: ClipVersionSlotSchema.optional(),
});

export const TransitionMontageHSchema = z.enum([
  "coupe_franche",
  "fondu_enchaine",
  "fondu_au_noir",
  "fondu_au_blanc",
]);

export const IntensiteMusicaleHSchema = z.enum([
  "silence",
  "discrete",
  "normale",
  "forte",
  "crescendo",
  "decrescendo",
]);

export const ChevauchementSonoreHSchema = z.enum([
  "aucun",
  "son_en_avance",
  "son_qui_deborde",
]);

export const RespirationHSchema = z.enum([
  "normale",
  "pause_courte",
  "silence_appuye",
]);

export const AccentMusicalHSchema = z.enum([
  "heriter_scene",
  "baisse_dramatique",
  "silence_suspendu",
  "montee_emotionnelle",
]);

export const ValidatedKeyframeClipSchema = z.object({
  plan_id: z.string().min(1),
  clip_code: z.string().min(1),
  keyframe_media_url: z.string().nullable().optional(),
  validated_keyframe_version_id: z.union([z.string(), z.number().int().nonnegative()]).nullable().optional(),
});

export const EpisodeSceneSchema = z.object({
  scene_id: z.string().min(1),
  source_external_id: z.string().nullable().optional(),
  acte: z.number().int().positive(),
  titre: z.string().min(1),
  atmosphere: z.string().default(""),
  decor_id: z.string().nullable().optional(),
  conditions_lumiere_fr: z.string().nullable().optional(),
  description_plan_maitre_fr: z.string().nullable().optional(),
  geometrie: z.record(z.string(), z.unknown()).nullable().optional(),
  transition_entree: TransitionMontageHSchema.optional(),
  transition_scene: TransitionMontageHSchema.optional(),
  intensite_musicale: IntensiteMusicaleHSchema.optional(),
  scene_rushes: z.array(SceneRushSchema).optional(),
  scene_rushes_total_duration_sec: z.number().nonnegative().optional(),
  ingredient_refs: z.array(z.union([IngredientRefSchema, z.string()])).optional(),
  acting_notes: ActingNotesSchema.nullable().optional(),
  target_tool: TargetToolV14Schema.nullable().optional(),
  goal_en: z.string().nullable().optional(),
  lighting_atmosphere_en: z.string().nullable().optional(),
  visual_style_en: z.string().nullable().optional(),
  exclusions_en: z.array(z.string()).optional(),
  prompt_en: z.string().nullable().optional(),
  prompt_edited_manually: z.boolean().optional(),
  notebook_brief_md: z.string().nullable().optional(),
  recommended_ingredients_warning: z.string().nullable().optional(),
  native_music_present: z.boolean().optional(),
  audio_volume: z.number().min(0).max(2).optional(),
  audio_muted: z.boolean().optional(),
  voice_rescue: VoiceRescueSchema.nullable().optional(),
  has_plan_maitre: z.boolean().optional(),
  plan_maitre_rel_path: z.string().nullable().optional(),
  plan_maitre_media_url: z.string().nullable().optional(),
  clip_count: z.number().int().nonnegative().optional(),
  active_clip_count: z.number().int().nonnegative().optional(),
  discarded_clip_count: z.number().int().nonnegative().optional(),
  clip_ids: z.array(z.string()).optional(),
  validated_keyframe_clip_ids: z.array(z.string()).optional(),
  validated_keyframe_clips: z.array(ValidatedKeyframeClipSchema).optional(),
});

export const VoiceStatusSchema = z.enum(["generated", "planned", "muted"]);

export const AudioBadgeModeSchema = z.enum([
  "voice_ready",
  "voice_missing",
  "voice_only_no_lipsync",
  "muted",
]);

export const ResolvedVoiceSourceSchema = z.enum(["bible", "episode", "fallback"]);

export const MusicTakeSchema = z.object({
  id: z.string().min(1),
  version: z.number().int().positive(),
  title: z.string().min(1),
  mood: z.string().default(""),
  sha256: z.string().min(1),
  audio_rel_path: z.string().min(1),
  media_url: z.string(),
  duration_sec: z.number().nonnegative().nullable().optional(),
  target_duration_sec: z.number().nonnegative().nullable().optional(),
  duration_mismatch_warning_fr: z.string().nullable().optional(),
  created_at: z.string().min(1),
});

export const MusicSegmentSchema = z
  .object({
    id: z.string().min(1),
    label: z.string().nullable().optional(),
    title: z.string().nullable().optional(),
    description_fr: z.string().nullable().optional(),
    start_scene: z.string().min(1).optional(),
    end_scene: z.string().min(1).optional(),
    start_scene_id: z.string().min(1),
    end_scene_id: z.string().min(1),
    volume: z.number().min(0).max(100).default(65),
    volume_db: z.number().nullable().optional(),
    prompt_fr: z.string().nullable().optional(),
    prompt_en: z.string().nullable().optional(),
    target_duration_sec: z.number().nonnegative().nullable().optional(),
    actual_duration_sec: z.number().nonnegative().nullable().optional(),
    duration_sec: z.number().nonnegative().nullable().optional(),
    duration_mismatch_warning_fr: z.string().nullable().optional(),
    active_take_index: z.number().int().nonnegative().default(0),
    takes: z.array(MusicTakeSchema).default([]),
  })
  .transform((seg) => ({
    ...seg,
    label: seg.label?.trim() || seg.title?.trim() || seg.id,
    start_scene: seg.start_scene ?? seg.start_scene_id,
    end_scene: seg.end_scene ?? seg.end_scene_id,
    prompt_fr: seg.prompt_fr ?? seg.description_fr ?? "",
    prompt_en: seg.prompt_en ?? "",
  }));

export const SfxScopeSchema = z.enum(["clip", "scene", "multi_scenes"]);

export const SfxCategorySchema = z.enum(["ambiance", "ponctuel"]);

export const EpisodeSfxItemSchema = z.object({
  id: z.string().min(1),
  family: z.string().min(1),
  filename: z.string().nullable(),
  label: z.string().min(1),
  scope: SfxScopeSchema,
  sfx_category: SfxCategorySchema.optional(),
  offset_sec: z.number().nonnegative().optional(),
  clip_id: z.string().nullable(),
  target_clip_id: z.string().nullable(),
  scene_ids: z.array(z.string()),
  start_scene_id: z.string().min(1),
  end_scene_id: z.string().min(1),
  variant_index: z.number().int().nonnegative(),
  volume: z.number().min(0).max(100),
  volume_db: z.number().nullable().optional(),
  removed: z.boolean(),
  audio_rel_path: z.string().nullable(),
  rel_path: z.string().nullable().optional(),
  file_rel_path: z.string().nullable().optional(),
  media_url: z.string().nullable().optional(),
  url: z.string().nullable().optional(),
  source: z.enum(["auto_suggested", "manual"]).or(z.string()).nullable().optional(),
  duration_sec: z.number().nonnegative().nullable().optional(),
});

export const PlanEntreeEnCoursObjectSchema = z.object({
  entite_type: z.string().optional(),
  entite_id: z.string().optional(),
  ref_id: z.string().optional(),
  label: z.string().optional(),
  description_entree_fr: z.string().optional(),
  media_url: z.string().nullable().optional(),
});

type PlanEntreeEnCoursObject = z.infer<typeof PlanEntreeEnCoursObjectSchema>;

export const PlanEntreeEnCoursSchema = z
  .union([PlanEntreeEnCoursObjectSchema, z.string().trim().min(1)])
  .transform((entry): PlanEntreeEnCoursObject => {
    if (typeof entry !== "string") {
      return entry;
    }
    const entiteType = /^REF_AUTRE_/i.test(entry)
      ? "element"
      : /^REF_DECOR_/i.test(entry)
        ? "decor"
        : "personnage";
    return {
      entite_type: entiteType,
      entite_id: entry,
      ref_id: entry,
    };
  });

export const FlowAttachmentItemSchema = z.object({
  index: z.number().int().positive(),
  kind: z.string().min(1),
  id: z.string().default(""),
  label: z.string().min(1),
  media_url: z.string().nullable().optional(),
});

export const FlowModeSchema = z.enum(["frames_to_video", "ingredients_to_video"]);

export const FlowPromptLintCodeSchema = z.enum([
  "UNCHECKED_ENTITY",
  "PREFER_LAST_FRAME_LINK",
  "SINGLE_KEYFRAME_RECOMMENDED",
  "HOLLOW_ADJECTIVES",
  "CAMERA_ACTION_CONFLICT",
  "ACTION_DENSITY_HIGH",
]);

export const FlowPromptLintWarningSchema = z.object({
  code: FlowPromptLintCodeSchema,
  severity: z.enum(["warning", "info"]).default("warning"),
  message_fr: z.string().min(1),
});

export const ContinuityScopeItemSchema = z.enum([
  "projet",
  "episode",
  "scene",
  "triplet_n_minus_1_n_n_plus_1",
]);

export const FlowContinuityContextSchema = z
  .object({
    scope: z.array(ContinuityScopeItemSchema).default([]),
    projet: z.record(z.string(), z.unknown()).optional(),
    episode: z.record(z.string(), z.unknown()).optional(),
    scene: z.record(z.string(), z.unknown()).optional(),
    triplet: z.record(z.string(), z.unknown()).optional(),
    camera_grammar: z.record(z.string(), z.unknown()).optional(),
    emotion_translation: z.record(z.string(), z.unknown()).optional(),
    raccord_priority: z.string().optional(),
    requires_persistence: z.boolean().optional(),
  })
  .loose();

export const UsedKeyframeInputSchema = z.object({
  index: z.number().int().positive().optional(),
  kind: z.string().min(1),
  id: z.string().optional(),
  label: z.string().min(1),
  media_url: z.string().nullable().optional(),
});

export const EpisodePlanSchema = z.object({
  index_1based: z.number().int().positive(),
  index_c: z.string().regex(/^C\d{3,}[A-Z]?$/),
  clip_code: z.string().regex(/^C\d{3,}[A-Z]?$/),
  plan_id: z.string().min(1),
  source_external_id: z.string().nullable().optional(),
  scene_id: z.string().min(1),
  acte: z.number().int().positive(),
  titre: z.string().nullable().optional(),
  statut_sync: z.string().min(1),
  is_cut: z.boolean(),
  niveau_fabrication: z.enum(["ANIMATION_FLOW", "LIPSYNC_LOCAL", "KEN_BURNS_2D"]),
  cadrage_lip_sync: z.string().nullable(),
  face_side: z.string().nullable(),
  audio_natif_volume: z.number().min(0).max(1).default(0),
  has_audio: z.boolean().default(false),
  duree_estimee_sec: z.number().positive(),
  duree_cible_sec: z.number().positive().nullable().optional(),
  duree_rush_reelle_sec: z.number().nonnegative().nullable(),
  trim_start_sec: z.number().nonnegative().nullable().optional(),
  trim_end_sec: z.number().nonnegative().nullable().optional(),
  duree_audio_reelle_sec: z.number().nonnegative().nullable(),
  duree_audio_sec: z.number().nonnegative().nullable().optional(),
  voice_offset_sec: z.number().nonnegative().optional(),
  palier_flow_sec: z.number().int().nullable(),
  description_visuelle: z.string(),
  description_fr: z.string().optional(),
  prompt_visuel_fr: z.string().nullable().optional(),
  prompt_image_en: z.string().nullable().optional(),
  prompt_video_en: z.string().nullable().optional(),
  camera: z.string().nullable().optional(),
  type_plan: z.string().nullable().optional(),
  actions_personnages: z.string().nullable().optional(),
  humeur: z.string().nullable().optional(),
  personnages_presents: z.array(z.string()).default([]),
  variantes_personnages: z.array(z.string()).optional().default([]),
  variantes_etat_ids: z.array(z.string()).optional().default([]),
  entrees_en_cours_de_plan: z.array(PlanEntreeEnCoursSchema).optional().default([]),
  raccord_plan_precedent: z.string().nullable().optional(),
  camera_movement_id: z.string().nullable().optional(),
  raccord_scene_mode: RaccordSceneModeSchema.nullable().optional(),
  include_keyframe_in_scene_prompt: z.boolean().optional(),
  visage_locuteur_degage: z.boolean().nullable().optional(),
  est_plan_maitre: z.boolean().optional(),
  personnage: z.string().nullable().optional(),
  decor_id: z.string().nullable().optional(),
  elements_presents: z.array(z.string()).optional(),
  flow_extra_reference_ids: z.array(z.string()).optional().default([]),
  flow_extra_inspiration_ids: z.array(z.string()).optional().default([]),
  use_next_clip_end_frame: z.boolean().optional(),
  dialogue: z.string().default(""),
  emotion_vocale: z.string().nullable().optional(),
  voix_off: z.string().nullable(),
  dialogues: z.array(DialogueEntrySchema),
  bruitages_sfx: z.string().nullable().optional(),
  continuite_sfx: z.string().nullable().optional(),
  intention_musicale: z.string().nullable().optional(),
  transition_montage: TransitionMontageHSchema.optional(),
  chevauchement_sonore: ChevauchementSonoreHSchema.optional(),
  audio_lead_in_sec: z.number().nonnegative().nullable().optional(),
  respiration: RespirationHSchema.optional(),
  accent_musical: AccentMusicalHSchema.optional(),
  voice_fit: VoiceFitSchema.optional(),
  has_keyframe: z.boolean(),
  keyframe_rel_path: z.string().nullable(),
  keyframe_media_url: z.string().nullable(),
  keyframe_validated: z.boolean().optional(),
  validated_keyframe_version_id: z.union([z.string(), z.number().int().nonnegative()]).nullable().optional(),
  active_keyframe_version_id: z.union([z.string(), z.number().int().nonnegative()]).nullable().optional(),
  active_keyframe_index: z.number().int().nonnegative().optional(),
  has_end_keyframe: z.boolean().optional(),
  end_keyframe_rel_path: z.string().nullable().optional(),
  end_keyframe_media_url: z.string().nullable().optional(),
  end_keyframe_validated: z.boolean().optional(),
  validated_end_keyframe_version_id: z.union([z.string(), z.number().int().nonnegative()]).nullable().optional(),
  active_end_keyframe_version_id: z.union([z.string(), z.number().int().nonnegative()]).nullable().optional(),
  active_end_keyframe_index: z.number().int().nonnegative().optional(),
  end_keyframe_versions: ClipVersionSlotSchema.optional(),
  can_lipsync: z.boolean().optional(),
  lipsync_disabled_reason_fr: z.string().nullable().optional(),
  can_extract_last_frame: z.boolean().optional(),
  last_frame_disabled_reason_fr: z.string().nullable().optional(),
  has_flow_rush: z.boolean(),
  flow_rush_rel_path: z.string().nullable(),
  flow_rush_media_url: z.string().nullable(),
  video_source_url: z.string().nullable().optional(),
  stale_rush: z.boolean(),
  stale_lipsync: z.boolean().default(false),
  lipsync_required: z.boolean(),
  has_lipsync: z.boolean(),
  lipsync_rel_path: z.string().nullable(),
  lipsync_media_url: z.string().nullable(),
  lipsync_url: z.string().nullable().optional(),
  has_before_after: z.boolean().default(false),
  lipsync_qc_png_rel_path: z.string().nullable(),
  lipsync_qc_verdict: z.string().nullable(),
  qc_blocker_reason_fr: z.string().nullable().optional(),
  audio_rel_paths: z.array(z.string()),
  voice_url: z.string().nullable().optional(),
  voice_status: VoiceStatusSchema.optional(),
  audio_badge_mode: AudioBadgeModeSchema.optional(),
  resolved_voice_name: z.string().nullable().optional(),
  resolved_voice_source: ResolvedVoiceSourceSchema.optional(),
  resolved_speaker_label: z.string().nullable().optional(),
  sfx_rel_path: z.string().nullable(),
  fabrication_override: DefaultFabricationModeSchema.nullable().optional(),
  effective_fabrication_mode: DefaultFabricationModeSchema.optional(),
  versions: ClipVersionsBundleSchema.optional(),
});

export const QcLipsyncDiagnosticSchema = z
  .object({
    plan_id: z.string().min(1).optional(),
    verdict: z.string().min(1).optional(),
  })
  .loose();

export const VideoReadinessSchema = z.object({
  active_clips: z.number().int().nonnegative(),
  ready_clips: z.number().int().nonnegative(),
  missing_rushes: z.number().int().nonnegative(),
  stale_rushes: z.number().int().nonnegative(),
  missing_lipsync: z.number().int().nonnegative(),
  stale_lipsync: z.number().int().nonnegative(),
  eligible_lipsync_count: z.number().int().nonnegative().optional(),
  ready_for_assembly: z.boolean(),
});

export const MergedVoiceCastingEntrySchema = z.object({
  character_key: z.string().min(1).optional(),
  speaker: z.string().min(1),
  label: z.string().optional(),
  voice_name: z.string().nullable().optional(),
  voice_id: z.string().nullable().optional(),
  nom_voix: z.string().nullable().optional(),
  genre: z.string().nullable().optional(),
  langue: z.string().optional(),
  moteur: z.string().optional(),
  profil: z.string().optional(),
  style_defaut: z.string().optional(),
  voice_prompt_en: z.string().nullable().optional(),
  provenance: z.enum(["bible", "episode", "fallback"]),
  editable: z.boolean().optional(),
});

export const UpdateEpisodeVoiceCastingResponseSchema = z.object({
  updated: z.boolean(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  character_key: z.string().min(1),
  voice_name: z.string().min(1),
  merged_voice_casting: z.array(MergedVoiceCastingEntrySchema),
});

export const EpisodeDetailResponseSchema = z.object({
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  episode_dir: z.string().nullable(),
  bible_exists: z.boolean().optional(),
  default_ratio: z.string().min(1).optional(),
  duree_totale_cible_sec: z.number().positive().nullable().optional(),
  merged_voice_casting: z.array(MergedVoiceCastingEntrySchema).optional(),
  available_voices: z.array(MergedVoiceCastingEntrySchema).optional(),
  source_external_id: z.string().nullable().optional(),
  episode_number: z.number().int().positive().nullable().optional(),
  title: z.string().min(1),
  episode_status: EpisodeStatusSchema,
  local_media_missing: z.boolean(),
  has_bible_draft_dir: z.boolean(),
  is_legacy_without_bible_draft: z.boolean(),
  parent_episode_id: z.string().nullable().default(null),
  trial_label: z.string().nullable().default(null),
  ratio_image: z.string().min(1),
  mode_generation_video: z.string().min(1),
  default_fabrication_mode: DefaultFabricationModeSchema.nullable().optional(),
  project_default_fabrication_mode: DefaultFabricationModeSchema.nullable().optional(),
  cartons: CartonsConfigSchema.nullable().optional(),
  intention_montage_fr: z.string().optional(),
  can_undo_montage_plan: z.boolean().optional(),
  montage_plan_warnings: z.array(z.string()).optional(),
  can_assemble_final: z.boolean(),
  assembly_blockers_fr: z.array(z.string()).optional(),
  missing_lipsync_plan_ids: z.array(z.string()),
  stale_lipsync_plan_ids: z.array(z.string()).default([]),
  eligible_lipsync_count: z.number().int().nonnegative().optional(),
  video_readiness: VideoReadinessSchema,
  final_video_rel_path: z.string().nullable(),
  final_video_versions: z.array(FinalVideoVersionSchema),
  preview_video_rel_path: z.string().nullable(),
  qc_lipsync_diagnostics: z.array(QcLipsyncDiagnosticSchema),
  qc_lipsync_is_blocking: z.boolean(),
  docs_present: z.record(z.string(), z.boolean()),
  reference_images: z.array(z.string()),
  music_takes: z.array(z.string()),
  music_segments: z.array(MusicSegmentSchema).default([]),
  sfx_items: z.array(EpisodeSfxItemSchema).default([]),
  scenes: z.array(EpisodeSceneSchema).default([]),
  discarded_clips: z.array(EpisodePlanSchema).default([]),
  contact_sheets: z.array(z.string()),
  plans: z.array(EpisodePlanSchema),
  story_documents: z.record(z.string(), z.lazy(() => StoryDocumentEntrySchema)).optional(),
  references: z.array(z.lazy(() => EpisodeReferenceSchema)).optional(),
  casting_voix: z.record(z.string(), z.unknown()).optional(),
});

export const BibleEntitySchema = z.object({
  id: z.string().min(1),
  rel_path: z.string().min(1),
  content: z.string().nullable().optional(),
  ref_id: z.string().nullable().optional(),
  image_rel_path: z.string().nullable().optional(),
  media_url: z.string().nullable().optional(),
});

export const BibleElementSchema = z.object({
  id: z.string().min(1),
  rel_path: z.string().nullable().optional(),
  content: z.string().nullable().optional(),
  ref_id: z.string().nullable().optional(),
  image_rel_path: z.string().nullable().optional(),
  media_url: z.string().nullable().optional(),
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
      content: z.string().nullable().optional(),
    }),
  ),
  characters: z.array(BibleEntitySchema),
  locations: z.array(BibleEntitySchema),
  elements: z.array(BibleElementSchema).default([]),
  visual_refs: z.object({
    personnages: z.array(z.string()),
    decors: z.array(z.string()),
    elements: z.array(z.string()).default([]),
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

export const JobMetadataSchema = z
  .object({
    progress_pct: z.number().min(0).max(100).nullable().optional(),
    stage_label: z.string().nullable().optional(),
    sub_progress_pct: z.number().min(0).max(100).nullable().optional(),
    sub_stage_label: z.string().nullable().optional(),
  })
  .loose();

export const JobSchema = z.object({
  job_id: z.string().min(1),
  action: z.string().min(1),
  kind: z.string().min(1).optional(),
  status: JobStatusSchema,
  resumable: z.boolean(),
  cancellable: z.boolean(),
  exit_code: z.number().int().nullable(),
  created_at: z.string().nullable(),
  started_at: z.string().nullable(),
  updated_at: z.string().nullable().optional(),
  finished_at: z.string().nullable(),
  lines: z.array(z.string()),
  next_line: z.number().int().nonnegative(),
  result: z.unknown().nullable(),
  error: z.string().nullable(),
  summary_fr: z.string().nullable().optional(),
  metadata: JobMetadataSchema,
});

export const JobsListResponseSchema = z.object({
  jobs: z.array(JobSchema),
});

export const GenerateMissingVoicesResponseSchema = z.object({
  started: z.boolean(),
  job: JobSchema,
  total_missing: z.number().int().nonnegative(),
  skipped_count: z.number().int().nonnegative(),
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
  draft_universes: z.lazy(() => DraftUniversesContractSchema),
  episode_imports: z.lazy(() => EpisodeImportsContractSchema),
  compile_fr_en: z.lazy(() => CompileFrToEnResponseSchema),
  references: z.lazy(() => ReferencesContractSchema),
  voice_test: z.lazy(() => VoiceTestResponseSchema),
  snapshot_export: z.lazy(() => SnapshotExportResponseSchema),
  sfx_library: z.lazy(() => SfxLibraryContractSchema),
  waveform: z.lazy(() => WaveformResponseSchema),
  montage_clip_mutation: z.lazy(() => MontageClipMutationContractSchema),
  music_segments: z.lazy(() => MusicSegmentsContractSchema),
  sfx_items: z.lazy(() => SfxItemsContractSchema),
  episode_duplicate: z.lazy(() => EpisodeDuplicateResponseSchema),
  flow_inbox: z.lazy(() => FlowInboxResponseSchema),
  flow_card: z.lazy(() => FlowCardResponseSchema),
  clip_video_import: z.lazy(() => ImportClipRushResponseSchema),
  video_job: z.lazy(() => VideoJobSchema),
  film_state: z.lazy(() => FilmStateResponseSchema),
  render_final_409: z.lazy(() => RenderFinal409ErrorSchema),
  closure_state: z.lazy(() => ClosureStateResponseSchema),
  closure_result: z.lazy(() => CloseWithBibleResponseSchema),
  cleanup_result: z.lazy(() => CleanupTempResponseSchema),
  clip_video_trim: z.lazy(() => ClipVideoTrimResponseSchema),
  image_retouch: z.lazy(() => ImageRetouchResponseSchema),
  scene_keyframes_batch: z.lazy(() => SceneKeyframesBatchContractSchema),
  lot2a_v12: z.lazy(() => Lot2aV12ContractSchema).optional(),
  lot3a_v12: z.lazy(() => Lot3aV12ContractSchema).optional(),
  lot4a_v12: z.lazy(() => Lot4aV12ContractSchema).optional(),
  lot5a_v121: z.lazy(() => Lot5aV121ContractSchema).optional(),
  lot1a_v13: z.lazy(() => Lot1aV13ContractSchema).optional(),
  lot2a_v13: z.lazy(() => Lot2aV13ContractSchema).optional(),
  lot3a_v13: z.lazy(() => Lot3aV13ContractSchema).optional(),
  lot4a_v13: z.lazy(() => Lot4aV13ContractSchema).optional(),
  v131_import_endframe: z.lazy(() => V131ImportEndframeContractSchema).optional(),
  v14_scene_complete: z.lazy(() => V14SceneCompleteContractSchema).optional(),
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
  source_external_id: z.string().nullable().optional(),
  scene_id: z.string().min(1),
  acte: z.number().int().positive(),
  titre: z.string().nullable().optional(),
  statut_sync: z.string().min(1),
  is_cut: z.boolean(),
  niveau_fabrication: z
    .enum(["ANIMATION_FLOW", "LIPSYNC_LOCAL", "KEN_BURNS_2D"])
    .default("ANIMATION_FLOW"),
  cadrage_lip_sync: z.string().nullable(),
  face_side: z.string().nullable(),
  audio_natif_volume: z.number().min(0).max(1).optional(),
  has_audio: z.boolean().optional(),
  palier_flow_sec: z.number().int().nullable(),
  duree_estimee_sec: z.number().positive(),
  duree_cible_sec: z.number().positive().nullable().optional(),
  duree_rush_reelle_sec: z.number().nonnegative().nullable(),
  trim_start_sec: z.number().nonnegative().nullable().optional(),
  trim_end_sec: z.number().nonnegative().nullable().optional(),
  duree_audio_reelle_sec: z.number().nonnegative().nullable(),
  duree_audio_sec: z.number().nonnegative().nullable().optional(),
  voice_offset_sec: z.number().nonnegative().optional(),
  description_visuelle: z.string(),
  description_fr: z.string().optional(),
  prompt_visuel_fr: z.string().nullable().optional(),
  prompt_image_en: z.string().nullable().optional(),
  prompt_video_en: z.string().nullable().optional(),
  camera: z.string().nullable().optional(),
  type_plan: z.string().nullable().optional(),
  actions_personnages: z.string().nullable().optional(),
  humeur: z.string().nullable().optional(),
  personnages_presents: z.array(z.string()).optional(),
  variantes_personnages: z.array(z.string()).optional().default([]),
  variantes_etat_ids: z.array(z.string()).optional(),
  entrees_en_cours_de_plan: z.array(PlanEntreeEnCoursSchema).optional(),
  raccord_plan_precedent: z.string().nullable().optional(),
  visage_locuteur_degage: z.boolean().nullable().optional(),
  est_plan_maitre: z.boolean().optional(),
  personnage: z.string().nullable().optional(),
  decor_id: z.string().nullable().optional(),
  elements_presents: z.array(z.string()).optional(),
  flow_extra_reference_ids: z.array(z.string()).optional(),
  flow_extra_inspiration_ids: z.array(z.string()).optional(),
  dialogue: z.string().optional(),
  emotion_vocale: z.string().nullable().optional(),
  voix_off: z.string().nullable(),
  dialogues: z.array(DialogueEntrySchema),
  bruitages_sfx: z.string().nullable().optional(),
  continuite_sfx: z.string().nullable().optional(),
  intention_musicale: z.string().nullable().optional(),
  transition_montage: TransitionMontageHSchema.optional(),
  chevauchement_sonore: ChevauchementSonoreHSchema.optional(),
  audio_lead_in_sec: z.number().nonnegative().nullable().optional(),
  respiration: RespirationHSchema.optional(),
  accent_musical: AccentMusicalHSchema.optional(),
  voice_fit: VoiceFitSchema.optional(),
  keyframe_rel_path: z.string().nullable(),
  keyframe_media_url: z.string().nullable().optional(),
  has_keyframe: z.boolean(),
  keyframe_validated: z.boolean().optional(),
  validated_keyframe_version_id: z.union([z.string(), z.number().int().nonnegative()]).nullable().optional(),
  active_keyframe_version_id: z.union([z.string(), z.number().int().nonnegative()]).nullable().optional(),
  active_keyframe_index: z.number().int().nonnegative().optional(),
  has_end_keyframe: z.boolean().optional(),
  end_keyframe_rel_path: z.string().nullable().optional(),
  end_keyframe_media_url: z.string().nullable().optional(),
  end_keyframe_validated: z.boolean().optional(),
  validated_end_keyframe_version_id: z.union([z.string(), z.number().int().nonnegative()]).nullable().optional(),
  active_end_keyframe_version_id: z.union([z.string(), z.number().int().nonnegative()]).nullable().optional(),
  active_end_keyframe_index: z.number().int().nonnegative().optional(),
  end_keyframe_versions: ClipVersionSlotSchema.optional(),
  can_lipsync: z.boolean().optional(),
  lipsync_disabled_reason_fr: z.string().nullable().optional(),
  can_extract_last_frame: z.boolean().optional(),
  last_frame_disabled_reason_fr: z.string().nullable().optional(),
  flow_rush_rel_path: z.string().nullable(),
  flow_rush_media_url: z.string().nullable().optional(),
  video_source_url: z.string().nullable().optional(),
  has_flow_rush: z.boolean(),
  stale_rush: z.boolean(),
  stale_lipsync: z.boolean().optional(),
  lipsync_required: z.boolean(),
  lipsync_rel_path: z.string().nullable(),
  lipsync_media_url: z.string().nullable().optional(),
  lipsync_url: z.string().nullable().optional(),
  has_lipsync: z.boolean(),
  has_before_after: z.boolean().optional(),
  lipsync_qc_png_rel_path: z.string().nullable(),
  lipsync_qc_verdict: z.string().nullable(),
  qc_blocker_reason_fr: z.string().nullable().optional(),
  audio_rel_paths: z.array(z.string()),
  voice_url: z.string().nullable().optional(),
  voice_status: VoiceStatusSchema.optional(),
  audio_badge_mode: AudioBadgeModeSchema.optional(),
  resolved_voice_name: z.string().nullable().optional(),
  resolved_voice_source: ResolvedVoiceSourceSchema.optional(),
  resolved_speaker_label: z.string().nullable().optional(),
  sfx_rel_path: z.string().nullable(),
  fabrication_override: DefaultFabricationModeSchema.nullable().optional(),
  effective_fabrication_mode: DefaultFabricationModeSchema.optional(),
  versions: ClipVersionsBundleSchema.optional(),
});

export const VideoSnapshotEpisodeSchema = z.object({
  episode_id: z.string().min(1),
  episode_dir: z.string().nullable(),
  episode_code: z.string().nullable().optional(),
  source_external_id: z.string().nullable().optional(),
  episode_number: z.number().int().positive().nullable().optional(),
  created_date: z.string().nullable().optional(),
  title: z.string().min(1),
  current_phase: z.string().min(1).optional(),
  is_ready_to_produce: z.boolean().default(false),
  has_bible_draft_dir: z.boolean(),
  is_legacy_without_bible_draft: z.boolean(),
  episode_status: EpisodeStatusSchema.default("En cours"),
  local_media_missing: z.boolean().default(false),
  trial_of: z.string().nullable().optional(),
  parent_episode_id: z.string().nullable().optional(),
  trial_label: z.string().nullable().optional(),
  ratio_image: z.string().default("9:16"),
  mode_generation_video: z.string().default("MODE_ECONOMIE_PRO"),
  intention_montage_fr: z.string().optional(),
  can_undo_montage_plan: z.boolean().optional(),
  montage_plan_warnings: z.array(z.string()).optional(),
  call_counters: CallCountersSchema.optional(),
  docs_present: z.record(z.string(), z.boolean()).default({}),
  mirror_paths: z.record(z.string(), z.string()).default({}),
  reference_images: z.array(z.string()).default([]),
  music_takes: z.array(z.string()).default([]),
  plan_count: z.number().int().nonnegative().optional(),
  plans_count: z.number().int().nonnegative().optional(),
  final_video_count: z.number().int().nonnegative().optional(),
  latest_final_rel_path: z.string().nullable().optional(),
  final_video_rel_path: z.string().nullable(),
  final_video_versions: z.array(FinalVideoVersionSchema).default([]),
  preview_video_rel_path: z.string().nullable().default(null),
  can_assemble_final: z.boolean(),
  assembly_blockers_fr: z.array(z.string()).optional(),
  missing_lipsync_plan_ids: z.array(z.string()).default([]),
  stale_lipsync_plan_ids: z.array(z.string()).optional(),
  video_readiness: VideoReadinessSchema.nullable().optional(),
  qc_lipsync_diagnostics: z.array(QcLipsyncDiagnosticSchema).optional(),
  qc_lipsync_is_blocking: z.boolean().optional(),
  music_segments: z.array(MusicSegmentSchema).optional(),
  sfx_items: z.array(EpisodeSfxItemSchema).optional(),
  scenes: z.array(EpisodeSceneSchema).optional(),
  discarded_clips: z.array(VideoSnapshotPlanSchema).optional(),
  contact_sheets: z.array(z.string()).optional(),
  story_documents: z.record(z.string(), z.lazy(() => StoryDocumentEntrySchema)).nullable().optional(),
  references: z.array(z.lazy(() => EpisodeReferenceSchema)).optional(),
  film_state: z.lazy(() => FilmStateResponseSchema).nullable().optional(),
  plans: z.array(VideoSnapshotPlanSchema).default([]),
});

export const BibleVisualRefItemSchema = z.object({
  ref_id: z.string().min(1),
  label: z.string().min(1),
  category: z.enum(["personnage", "decor", "element"]),
  source: z.enum(["bible", "episode"]).default("bible"),
  rel_path: z.string().nullable().optional(),
  mirror_rel_path: z.string().nullable().optional(),
  variants: z.array(z.string()).default([]),
});

export const VideoSnapshotBibleSummarySchema = z.object({
  schema: z
    .object({
      schema_version: z.string().nullable(),
      universe_name: z.string().nullable(),
      mode: z.string().nullable(),
    })
    .nullable(),
  characters_count: z.number().int().nonnegative(),
  locations_count: z.number().int().nonnegative(),
  elements_count: z.number().int().nonnegative().default(0),
  casting_keys: z.array(z.string()),
  mirror_sync: MirrorSyncSchema,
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
  visual_refs: z
    .object({
      personnages: z.array(BibleVisualRefItemSchema).default([]),
      decors: z.array(BibleVisualRefItemSchema).default([]),
      elements: z.array(BibleVisualRefItemSchema).default([]),
    })
    .optional(),
  elements: z.array(BibleVisualRefItemSchema).default([]).optional(),
  bible_summary: VideoSnapshotBibleSummarySchema.optional(),
  bible: BibleSummaryResponseSchema.nullable().optional(),
  episodes: z.array(VideoSnapshotEpisodeSchema),
});

export const VideoSnapshotSchema = z.object({
  schema_version: z.string().min(1),
  generated_at: z.string().min(1),
  companion_version: z.string().min(1),
  defaults: z.record(z.string(), z.unknown()).optional(),
  active_locks_accessible: z.boolean().optional(),
  projects: z.array(VideoSnapshotProjectSchema),
});

export const VersionedAssetEntrySchema = z.object({
  version: z.number().int().positive(),
  version_id: z.string().optional(),
  label: z.string().nullable().optional(),
  filename: z.string().min(1),
  rel_path: z.string().min(1),
  sha256: z.string().min(1),
  size_bytes: z.number().int().nonnegative(),
  created_at: z.string().min(1),
  metadata: z.record(z.string(), z.unknown()),
  media_url: z.string().min(1).optional(),
  source: z.enum(["bible", "episode"]).optional(),
  is_bible_canonical: z.boolean().optional(),
  is_validated: z.boolean().optional(),
});

export const DraftMoodboardSchema = z.object({
  active_version: z.number().int().nonnegative(),
  active_index: z.number().int().nonnegative(),
  total_versions: z.number().int().nonnegative(),
  active_media_url: z.string().nullable(),
  versions: z.array(VersionedAssetEntrySchema),
});

export const DraftConcreteImpactSchema = z.object({
  tone_and_ambiance: z.string(),
  imperative_rules_count: z.number().int().nonnegative(),
  imperative_rules: z.array(z.string()),
  synopsis_summary: z.string(),
});

export const DraftUniverseSchema = z.object({
  project_id: z.string().min(1),
  slug: z.string().min(1),
  display_name: z.string().min(1),
  synopsis: z.string(),
  rules: z.array(z.string()),
  visual_style: z.string(),
  default_ratio: z.string().min(1),
  mode: z.string().min(1),
  mode_univers: z.enum(["simplifie", "detaille"]),
  universe_mode: z.enum(["express", "approfondi"]),
  status: z.string().min(1),
  validated: z.boolean(),
  validated_project_id: z.string().nullable(),
  created_at: z.string().nullable(),
  updated_at: z.string().nullable(),
  draft_dir: z.string().min(1),
  moodboard: DraftMoodboardSchema,
  concrete_impact: DraftConcreteImpactSchema,
});

export const DraftUniversesListResponseSchema = z.object({
  drafts: z.array(DraftUniverseSchema),
});

export const DeleteDraftUniverseResponseSchema = z.object({
  deleted: z.boolean(),
  slug: z.string().min(1),
});

export const DraftMoodboardGenerateResponseSchema = z.object({
  slug: z.string().min(1),
  version_created: z.number().int().positive(),
  sha256: z.string().min(1),
  active_version: z.number().int().positive(),
  active_index: z.number().int().nonnegative(),
  total_versions: z.number().int().positive(),
  entry: VersionedAssetEntrySchema,
  draft: DraftUniverseSchema,
});

export const ValidatedDraftProjectSchema = z.object({
  project_id: z.string().min(1),
  display_name: z.string().min(1),
  mode: z.string().min(1),
  universe_mode: z.enum(["express", "approfondi"]),
  mode_univers: z.enum(["simplifie", "detaille"]),
  archived: z.boolean(),
  bible_root: z.string().min(1),
  staging_bible_root: z.string().min(1),
  episode_imports_dir: z.string().nullable(),
  work_media_root: z.string().min(1),
  drive_mirror_root: z.string().min(1),
  default_ratio: z.string().min(1),
});

export const ValidateDraftUniverseResponseSchema = z.object({
  validated: z.boolean(),
  project: ValidatedDraftProjectSchema,
  staging_lot_path: z.string().min(1),
  bible_payload_dir: z.string().min(1),
  work_media_root: z.string().min(1),
  drive_mirror_root: z.string().min(1),
  relay_prompt: z.string().min(1),
});

export const DraftUniversesContractSchema = z.object({
  created: DraftUniverseSchema,
  updated: DraftUniverseSchema,
  moodboard: DraftMoodboardGenerateResponseSchema,
  validated: ValidateDraftUniverseResponseSchema,
  list: z.array(DraftUniverseSchema),
});

export const EpisodeImportDraftTargetSchema = z.object({
  entity_id: z.string().min(1),
  nom: z.string().min(1),
  category: z.enum(["personnage", "decor", "element"]),
  ref_id: z.string().min(1),
  source_rel_path: z.string().min(1),
  target_dir: z.string().min(1),
  target_filename: z.string().min(1),
  target_rel_path: z.string().min(1),
});

export const EpisodeImportFileItemSchema = z.object({
  filename: z.string().min(1),
  rel_path: z.string().min(1),
  valid: z.boolean(),
  validation_error: z.string().nullable(),
  external_id: z.string().nullable(),
  numero: z.number().int().positive().nullable(),
  titre: z.string().min(1),
  exported_at: z.string().nullable(),
  duree_cible_sec: z.number().positive().nullable(),
  ratio_indicatif: z.string().nullable(),
  ratio_mismatch_warning: z.string().nullable(),
  warnings: z.array(z.string()),
  already_imported: z.boolean(),
  conflict_reason: z.string().nullable(),
  scenes_count: z.number().int().nonnegative(),
  plans_count: z.number().int().nonnegative(),
  manual_draft_targets: z.array(EpisodeImportDraftTargetSchema),
});

export const EpisodeImportsListResponseSchema = z.object({
  project_id: z.string().min(1),
  configured: z.boolean(),
  available: z.boolean(),
  files: z.array(EpisodeImportFileItemSchema),
  imports: z.array(EpisodeImportFileItemSchema),
});

export const EpisodeImportPreviewSummarySchema = z.object({
  scenes_count: z.number().int().nonnegative(),
  plans_count: z.number().int().nonnegative(),
  music_segments_count: z.number().int().nonnegative(),
  personnages_count: z.number().int().nonnegative(),
  lieux_count: z.number().int().nonnegative(),
  elements_count: z.number().int().nonnegative(),
  inspirations_count: z.number().int().nonnegative().optional(),
});

export const EpisodeImportPreviewResponseSchema = z.object({
  dry_run: z.literal(true),
  valid: z.boolean(),
  mode: z.enum(["auto", "manual"]),
  project_id: z.string().min(1),
  filename: z.string().nullable(),
  source_external_id: z.string().min(1),
  numero: z.number().int().positive(),
  titre: z.string().min(1),
  ratio_image: z.string().min(1),
  ratio_indicatif: z.string().min(1),
  ratio_warning: z.string().nullable(),
  warnings: z.array(z.string()).optional(),
  already_imported: z.boolean(),
  conflict_kind: z.string().nullable(),
  conflict_reason: z.string().nullable(),
  manual_draft_instructions: z.array(EpisodeImportDraftTargetSchema),
  summary: EpisodeImportPreviewSummarySchema,
});

export const EpisodeImportExecutedSummarySchema = z.object({
  scenes_count: z.number().int().nonnegative(),
  plans_count: z.number().int().nonnegative(),
  music_segments_count: z.number().int().nonnegative(),
  sfx_suggested_count: z.number().int().nonnegative().optional(),
  inspirations_count: z.number().int().nonnegative().optional(),
});

export const EpisodeImportExecutedResponseSchema = z.object({
  imported: z.literal(true),
  mode: z.enum(["auto", "manual"]),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  episode_dir: z.string().min(1),
  source_external_id: z.string().min(1),
  numero: z.number().int().positive(),
  ratio_image: z.string().min(1),
  ratio_warning: z.string().nullable(),
  warnings: z.array(z.string()).optional(),
  manual_draft_instructions: z.array(EpisodeImportDraftTargetSchema),
  copied_draft_files: z.array(z.string()),
  imported_inspirations: z.array(z.record(z.string(), z.unknown())).optional(),
  summary: EpisodeImportExecutedSummarySchema,
  lock: ProjectLockEntrySchema,
});

export const EpisodeImportsContractSchema = z.object({
  list: EpisodeImportsListResponseSchema,
  preview: EpisodeImportPreviewResponseSchema,
  imported: EpisodeImportExecutedResponseSchema,
});

export const CompileFrToEnResponseSchema = z.object({
  prompt_en: z.string().min(1),
  text_fr: z.string(),
  style_context: z.string(),
  target: z.string().min(1),
  provider: z.string().min(1),
  model: z.string().min(1),
  mock_ai: z.boolean(),
  used_fallback: z.boolean().optional(),
  warning: z.string().nullable().optional(),
});

export const EpisodeReferenceSchema = z.object({
  ref_id: z.string().min(1),
  ref_type: z.enum(["PERSO", "DECOR", "AUTRE"]),
  nom_lisible: z.string().optional(),
  category: z.enum(["personnage", "decor", "element"]).optional(),
  description_fr: z.string().optional(),
  sheet_mode: SheetModeSchema.optional(),
  inspiration_ids: z.array(z.string()).optional(),
  extra_reference_ids: z.array(z.string()).optional(),
  status: z.enum(["to_generate", "ready"]).optional(),
  is_missing: z.boolean().optional(),
  rel_path: z.string().nullable(),
  media_url: z.string().nullable(),
  source: z.union([z.literal("bible"), z.literal("episode"), z.string()]).optional(),
  has_bible_canonical: z.boolean().optional(),
  active_is_bible_canonical: z.boolean().optional(),
  validated: z.boolean().default(false),
  validated_version_id: z.string().nullable().optional(),
  active_version: z.number().int().nonnegative(),
  active_version_id: z.string().nullable().optional(),
  active_index: z.number().int().nonnegative(),
  total_versions: z.number().int().nonnegative(),
  sha256: z.string().nullable(),
  versions: z.array(VersionedAssetEntrySchema),
});

export const InspirationImageItemSchema = z.object({
  id: z.string().min(1),
  filename: z.string().min(1),
  role: z.string().min(1),
  note_fr: z.string(),
  entity_refs: z.array(z.string()),
  source: z.enum(["import", "upload"]),
  sha256: z.string().optional(),
  rel_path: z.string().optional(),
  media_url: z.string(),
  exists: z.boolean().optional(),
});

export const EpisodeInspirationsListResponseSchema = z.object({
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  items: z.array(InspirationImageItemSchema),
});

export const AddEpisodeInspirationResponseSchema = z.object({
  added: z.boolean(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  item: InspirationImageItemSchema,
});

export const DeleteEpisodeInspirationResponseSchema = z.object({
  deleted: z.boolean(),
  id: z.string().min(1),
  recycled_paths: z.array(z.string()),
});

export const EpisodeReferencesListResponseSchema = z.object({
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  references: z.array(EpisodeReferenceSchema),
});

export const GenerateEpisodeReferenceResponseSchema = z.object({
  generated: z.boolean(),
  version_created: z.number().int().positive(),
  sha256: z.string().min(1),
  reference: EpisodeReferenceSchema,
});

export const PatchEpisodeReferenceResponseSchema = z.object({
  updated: z.boolean(),
  reference: EpisodeReferenceSchema,
});

export const DeleteEpisodeReferenceResponseSchema = z.object({
  deleted: z.boolean(),
  ref_id: z.string().min(1),
  version_index: z.number().int().nonnegative().nullable().optional(),
  recycled_paths: z.array(z.string()),
  remaining_variants: z.array(z.string()),
  reference: EpisodeReferenceSchema.nullable().optional(),
});

export const ValidateEpisodeReferenceResponseSchema = z.object({
  updated: z.boolean(),
  validated: z.boolean(),
  validated_version_id: z.string().nullable().optional(),
  reference: EpisodeReferenceSchema,
});

export const DeleteEpisodeReferenceVersionResponseSchema =
  DeleteEpisodeReferenceResponseSchema.extend({
    deleted_version_id: z.string().optional(),
  });

export const ReferencesContractSchema = z.object({
  generated: GenerateEpisodeReferenceResponseSchema,
  patched: PatchEpisodeReferenceResponseSchema,
  deleted: DeleteEpisodeReferenceResponseSchema.optional(),
  list: EpisodeReferencesListResponseSchema,
});

export const VoiceTestResponseSchema = z.object({
  generated: z.boolean(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  speaker: z.string().min(1),
  voice: z.string().min(1),
  voice_label: z.string().nullable().optional(),
  model: z.string().min(1),
  sample_rate_hz: z.number().int().positive(),
  duration_sec: z.number().nonnegative(),
  version: z.number().int().positive(),
  total_versions: z.number().int().positive(),
  sha256: z.string().min(1),
  rel_path: z.string().min(1),
  media_url: z.string(),
  version_rel_path: z.string().min(1),
  mock_ai: z.boolean(),
});

export const SnapshotExportResponseSchema = z.object({
  exported: z.boolean(),
  snapshot_path: z.string().min(1),
  generated_at: z.string().min(1),
  project_count: z.number().int().nonnegative(),
  episode_count: z.number().int().nonnegative(),
  sha256: z.string().min(1),
  snapshot: VideoSnapshotSchema,
});

export const PatchProjectArchivedResponseSchema = z.object({
  project_id: z.string().min(1),
  archived: z.boolean(),
  project: z.record(z.string(), z.unknown()),
});

export const CreateEpisodeResponseSchema = z.object({
  created: z.boolean(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  episode_dir: z.string().min(1),
  ratio_image: z.string().min(1),
  fps: z.number().int().positive(),
  audio_sample_rate: z.number().int().positive(),
  episode_status: EpisodeStatusSchema,
  lock: ProjectLockEntrySchema,
  storyboard: z.record(z.string(), z.unknown()),
});

export const StoryDocumentEntrySchema = z.object({
  filename: z.string().min(1),
  rel_path: z.string().min(1),
  readonly: z.boolean(),
  exists: z.boolean(),
  content: z.string(),
  total_versions: z.number().int().nonnegative(),
});

export const EpisodeStoryResponseSchema = z.object({
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  documents: z.record(z.string(), StoryDocumentEntrySchema),
  readonly_artefacts: z.array(z.string()),
});

export const SaveEpisodeStoryResponseSchema = z.object({
  updated: z.boolean(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  doc_key: z.string().min(1),
  filename: z.string().min(1),
  rel_path: z.string().min(1),
  readonly: z.boolean(),
  version: z.number().int().positive(),
  sha256: z.string().min(1),
  content: z.string(),
});

// --- J3a: SFX Library, Waveform, Montage CRUD, Music Segments, Duplicate ---

export const SfxLibraryItemSchema = z
  .object({
    id: z.string().min(1),
    family: z.string().min(1),
    rel_path: z.string().min(1),
    filename: z.string().min(1),
    title: z.string().min(1),
    ext: z.string().min(1),
    size_bytes: z.number().int().nonnegative(),
    url: z.string().min(1),
    media_url: z.string().min(1),
    duration_sec: z.number().nonnegative().nullable().optional(),
    sample_rate: z.number().int().nonnegative().nullable().optional(),
    channels: z.number().int().nonnegative().nullable().optional(),
    sha256: z.string().optional(),
    tags: z.array(z.string()).optional(),
    source_pack: z.string().optional(),
    license: z.string().optional(),
    attribution_required: z.boolean().optional(),
  })
  .loose();

export const SfxLibraryFamilySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  family: z.string().min(1),
  label: z.string().min(1),
  count: z.number().int().nonnegative(),
  total_size_bytes: z.number().int().nonnegative(),
  items: z.array(SfxLibraryItemSchema),
});

export const SfxLibraryResponseSchema = z.object({
  available: z.boolean(),
  source: z.string().optional(),
  sfx_library_root: z.string().nullable(),
  updated_at: z.string().nullable().optional(),
  total_files: z.number().int().nonnegative(),
  total_size_bytes: z.number().int().nonnegative(),
  families: z.array(SfxLibraryFamilySchema),
});

export const AddSfxToLibraryResponseSchema = z.object({
  added: z.boolean(),
  family: z.string().min(1),
  filename: z.string().min(1),
  ext: z.string().min(1),
  size_bytes: z.number().int().nonnegative(),
  rel_path: z.string().min(1),
  url: z.string().min(1),
  media_url: z.string().min(1),
  index: z.object({
    total_files: z.number().int().nonnegative(),
    total_size_bytes: z.number().int().nonnegative(),
  }),
});

export const SfxLibraryContractSchema = z.object({
  added: AddSfxToLibraryResponseSchema,
  library: SfxLibraryResponseSchema,
});

export const WaveformResponseSchema = z.object({
  project_id: z.string().optional(),
  episode_id: z.string().optional(),
  source: z.string().optional(),
  rel_path: z.string().optional(),
  family: z.string().optional(),
  filename: z.string().optional(),
  buckets: z.number().int().positive(),
  peaks: z.array(z.number().min(0).max(1)),
  duration_sec: z.number().nonnegative(),
  sample_rate: z.number().int().nonnegative(),
});

export const SceneMutationItemSchema = z.object({
  scene_id: z.string().min(1),
  acte: z.number().int().positive(),
  titre: z.string().min(1),
  atmosphere: z.string().default(""),
  decor_id: z.string().nullable().optional(),
});

export const RawStoryboardClipSchema = z.record(z.string(), z.unknown());

export const CreateSceneResponseSchema = z.object({
  created: z.boolean(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  scene: SceneMutationItemSchema,
  initial_clip: RawStoryboardClipSchema.nullable(),
  scenes: z.array(EpisodeSceneSchema),
});

export const UpdateSceneResponseSchema = z.object({
  updated: z.boolean(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  scene: SceneMutationItemSchema,
  scenes: z.array(EpisodeSceneSchema),
});

export const CreateClipResponseSchema = z.object({
  created: z.boolean(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  inserted_index: z.number().int().nonnegative(),
  clip_code: z.string().min(1),
  plan_id: z.string().min(1),
  clip: RawStoryboardClipSchema,
  voice_fit: VoiceFitSchema,
});

export const UpdateClipResponseSchema = z.object({
  updated: z.boolean(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  plan_id: z.string().min(1),
  clip_code: z.string().min(1),
  clip: RawStoryboardClipSchema,
  audio_natif_volume: z.number().min(0).max(1),
  has_audio: z.boolean(),
  face_side: z.string().nullable(),
  voice_offset_sec: z.number().nonnegative().optional(),
  stale_lipsync: z.boolean().optional(),
  voice_fit: VoiceFitSchema,
});

export const RegenerateKeyframeResponseSchema = z.object({
  generated: z.boolean(),
  count: z.number().int().min(1).max(3).optional(),
  generated_versions: z.array(z.number().int().positive()).optional(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  plan_id: z.string().min(1),
  clip_code: z.string().min(1),
  prompt_image_en: z.string(),
  keyframe_rel_path: z.string().min(1),
  keyframe_media_url: z.string(),
  stale_rush: z.boolean(),
  version: z.number().int().positive(),
  sha256: z.string().min(1),
  versions: ClipVersionSlotSchema,
});

export const UnifiedKeyframeGenerateResponseSchema = z.object({
  generated: z.boolean().optional(),
  retouched: z.boolean().optional(),
  mode: z.enum(["from_scratch", "retouch_current", "edit_current"]).optional(),
  count: z.number().int().min(1).max(3).optional(),
  generated_versions: z.array(z.number().int().positive()).optional(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  plan_id: z.string().min(1),
  clip_code: z.string().min(1),
  prompt_image_en: z.string(),
  keyframe_rel_path: z.string().min(1),
  keyframe_media_url: z.string(),
  plan_maitre_rel_path: z.string().nullable().optional(),
  used_inputs: z.array(UsedKeyframeInputSchema).default([]),
  used_inputs_count: z.number().int().nonnegative().optional(),
  max_inputs: z.number().int().positive().optional(),
  stale_rush: z.boolean(),
  version: z.number().int().positive(),
  created_version_id: z.string().optional(),
  created_version_media_url: z.string().nullable().optional(),
  keyframe_validated: z.boolean().optional(),
  validated_keyframe_version_id: z.union([z.string(), z.number().int().nonnegative()]).nullable().optional(),
  active_keyframe_version_id: z.union([z.string(), z.number().int().nonnegative()]).nullable().optional(),
  active_keyframe_index: z.number().int().nonnegative().optional(),
  has_end_keyframe: z.boolean().optional(),
  end_keyframe_rel_path: z.string().nullable().optional(),
  end_keyframe_media_url: z.string().nullable().optional(),
  end_keyframe_validated: z.boolean().optional(),
  validated_end_keyframe_version_id: z.union([z.string(), z.number().int().nonnegative()]).nullable().optional(),
  active_end_keyframe_version_id: z.union([z.string(), z.number().int().nonnegative()]).nullable().optional(),
  active_end_keyframe_index: z.number().int().nonnegative().optional(),
  end_keyframe_versions: ClipVersionSlotSchema.optional(),
  sha256: z.string().min(1),
  versions: ClipVersionSlotSchema,
});

export const SelectKeyframeVersionResponseSchema = z.object({
  updated: z.boolean(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  plan_id: z.string().min(1),
  clip_code: z.string().min(1),
  keyframe_rel_path: z.string().min(1),
  keyframe_media_url: z.string(),
  keyframe_validated: z.boolean().optional(),
  validated_keyframe_version_id: z.union([z.string(), z.number().int().nonnegative()]).nullable().optional(),
  active_keyframe_version_id: z.union([z.string(), z.number().int().nonnegative()]).nullable().optional(),
  active_keyframe_index: z.number().int().nonnegative().optional(),
  has_end_keyframe: z.boolean().optional(),
  end_keyframe_rel_path: z.string().nullable().optional(),
  end_keyframe_media_url: z.string().nullable().optional(),
  end_keyframe_validated: z.boolean().optional(),
  validated_end_keyframe_version_id: z.union([z.string(), z.number().int().nonnegative()]).nullable().optional(),
  active_end_keyframe_version_id: z.union([z.string(), z.number().int().nonnegative()]).nullable().optional(),
  active_end_keyframe_index: z.number().int().nonnegative().optional(),
  end_keyframe_versions: ClipVersionSlotSchema.optional(),
  stale_rush: z.boolean(),
  versions: ClipVersionSlotSchema,
});

export const ValidateClipKeyframeResponseSchema = z.object({
  updated: z.boolean(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  plan_id: z.string().min(1),
  clip_code: z.string().min(1),
  keyframe_validated: z.boolean(),
  validated_keyframe_version_id: z.union([z.string(), z.number().int().nonnegative()]).nullable().optional(),
  active_keyframe_version_id: z.union([z.string(), z.number().int().nonnegative()]).nullable().optional(),
  keyframe_rel_path: z.string().nullable(),
  keyframe_media_url: z.string().nullable(),
  stale_rush: z.boolean(),
  versions: ClipVersionSlotSchema,
});

export const DeleteClipKeyframeVersionResponseSchema = z.object({
  deleted: z.boolean(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  plan_id: z.string().min(1),
  clip_code: z.string().min(1),
  deleted_version: z.number().int().positive(),
  deleted_version_id: z.string(),
  deleted_rel_path: z.string(),
  keyframe_validated: z.boolean(),
  validated_keyframe_version_id: z.union([z.string(), z.number().int().nonnegative()]).nullable().optional(),
  active_keyframe_version_id: z.union([z.string(), z.number().int().nonnegative()]).nullable().optional(),
  keyframe_rel_path: z.string().nullable(),
  keyframe_media_url: z.string().nullable(),
  versions: ClipVersionSlotSchema,
});

export const RegenerateVoiceResponseSchema = z.object({
  generated: z.boolean(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  plan_id: z.string().min(1),
  clip_code: z.string().min(1),
  speaker: z.string().min(1),
  voice: z.string().min(1),
  duree_audio_sec: z.number().nonnegative(),
  voice_fit: VoiceFitSchema,
  stale_lipsync: z.boolean(),
  audio_rel_path: z.string().min(1),
  media_url: z.string(),
  voice_url: z.string().nullable().optional(),
  version: z.number().int().positive(),
  sha256: z.string().min(1),
  versions: ClipVersionSlotSchema,
});

export const SelectVoiceVersionResponseSchema = z.object({
  updated: z.boolean(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  plan_id: z.string().min(1),
  clip_code: z.string().min(1),
  duree_audio_sec: z.number().nonnegative().nullable(),
  voice_fit: VoiceFitSchema,
  stale_lipsync: z.boolean(),
  audio_rel_path: z.string().min(1),
  media_url: z.string(),
  voice_url: z.string().nullable().optional(),
  versions: ClipVersionSlotSchema,
});

export const DiscardClipResponseSchema = z.object({
  discarded: z.boolean(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  plan_id: z.string().min(1),
  clip_code: z.string().min(1),
  statut_sync: z.string().min(1),
  discarded_from_index: z.number().int().nonnegative(),
  previous_statut_sync: z.string().min(1),
  is_cut: z.boolean(),
});

export const RestoreClipResponseSchema = z.object({
  restored: z.boolean(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  plan_id: z.string().min(1),
  clip_code: z.string().min(1),
  statut_sync: z.string().min(1),
  restored_index: z.number().int().nonnegative(),
  is_cut: z.boolean(),
});

export const MontageClipMutationContractSchema = z.object({
  scene_created: CreateSceneResponseSchema,
  scene_updated: UpdateSceneResponseSchema,
  clip_inserted: CreateClipResponseSchema,
  clip_updated: UpdateClipResponseSchema,
  keyframe_regenerated: RegenerateKeyframeResponseSchema,
  voice_regenerated: RegenerateVoiceResponseSchema,
  clip_discarded: DiscardClipResponseSchema,
  clip_restored: RestoreClipResponseSchema,
});

export const MusicSegmentCreateResponseSchema = z.object({
  created: z.boolean(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  segment: MusicSegmentSchema,
});

export const MusicSegmentUpdateResponseSchema = z.object({
  updated: z.boolean(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  segment: MusicSegmentSchema,
});

export const MusicSegmentGenerateResponseSchema = z.object({
  generated: z.boolean(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  segment_id: z.string().min(1),
  take: MusicTakeSchema,
  sha256: z.string().min(1),
  active_take_index: z.number().int().nonnegative(),
  segment: MusicSegmentSchema,
});

export const MusicSegmentDeleteResponseSchema = z.object({
  deleted: z.boolean(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  segment_id: z.string().min(1),
  remaining_count: z.number().int().nonnegative(),
});

export const MusicSegmentsContractSchema = z.object({
  created: MusicSegmentCreateResponseSchema,
  generated: MusicSegmentGenerateResponseSchema,
  updated: MusicSegmentUpdateResponseSchema,
});

export const EpisodeSfxCreateResponseSchema = z.object({
  created: z.boolean(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  sfx_item: EpisodeSfxItemSchema,
});

export const EpisodeSfxUpdateResponseSchema = z.object({
  updated: z.boolean(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  sfx_item: EpisodeSfxItemSchema,
});

export const EpisodeSfxDeleteResponseSchema = z.object({
  deleted: z.boolean(),
  removed: z.boolean(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  sfx_item: EpisodeSfxItemSchema,
});

export const SfxItemsContractSchema = z.object({
  created: EpisodeSfxCreateResponseSchema,
  updated: EpisodeSfxUpdateResponseSchema,
  deleted: EpisodeSfxDeleteResponseSchema,
});

export const EpisodeDuplicateResponseSchema = z.object({
  duplicated: z.boolean(),
  project_id: z.string().min(1),
  source_episode_id: z.string().min(1),
  episode_id: z.string().min(1),
  episode_dir: z.string().min(1),
  parent_episode_id: z.string().min(1),
  trial_of: z.string().min(1),
  trial_label: z.string().min(1),
  episode_status: EpisodeStatusSchema,
  copied_files: z.array(z.string()),
});

// --- J4a: Boîte de réception Google Flow, Carte Flow, Ken Burns 2D & Lip-Sync local ---

export const FlowInboxItemSchema = z.object({
  filename: z.string().min(1),
  size_bytes: z.number().int().nonnegative(),
  modified_at: z.string().min(1),
  duration_sec: z.number().nonnegative().nullable(),
  has_audio: z.boolean(),
  width: z.number().int().positive().nullable(),
  height: z.number().int().positive().nullable(),
  fps: z.number().positive().nullable(),
  suggested_clip_code: z.string().nullable(),
  suggested_plan_id: z.string().nullable(),
  suggested_clip: z.string().nullable(),
});

export const FlowInboxResponseSchema = z.object({
  inbox_dir: z.string(),
  exists: z.boolean(),
  count: z.number().int().nonnegative(),
  limit: z.number().int().positive(),
  items: z.array(FlowInboxItemSchema),
});

export const FlowCardResponseSchema = z.object({
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  clip_code: z.string().min(1),
  plan_id: z.string().min(1),
  suggested_filename: z.string().min(1),
  target_duration_sec: z.number().int().min(3).max(15),
  aspect_ratio: z.string().min(1),
  prompt_en: z.string().min(1),
  flow_prompt_en: z.string().optional(),
  flow_mode: FlowModeSchema.optional().default("frames_to_video"),
  use_next_clip_end_frame: z.boolean().optional().default(false),
  end_frame_source: z.enum(["clip_end_keyframe", "next_clip_keyframe"]).nullable().optional(),
  has_end_keyframe: z.boolean().optional(),
  end_frame_available: z.boolean().optional().default(false),
  end_frame_active: z.boolean().optional().default(false),
  end_frame_plan_id: z.string().nullable().optional(),
  end_frame_clip_code: z.string().nullable().optional(),
  end_frame_url: z.string().nullable().optional(),
  end_frame_guard_reason_fr: z.string().nullable().optional(),
  continuity_context: FlowContinuityContextSchema.optional(),
  lint_warnings: z.array(FlowPromptLintWarningSchema).optional().default([]),
  keyframe_rel_path: z.string().nullable(),
  keyframe_url: z.string().nullable(),
  keyframe_exists: z.boolean(),
  keyframe_validated: z.boolean().optional(),
  validated_keyframe_version_id: z.union([z.string(), z.number().int().nonnegative()]).nullable().optional(),
  niveau_fabrication: z.enum(["ANIMATION_FLOW", "LIPSYNC_LOCAL", "KEN_BURNS_2D"]),
  cadrage_lip_sync: z.string().nullable().optional(),
  visage_locuteur_degage: z.boolean().nullable().optional(),
  raccord_plan_precedent: z.string().nullable().optional(),
  needs_previous_last_frame: z.boolean().optional(),
  needs_multi_ref_flow: z.boolean().optional(),
  entrees_en_cours_de_plan: z.array(PlanEntreeEnCoursSchema).optional().default([]),
  flow_extra_reference_ids: z.array(z.string()).optional().default([]),
  flow_extra_inspiration_ids: z.array(z.string()).optional().default([]),
  extra_reference_ids: z.array(z.string()).optional(),
  extra_inspiration_ids: z.array(z.string()).optional(),
  flow_attachments: z.array(FlowAttachmentItemSchema).optional().default([]),
});

export const ImportClipRushResponseSchema = z.object({
  imported: z.boolean(),
  source: z.enum(["inbox", "upload"]),
  source_filename: z.string().min(1),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  plan_id: z.string().min(1),
  clip_code: z.string().min(1),
  rush_rel_path: z.string().min(1),
  video_source_url: z.string().min(1),
  duration_sec: z.number().nonnegative().nullable(),
  has_audio: z.boolean(),
  stale_rush: z.boolean(),
  stale_lipsync: z.boolean(),
  version: z.number().int().positive(),
  sha256: z.string().min(1),
  versions: ClipVersionSlotSchema,
  clip: EpisodePlanSchema.nullable(),
});

export const SelectClipRushVersionResponseSchema = z.object({
  updated: z.boolean(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  plan_id: z.string().min(1),
  clip_code: z.string().min(1),
  rush_rel_path: z.string().min(1),
  video_source_url: z.string().min(1),
  duration_sec: z.number().nonnegative().nullable(),
  has_audio: z.boolean(),
  stale_rush: z.boolean(),
  stale_lipsync: z.boolean(),
  versions: ClipVersionSlotSchema,
  clip: EpisodePlanSchema.nullable(),
});

export const SelectClipLipsyncVersionResponseSchema = z.object({
  updated: z.boolean(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  plan_id: z.string().min(1),
  clip_code: z.string().min(1),
  lipsync_rel_path: z.string().min(1),
  lipsync_url: z.string().min(1),
  video_source_url: z.string().nullable(),
  has_before_after: z.boolean(),
  stale_lipsync: z.boolean(),
  versions: ClipVersionSlotSchema,
  clip: EpisodePlanSchema.nullable(),
});

export const AcknowledgeClipLipsyncResponseSchema = z.object({
  acknowledged: z.boolean().optional(),
  updated: z.boolean().optional(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  plan_id: z.string().min(1),
  clip_code: z.string().min(1).optional(),
  stale_lipsync: z.boolean(),
  clip: EpisodePlanSchema.nullable().optional(),
});

export const ImportClipLipsyncResponseSchema = z.object({
  imported: z.boolean(),
  source_filename: z.string().min(1).optional(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  plan_id: z.string().min(1),
  clip_code: z.string().min(1).optional(),
  lipsync_rel_path: z.string().min(1).optional(),
  lipsync_url: z.string().min(1).optional(),
  video_source_url: z.string().nullable().optional(),
  duration_sec: z.number().nonnegative().nullable().optional(),
  has_before_after: z.boolean().optional(),
  stale_lipsync: z.boolean(),
  version: z.number().int().positive().optional(),
  sha256: z.string().min(1).optional(),
  versions: ClipVersionSlotSchema.optional(),
  clip: EpisodePlanSchema.nullable().optional(),
});

export const VideoJobSchema = JobSchema.extend({
  kind: z.string().min(1),
  action: z.enum(["ken_burns_2d", "lipsync_local"]),
});

// --- J5a: Film final, garde-fou 409, clôture 3 issues, Corbeille Windows & réouverture Option A ---

export const FilmRenderItemSchema = z.object({
  version_label: z.string().min(1),
  version_number: z.number().int().positive(),
  filename: z.string().min(1),
  rel_path: z.string().min(1),
  media_url: z.string(),
  size_bytes: z.number().int().nonnegative(),
  is_latest: z.boolean(),
  drive_web_view_link: z.string().nullable().optional(),
  updated_at: z.string().nullable().optional(),
});

export const FilmPreviewItemSchema = z.object({
  filename: z.string().min(1),
  rel_path: z.string().min(1),
  media_url: z.string(),
  size_bytes: z.number().int().nonnegative(),
  updated_at: z.string().nullable().optional(),
});

export const BlockingLipsyncClipSchema = z.object({
  clip_code: z.string().min(1),
  plan_id: z.string().min(1),
  scene_id: z.string().min(1),
  reasons: z.array(z.string()),
  missing_lipsync: z.boolean(),
  stale_rush: z.boolean(),
  message_fr: z.string(),
});

export const FilmQcMouthAlertSchema = z.object({
  plan_id: z.string(),
  clip_code: z.string().optional(),
  verdict: z.string().optional(),
  blocking: z.literal(false).optional(),
  message_fr: z.string().optional(),
});

export const FilmQcLuminanceWarningSchema = z.object({
  code: z.string().optional(),
  severity: z.string().optional(),
  blocking: z.literal(false).optional(),
  decor_id: z.string().optional(),
  prev_plan_id: z.string().optional(),
  prev_clip_code: z.string().optional(),
  plan_id: z.string().optional(),
  clip_code: z.string().optional(),
  scene_id: z.string().optional(),
  timecode_sec: z.number().nonnegative().optional(),
  timecode_label: z.string().optional(),
  delta_luma: z.number().optional(),
  hist_distance: z.number().optional(),
  message_fr: z.string().optional(),
});

export const FilmQcContactSheetSchema = z.object({
  present: z.boolean(),
  rel_path: z.string().nullable(),
  media_url: z.string().nullable(),
});

export const FilmScenePreviewItemSchema = z.object({
  scene_id: z.string().min(1),
  filename: z.string().min(1),
  rel_path: z.string().min(1),
  media_url: z.string(),
  size_bytes: z.number().int().nonnegative(),
  updated_at: z.string().nullable().optional(),
});

export const InterSceneWarningSchema = z.object({
  code: z.string().optional(),
  severity: z.string().optional(),
  blocking: z.literal(false).optional(),
  scene_id: z.string().optional(),
  from_scene_id: z.string().optional(),
  to_scene_id: z.string().optional(),
  plan_id: z.string().optional(),
  clip_code: z.string().optional(),
  timecode_sec: z.number().nonnegative().optional(),
  timecode_label: z.string().optional(),
  message_fr: z.string(),
});

export const AnimaticPreviewSummarySchema = z.object({
  animatic_clips_count: z.number().int().nonnegative(),
  animatic_clip_codes: z.array(z.string().min(1)),
  missing_both_clip_codes: z.array(z.string().min(1)).optional(),
});

export const FilmQcDiagnosticSchema = z.object({
  is_blocking: z.literal(false),
  qc_local_only: z.literal(true).optional(),
  visual_ai_review_enabled: z.literal(false).optional(),
  present: z.boolean(),
  rel_path: z.string().nullable(),
  item_count: z.number().int().nonnegative(),
  warning_count: z.number().int().nonnegative(),
  items: z.array(QcLipsyncDiagnosticSchema),
  mouth_alerts: z.array(FilmQcMouthAlertSchema).optional(),
  mouth_alert_count: z.number().int().nonnegative().optional(),
  luminance_warnings: z.array(FilmQcLuminanceWarningSchema).optional(),
  luminance_warning_count: z.number().int().nonnegative().optional(),
  contact_sheet: FilmQcContactSheetSchema.optional(),
  note_fr: z.string(),
});

export const FilmCachedSceneSchema = z.object({
  scene_id: z.string().min(1),
  filename: z.string().min(1),
  rel_path: z.string().min(1),
  size_bytes: z.number().int().nonnegative(),
  fingerprint: z.string().nullable(),
  codec: z.string().nullable(),
});

export const FilmScenesCacheSchema = z.object({
  cache_dir_rel: z.string().min(1),
  exists: z.boolean(),
  cached_scene_count: z.number().int().nonnegative(),
  total_bytes: z.number().int().nonnegative(),
  cached_scenes: z.array(FilmCachedSceneSchema),
});

export const FilmChapterSchema = z.object({
  scene_id: z.string().min(1),
  titre: z.string().min(1),
  start_sec: z.number().nonnegative(),
  duration_sec: z.number().nonnegative(),
  active_clip_count: z.number().int().nonnegative(),
});

export const FilmStateResponseSchema = z.object({
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  default_fabrication_mode: DefaultFabricationModeSchema.nullable().optional(),
  cartons: CartonsConfigSchema.nullable().optional(),
  ratio_image: z.string().min(1),
  fps: z.number().int().positive(),
  audio_sample_rate_hz: z.number().int().positive(),
  latest_final_rel_path: z.string().nullable(),
  latest_final_media_url: z.string().nullable(),
  renders: z.array(FilmRenderItemSchema),
  preview: FilmPreviewItemSchema.nullable(),
  scene_previews: z.array(FilmScenePreviewItemSchema).optional(),
  blocking_lipsync_clips: z.array(BlockingLipsyncClipSchema),
  blocking_scene_complete: z
    .array(z.union([BlockingSceneCompleteItemSchema, z.string()]))
    .optional(),
  can_render_final: z.boolean(),
  can_render_preview: z.boolean(),
  qc_diagnostic: FilmQcDiagnosticSchema,
  inter_scene_warnings: z.array(InterSceneWarningSchema).optional(),
  inter_scene_warnings_non_blocking: z.literal(true).optional(),
  animatic_preview_summary: AnimaticPreviewSummarySchema.optional(),
  scenes_cache: FilmScenesCacheSchema,
  chapters: z.array(FilmChapterSchema),
  lock_status: z.string().min(1),
  lock: ProjectLockEntrySchema.nullable(),
});

export const RenderFinal409ErrorSchema = z.object({
  error: z.literal("lipsync_required_or_stale"),
  message: z.string().min(1),
  clip_codes: z.array(z.string().min(1)),
  blocking_clips: z.array(BlockingLipsyncClipSchema),
  qc_lipsync_is_blocking: z.literal(false),
});

export const BibleCandidateRefSchema = z.object({
  ref_id: z.string().min(1),
  nom_lisible: z.string().optional(),
  ref_type: z.enum(["PERSO", "DECOR", "AUTRE"]),
  rel_path: z.string().min(1),
  media_url: z.string(),
  validated: z.boolean(),
  default_selected: z.boolean(),
  sha256: z.string().nullable(),
});

export const BibleCandidateNoteSchema = z.object({
  id: z.string().min(1),
  rel_path: z.string().min(1),
  default_selected: z.boolean(),
});

export const TempInventoryCategoryStatsSchema = z.object({
  file_count: z.number().int().nonnegative(),
  total_bytes: z.number().int().nonnegative(),
});

export const TempInventoryFileSchema = z.object({
  rel_path: z.string().min(1),
  category: z.string().min(1),
  size_bytes: z.number().int().nonnegative(),
});

export const TempInventorySchema = z.object({
  file_count: z.number().int().nonnegative(),
  total_bytes: z.number().int().nonnegative(),
  categories: z.record(z.string(), TempInventoryCategoryStatsSchema),
  files: z.array(TempInventoryFileSchema),
});

export const LatestStagingLotSchema = z.object({
  lot_id: z.string().min(1),
  lot_path: z.string().min(1),
  created_at: z.string().nullable(),
  files: z.array(z.string()),
});

export const ClosureStateResponseSchema = z.object({
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  episode_status: EpisodeStatusSchema,
  closure_mode: z.string().nullable(),
  has_bible_draft_dir: z.boolean(),
  candidates: z.object({
    characters: z.array(BibleCandidateRefSchema),
    locations: z.array(BibleCandidateRefSchema),
    elements: z.array(BibleCandidateRefSchema).default([]).optional(),
    notes: z.array(BibleCandidateNoteSchema),
  }),
  lock_status: z.string().min(1),
  lock: ProjectLockEntrySchema.nullable(),
  other_episode_locked: z.boolean(),
  can_reopen: z.boolean(),
  reopen_mode_candidate: z.enum(["pre_merge", "post_merge_technical"]).nullable(),
  temp_inventory: TempInventorySchema,
  latest_staging_lot: LatestStagingLotSchema.nullable(),
});

export const BibleDryRunResultSchema = z.object({
  exit_code: z.number().int(),
  ok: z.boolean(),
  errors: z.array(z.string()),
  warnings: z.array(z.string()),
});

export const CloseWithBibleResponseSchema = z.object({
  closed: z.boolean(),
  issue: z.literal("with_bible"),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  episode_status: EpisodeStatusSchema,
  lock_status: z.string().min(1),
  lock: ProjectLockEntrySchema.nullable(),
  lot_id: z.string().min(1),
  lot_path: z.string().min(1),
  bible_dry_run: BibleDryRunResultSchema,
  relay_prompt_fr: z.string().min(1),
});

export const CloseWithoutBibleResponseSchema = z.object({
  closed: z.boolean(),
  issue: z.literal("without_bible"),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  episode_status: EpisodeStatusSchema,
  closure_mode: z.string().min(1),
  lock_status: z.string().min(1),
  lock: ProjectLockEntrySchema.nullable(),
});

export const RecycleBinResultSchema = z.object({
  recycled_count: z.number().int().nonnegative(),
  aborted: z.boolean(),
  method: z.string().min(1),
});

export const DeleteClipRushVersionResponseSchema = z.object({
  deleted: z.boolean(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  plan_id: z.string().min(1),
  clip_code: z.string().min(1),
  deleted_version: z.number().int().positive(),
  deleted_rel_path: z.string().min(1),
  recycle_bin: RecycleBinResultSchema,
  video_source_url: z.string().nullable(),
  versions: ClipVersionSlotSchema,
  clip: EpisodePlanSchema.nullable(),
});

export const LipsyncBatch409ErrorSchema = z.object({
  error: z.string().min(1),
  message: z.string().min(1),
  eligible_clip_codes: z.array(z.string()).optional(),
  skipped_plan_ids: z.array(z.string()).optional(),
  skipped_reasons: z.record(z.string(), z.string()).optional(),
});

export const CleanupTempResponseSchema = z.object({
  cleaned: z.boolean(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  deleted_count: z.number().int().nonnegative(),
  freed_bytes: z.number().int().nonnegative(),
  deleted_rel_paths: z.array(z.string()),
  recycle_bin: RecycleBinResultSchema,
  remaining_temp_inventory: TempInventorySchema,
});

export const ReopenEpisodeResponseSchema = z.object({
  reopened: z.boolean(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  episode_status: EpisodeStatusSchema,
  reopen_mode: z.string().nullable(),
  reopen_revision: z.number().int().nonnegative().nullable(),
  lock_status: z.string().min(1),
  lock: ProjectLockEntrySchema.nullable(),
});

// --- J5.5a: Niveau 2 (Raccord 1 clic, Rognage chirurgical, Retouche Mix & Match, Variantes d'état) ---

export const ExtractKeyframeFromPreviousResponseSchema = z.object({
  extracted: z.boolean(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  plan_id: z.string().min(1),
  clip_code: z.string().min(1),
  previous_plan_id: z.string().min(1),
  previous_clip_code: z.string().min(1),
  source_video_rel_path: z.string().min(1),
  source_video_kind: z.string().nullable().optional(),
  keyframe_rel_path: z.string().min(1),
  keyframe_media_url: z.string(),
  stale_rush: z.boolean(),
  version: z.number().int().positive(),
  sha256: z.string().min(1),
  versions: ClipVersionSlotSchema,
  clip: EpisodePlanSchema.nullable().optional(),
});

export const ClipVideoTrimResponseSchema = z.object({
  trimmed: z.boolean(),
  reset: z.boolean(),
  non_destructive: z.boolean().optional(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  plan_id: z.string().min(1),
  clip_code: z.string().min(1),
  trim_start_sec: z.number().nonnegative().nullable(),
  trim_end_sec: z.number().nonnegative().nullable(),
  raw_version: z.number().int().positive(),
  source_duration_sec: z.number().nonnegative().nullable(),
  duration_sec: z.number().nonnegative().nullable(),
  fps: z.number().int().positive(),
  codec: z.string().min(1).optional(),
  rush_rel_path: z.string().min(1),
  video_source_url: z.string().min(1),
  stale_lipsync: z.boolean(),
  version: z.number().int().positive(),
  sha256: z.string().min(1),
  versions: ClipVersionSlotSchema,
  clip: EpisodePlanSchema.nullable(),
});

export const ImageRetouchResponseSchema = z.object({
  retouched: z.boolean(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  plan_id: z.string().min(1),
  clip_code: z.string().min(1),
  model: z.string().min(1),
  provider: z.string().min(1),
  instruction_fr: z.string().min(1),
  instruction_en: z.string(),
  preserve_composition: z.boolean(),
  reference_paths: z.array(z.string()),
  keyframe_rel_path: z.string().min(1),
  keyframe_media_url: z.string(),
  stale_rush: z.boolean(),
  version: z.number().int().positive(),
  sha256: z.string().min(1),
  versions: ClipVersionSlotSchema,
});

export const EpisodeReferenceVariantSchema = z.object({
  ref_id: z.string().min(1),
  base_ref_id: z.string().min(1),
  entity_type: z.enum(["personnage", "lieu", "element"]).optional(),
  entity_slug: z.string().optional(),
  character_name: z.string().min(1),
  label: z.string().optional(),
  variant_label: z.string().optional(),
  variant: z.string().min(1),
  filename: z.string().min(1),
  rel_path: z.string().min(1),
  media_url: z.string(),
  sha256: z.string().min(1),
  active_version: z.number().int().positive(),
  total_versions: z.number().int().positive(),
  versions: z.array(VersionedAssetEntrySchema),
});

export const EpisodeReferenceVariantsListResponseSchema = z.object({
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  variants_dir_rel_path: z.string().min(1),
  variants: z.array(EpisodeReferenceVariantSchema),
});

export const CreateEpisodeReferenceVariantResponseSchema = EpisodeReferenceVariantSchema.extend({
  created: z.boolean(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  version_created: z.number().int().positive(),
  variant_entry: EpisodeReferenceVariantSchema.optional(),
});

// --- Lot 4 (REX-PV-11): Génération en lot incrémental des images clés manquantes d'une scène ---

export const SceneKeyframesBatchErrorItemSchema = z.object({
  plan_id: z.string().min(1),
  clip_code: z.string().min(1),
  error: z.string().min(1),
});

export const SceneKeyframesBatchResultSchema = z.object({
  cancelled: z.boolean().optional(),
  completed: z.boolean(),
  partial_failure: z.boolean(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  scene_id: z.string().min(1),
  total: z.number().int().nonnegative(),
  generated_count: z.number().int().nonnegative(),
  failed_count: z.number().int().nonnegative(),
  cancelled_count: z.number().int().nonnegative(),
  generated_plan_ids: z.array(z.string()),
  failed_plan_ids: z.array(z.string()),
  cancelled_plan_ids: z.array(z.string()),
  eligible_clip_codes: z.array(z.string()),
  skipped_plan_ids: z.array(z.string()),
  skipped_reasons: z.record(z.string(), z.string()),
  items: z.array(RegenerateKeyframeResponseSchema),
  errors: z.array(SceneKeyframesBatchErrorItemSchema),
});

export const SceneKeyframesBatchJobMetadataSchema = JobMetadataSchema.extend({
  kind: z.literal("scene_keyframes_batch").optional(),
  mode: z.literal("batch").optional(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  scene_id: z.string().min(1),
  target_count: z.number().int().nonnegative(),
  completed: z.number().int().nonnegative().optional(),
  total: z.number().int().nonnegative().optional(),
  current_clip_id: z.string().nullable().optional(),
  current_clip_code: z.string().nullable().optional(),
  skipped_count: z.number().int().nonnegative().optional(),
  eligible_clip_codes: z.array(z.string()),
  eligible_plan_ids: z.array(z.string()).optional(),
  skipped_plan_ids: z.array(z.string()).optional(),
  skipped_reasons: z.record(z.string(), z.string()).optional(),
});

export const SceneKeyframesBatchJobSchema = JobSchema.extend({
  action: z.literal("scene_keyframes_batch"),
  metadata: SceneKeyframesBatchJobMetadataSchema,
  result: SceneKeyframesBatchResultSchema.nullable(),
});

export const SceneKeyframesBatch409ErrorSchema = z.object({
  error: z.string().min(1),
  message: z.string().min(1),
  active_job_id: z.string().min(1).optional(),
  scene_id: z.string().min(1),
  eligible_clip_codes: z.array(z.string()),
  skipped_plan_ids: z.array(z.string()),
  skipped_reasons: z.record(z.string(), z.string()),
});

export const SceneKeyframesBatchContractSchema = z.object({
  job: SceneKeyframesBatchJobSchema,
  conflict_409: SceneKeyframesBatch409ErrorSchema,
});

// --- Lot 4a/4b (v1.2): Plan de Montage déclaratif H & Consigne au monteur IA ---

export const MontagePlanChangeItemSchema = z.object({
  scope: z.enum(["episode", "scene", "plan"]),
  target_id: z.string().min(1),
  target_label: z.string().min(1),
  field: z.string().min(1),
  field_label_fr: z.string().min(1),
  before: z.unknown(),
  before_label_fr: z.string(),
  after: z.unknown(),
  after_label_fr: z.string(),
});

export const MontagePlanSceneStateSchema = z.object({
  scene_id: z.string().min(1),
  titre: z.string(),
  transition_entree: TransitionMontageHSchema,
  intensite_musicale: IntensiteMusicaleHSchema,
});

export const MontagePlanPlanStateSchema = z.object({
  plan_id: z.string().min(1),
  clip_code: z.string().min(1),
  scene_id: z.string().min(1),
  titre: z.string(),
  transition_montage: TransitionMontageHSchema,
  chevauchement_sonore: ChevauchementSonoreHSchema,
  respiration: RespirationHSchema,
  accent_musical: AccentMusicalHSchema,
  intention_musicale: z.string().nullable().optional(),
});

export const MontagePlanStateSchema = z.object({
  intention_montage_fr: z.string(),
  scenes: z.array(MontagePlanSceneStateSchema),
  plans: z.array(MontagePlanPlanStateSchema),
  can_undo_montage_plan: z.boolean(),
  warnings: z.array(z.string()),
});

export const MontagePlanPatchSceneSchema = z.object({
  scene_id: z.string().min(1),
  transition_entree: TransitionMontageHSchema.optional(),
  transition_scene: TransitionMontageHSchema.optional(),
  intensite_musicale: IntensiteMusicaleHSchema.optional(),
});

export const MontagePlanPatchPlanSchema = z.object({
  plan_id: z.string().min(1).optional(),
  clip_code: z.string().min(1).optional(),
  transition_montage: TransitionMontageHSchema.optional(),
  chevauchement_sonore: ChevauchementSonoreHSchema.optional(),
  respiration: RespirationHSchema.optional(),
  accent_musical: AccentMusicalHSchema.optional(),
  intention_musicale: z.string().nullable().optional(),
});

export const MontagePlanPatchSchema = z.object({
  intention_montage_fr: z.string().optional(),
  scenes: z.array(MontagePlanPatchSceneSchema).optional(),
  plans: z.array(MontagePlanPatchPlanSchema).optional(),
});

export const UpdateMontagePlanResponseSchema = z.object({
  status: z.literal("ok"),
  episode_id: z.string().min(1),
  montage_plan: MontagePlanStateSchema,
  changes: z.array(MontagePlanChangeItemSchema),
  can_undo_montage_plan: z.boolean(),
  warnings: z.array(z.string()),
});

export const ProposeMontagePlanAiResponseSchema = z.object({
  proposal_id: z.string().min(1),
  summary_fr: z.string(),
  patch: MontagePlanPatchSchema,
  changes: z.array(MontagePlanChangeItemSchema),
  warnings: z.array(z.string()),
  sfx_items: z.array(z.record(z.string(), z.unknown())).optional(),
  model: z.string().nullable().optional(),
  mock_ai: z.boolean().optional(),
});

export const UndoMontagePlanResponseSchema = z.object({
  status: z.literal("ok"),
  episode_id: z.string().min(1),
  montage_plan: MontagePlanStateSchema,
  can_undo_montage_plan: z.boolean(),
  warnings: z.array(z.string()),
});

export const Lot2aV12ContractSchema = z.object({
  state_variants: EpisodeReferenceVariantsListResponseSchema,
  unified_keyframe_from_scratch: UnifiedKeyframeGenerateResponseSchema,
  unified_keyframe_retouch: UnifiedKeyframeGenerateResponseSchema,
  active_keyframe_selected: SelectKeyframeVersionResponseSchema,
  episode_detail: EpisodeDetailResponseSchema,
});

export const Lot3aV12ContractSchema = z.object({
  routes: z.object({
    update_voice_casting: z.array(z.string().min(1)),
    generate_missing_voices: z.array(z.string().min(1)),
  }),
  clip_voice_fields: z.array(z.string().min(1)),
  music_segment_fields: z.array(z.string().min(1)),
});

export const Lot4aV12ContractSchema = z.object({
  routes: z.object({
    update_montage_plan: z.array(z.string().min(1)),
    ai_propose: z.array(z.string().min(1)),
    ai_apply: z.array(z.string().min(1)),
    undo: z.array(z.string().min(1)),
  }),
  constants_dec17: z.object({
    transitions_sec: z.record(z.string(), z.number()),
    respirations_extra_sec: z.record(z.string(), z.number()),
    respiration_cut_margin_sec: z.number(),
    chevauchements_sec: z.record(z.string(), z.number()),
    intensites_musicales_db: z.record(z.string(), z.union([z.number(), z.array(z.number()), z.null()])),
    accents_musicaux_db: z.record(z.string(), z.number()),
    silence_suspendu_ramp_sec: z.number(),
  }),
  exposed_fields: z.object({
    episode: z.array(z.string().min(1)),
    scene: z.array(z.string().min(1)),
    plan: z.array(z.string().min(1)),
  }),
  ai_propose: ProposeMontagePlanAiResponseSchema,
  ai_apply: UpdateMontagePlanResponseSchema,
  undo: UndoMontagePlanResponseSchema,
});

export const Lot5aV121ContractSchema = z.object({
  routes: z.object({
    validate_reference: z.array(z.string().min(1)),
    delete_reference_version: z.array(z.string().min(1)),
    validate_keyframe: z.array(z.string().min(1)),
    delete_keyframe_version: z.array(z.string().min(1)),
  }),
  exposed_fields: z.object({
    reference: z.array(z.string().min(1)),
    plan: z.array(z.string().min(1)),
    scene: z.array(z.string().min(1)),
    flow_card: z.array(z.string().min(1)),
    audio_items: z.array(z.string().min(1)),
  }),
  reference_validated: ValidateEpisodeReferenceResponseSchema,
  keyframe_validated: ValidateClipKeyframeResponseSchema,
  flow_card: FlowCardResponseSchema,
});

// --- Lot 1a (v1.3): Hiérarchie fabrication (CD-17), Corbeille lipsync (CD-18), Meta Muse v1.1 (CD-19) ---

export const DeleteClipLipsyncVersionResponseSchema = z.object({
  deleted: z.boolean(),
  deleted_version: z.union([z.number().int(), z.string()]).nullable().optional(),
  remaining_count: z.number().int().nonnegative(),
  was_active: z.boolean(),
  needs_lipsync: z.boolean(),
  versions: ClipVersionSlotSchema.nullable().optional(),
  clip: EpisodePlanSchema.nullable().optional(),
});

export const ResetMontagePlanResponseSchema = z
  .object({
    reset: z.boolean().optional(),
    can_undo_montage_plan: z.boolean().optional(),
    intention_montage_fr: z.string().optional(),
    episode: EpisodeDetailResponseSchema.nullable().optional(),
  })
  .loose();

export const UpdateProjectDefaultFabricationModeResponseSchema = z
  .object({
    updated: z.boolean().optional(),
    project_id: z.string().min(1),
    default_fabrication_mode: DefaultFabricationModeSchema.nullable(),
  })
  .loose();

export const UpdateEpisodeDefaultFabricationModeResponseSchema = z
  .object({
    updated: z.boolean().optional(),
    project_id: z.string().min(1),
    episode_id: z.string().min(1),
    default_fabrication_mode: DefaultFabricationModeSchema.nullable(),
    project_default_fabrication_mode: DefaultFabricationModeSchema.nullable().optional(),
    plans: z.array(EpisodePlanSchema).optional(),
  })
  .loose();

export const ResetFabricationOverridesResponseSchema = z
  .object({
    reset: z.boolean().optional(),
    reset_count: z.number().int().nonnegative().optional(),
    plans: z.array(EpisodePlanSchema).optional(),
  })
  .loose();

export const MontagePlanConflict422Schema = z.object({
  error: z.literal("validation_error"),
  code: z.literal("ERR_H_CONFLICT_CHEVAUCHEMENT_RESPIRATION"),
  message: z.string().min(1),
});

export const Lot1aV13ContractSchema = z.object({
  cd_18_lipsync: z.object({
    routes: z.object({
      delete_lipsync_version: z.array(z.string().min(1)),
    }),
    delete_response_fields: z.array(z.string().min(1)),
    select_response_fields: z.array(z.string().min(1)),
    scanner_rule: z.string().min(1),
    boot_cleanup: z.object({
      patterns: z.array(z.string().min(1)),
      protected: z.array(z.string().min(1)),
    }),
    job_summary_examples: z.record(z.string(), z.string()),
  }),
  cd_19_montage_h: z.object({
    error_code: z.literal("ERR_H_CONFLICT_CHEVAUCHEMENT_RESPIRATION"),
    http_status: z.literal(422),
    rejected_message_fr: z.string().min(1),
    routes: z.object({
      reset: z.array(z.string().min(1)),
    }),
    reset_neutral_values: z.object({
      scene: z.record(z.string(), z.string()),
      clip: z.record(z.string(), z.string()),
      preserved: z.array(z.string().min(1)),
    }),
    direct_edit: z.string().min(1),
  }),
  cd_17_fabrication: z.object({
    allowed_values: z.array(DefaultFabricationModeSchema),
    resolution: z.string().min(1),
    resolution_examples: z.record(z.string(), DefaultFabricationModeSchema),
    routes: z.object({
      project_default: z.array(z.string().min(1)),
      episode_default: z.array(z.string().min(1)),
      clip_override: z.array(z.string().min(1)),
      reset_overrides: z.array(z.string().min(1)),
    }),
    exposed_fields: z.object({
      project: z.array(z.string().min(1)),
      episode: z.array(z.string().min(1)),
      plan: z.array(z.string().min(1)),
    }),
  }),
});

export const NativeAudioGuardSampleSchema = z.object({
  allowed: z.boolean(),
  effective_volume: z.number().min(0).max(1),
  blocked_reason_fr: z.string().nullable(),
  duplicate_sfx_warning: z.boolean(),
  duplicate_sfx_ids: z.array(z.string()),
  warning_fr: z.string().nullable(),
});

export const Lot2aV13ContractSchema = z.object({
  schema_version: z.literal("v1.3-lot2a"),
  two_bus_audio: z.object({
    buses: z.tuple([z.literal("amb_bus"), z.literal("sfx_spot_bus")]),
    amb_bus_sources: z.array(z.string().min(1)),
    amb_bus_sidechain: z.boolean(),
    sidechain_amb_ratio: z.number().positive(),
    sidechain_amb_threshold: z.number().positive(),
    sidechain_amb_attack_ms: z.number().nonnegative(),
    sidechain_amb_release_ms: z.number().nonnegative(),
    ramp_sec: z.number().nonnegative(),
    sfx_spot_bus_sidechain: z.literal(false),
    sfx_categories: z.tuple([z.literal("ambiance"), z.literal("ponctuel")]),
    clip_offset_field: z.literal("offset_sec"),
    category_deduction_samples: z.object({
      scene_scope: SfxCategorySchema,
      ambient_keyword: SfxCategorySchema,
      spot_default: SfxCategorySchema,
    }),
    offset_clamp_sample: z.number().nonnegative(),
  }),
  native_audio_guard: z.object({
    default_volume: z.literal(0),
    allowed_on_spoken_plan: z.literal(false),
    anti_duplicate_sfx_guard: z.literal(true),
    sample_spoken_blocked: NativeAudioGuardSampleSchema,
    sample_silent_with_sfx_warning: NativeAudioGuardSampleSchema,
  }),
  non_destructive_trim: z.object({
    non_destructive: z.literal(true),
    fields: z.tuple([z.literal("trim_start_sec"), z.literal("trim_end_sec")]),
    voice_margin_sec: z.number().positive(),
    auto_trim_enabled: z.literal(false),
    invalidates_scenes_cache: z.literal(true),
    invalidates_lipsync: z.literal(false),
    routes: z.array(z.string().min(1)).min(1),
  }),
  tts_prosody: z.object({
    silent_translation: z.literal(true),
    new_ui_level1_controls: z.literal(0),
    samples: z.record(z.string(), z.string()),
  }),
  effective_fabrication_mode_wiring: z.object({
    consumers: z.array(z.string().min(1)).min(1),
    cli_flag: z.string().min(1),
    backward_compatible: z.literal(true),
  }),
});

export const Lot3aV13ContractSchema = z.object({
  schema_version: z.literal("v1.3-lot3a"),
  lint_codes: z.array(FlowPromptLintCodeSchema).min(6),
  lint_non_blocking: z.literal(true),
  continuity_scope: z.tuple([
    z.literal("projet"),
    z.literal("episode"),
    z.literal("scene"),
    z.literal("triplet_n_minus_1_n_n_plus_1"),
  ]),
  flow_modes: z.tuple([
    z.literal("frames_to_video"),
    z.literal("ingredients_to_video"),
  ]),
  end_frame_supported: z.literal(true),
  end_frame_field: z.literal("use_next_clip_end_frame"),
  eight_view_sheet_requires_real_test: z.literal(true),
  default_turnaround_views: z.literal(4),
  default_sound_dialogue_block: z.literal(false),
  prompt_sections: z.array(z.string().min(1)).min(4),
  sample_clean_lint_count: z.literal(0),
  sample_dirty_lint_codes: z.array(FlowPromptLintCodeSchema).min(1),
});

export const Lot4aV13ContractSchema = z.object({
  schema_version: z.literal("v1.3-lot4a"),
  qc_local_only: z.literal(true),
  visual_ai_review_enabled: z.literal(false),
  qc_triplet_frames: z.tuple([
    z.literal("start"),
    z.literal("middle"),
    z.literal("end"),
  ]),
  scene_preview_supported: z.literal(true),
  scene_preview_route: z.literal(
    "POST /api/projects/{project_id}/episodes/{episode_id}/scenes/{scene_id}/render/preview",
  ),
  scene_preview_payload_route: z
    .literal(
      "POST /api/projects/{project_id}/episodes/{episode_id}/render/preview",
    )
    .optional(),
  animatic_preview_fallback: z.literal(true),
  animatic_allowed_on_final: z.literal(false),
  inter_scene_warnings_non_blocking: z.literal(true),
  luminance_jump_threshold: z.number().positive().optional(),
  histogram_jump_threshold: z.number().positive().optional(),
  sample_luminance_jump_codes: z.array(z.string().min(1)).min(1).optional(),
  sample_inter_scene_warning_codes: z.array(z.string().min(1)).min(1).optional(),
  sample_timecode_label: z.string().regex(/^\d{2}:\d{2}$/).optional(),
});

export const AcceptedUploadImageFormatSchema = z.enum(["png", "jpg", "jpeg", "webp"]);

export const V131ImportEndframeContractSchema = z.object({
  schema_version: z.literal("v1.3.1"),
  accepted_image_formats: z.array(AcceptedUploadImageFormatSchema).min(1),
  max_upload_bytes: z.number().int().positive(),
  upload_content_types: z.array(z.enum(["multipart/form-data", "application/json"])).min(1),
  end_frame_priority: z.tuple([
    z.literal("clip_end_keyframe"),
    z.literal("next_clip_keyframe"),
  ]),
  routes: z.object({
    upload_reference: z.array(z.string().min(1)).min(1),
    upload_keyframe: z.array(z.string().min(1)).min(1),
    upload_end_keyframe: z.array(z.string().min(1)).min(1),
    generate_end_keyframe: z.array(z.string().min(1)).min(1),
    select_end_keyframe: z.array(z.string().min(1)).min(1),
    validate_end_keyframe: z.array(z.string().min(1)).min(1),
    delete_end_keyframe_version: z.array(z.string().min(1)).min(1),
  }),
});

export const UploadEpisodeReferenceResponseSchema = z.object({
  uploaded: z.boolean().optional(),
  generated: z.boolean().optional(),
  version_created: z.number().int().positive().optional(),
  sha256: z.string().min(1).optional(),
  reference: EpisodeReferenceSchema,
});

export const UploadClipKeyframeResponseSchema = z.object({
  uploaded: z.boolean().optional(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  plan_id: z.string().min(1),
  clip_code: z.string().min(1),
  keyframe_rel_path: z.string().min(1),
  keyframe_media_url: z.string(),
  stale_rush: z.boolean().optional(),
  version: z.number().int().positive().optional(),
  created_version_id: z.string().optional(),
  keyframe_validated: z.boolean().optional(),
  validated_keyframe_version_id: z.union([z.string(), z.number().int().nonnegative()]).nullable().optional(),
  active_keyframe_version_id: z.union([z.string(), z.number().int().nonnegative()]).nullable().optional(),
  active_keyframe_index: z.number().int().nonnegative().optional(),
  sha256: z.string().min(1).optional(),
  versions: ClipVersionSlotSchema,
});

export const EndKeyframeMutationResponseSchema = z.object({
  uploaded: z.boolean().optional(),
  generated: z.boolean().optional(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  plan_id: z.string().min(1),
  clip_code: z.string().min(1),
  has_end_keyframe: z.boolean().optional(),
  end_keyframe_rel_path: z.string().nullable(),
  end_keyframe_media_url: z.string().nullable(),
  end_keyframe_validated: z.boolean().optional(),
  validated_end_keyframe_version_id: z.union([z.string(), z.number().int().nonnegative()]).nullable().optional(),
  active_end_keyframe_version_id: z.union([z.string(), z.number().int().nonnegative()]).nullable().optional(),
  active_end_keyframe_index: z.number().int().nonnegative().optional(),
  stale_rush: z.boolean().optional(),
  version: z.number().int().positive().optional(),
  created_version_id: z.string().optional(),
  sha256: z.string().min(1).optional(),
  versions: ClipVersionSlotSchema,
});

export const SelectEndKeyframeVersionResponseSchema = z.object({
  updated: z.boolean(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  plan_id: z.string().min(1),
  clip_code: z.string().min(1),
  has_end_keyframe: z.boolean().optional(),
  end_keyframe_rel_path: z.string().nullable(),
  end_keyframe_media_url: z.string().nullable(),
  end_keyframe_validated: z.boolean().optional(),
  validated_end_keyframe_version_id: z.union([z.string(), z.number().int().nonnegative()]).nullable().optional(),
  active_end_keyframe_version_id: z.union([z.string(), z.number().int().nonnegative()]).nullable().optional(),
  active_end_keyframe_index: z.number().int().nonnegative().optional(),
  stale_rush: z.boolean().optional(),
  versions: ClipVersionSlotSchema,
});

export const ValidateClipEndKeyframeResponseSchema = z.object({
  updated: z.boolean(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  plan_id: z.string().min(1),
  clip_code: z.string().min(1),
  has_end_keyframe: z.boolean().optional(),
  end_keyframe_validated: z.boolean(),
  validated_end_keyframe_version_id: z.union([z.string(), z.number().int().nonnegative()]).nullable().optional(),
  active_end_keyframe_version_id: z.union([z.string(), z.number().int().nonnegative()]).nullable().optional(),
  end_keyframe_rel_path: z.string().nullable(),
  end_keyframe_media_url: z.string().nullable(),
  stale_rush: z.boolean().optional(),
  versions: ClipVersionSlotSchema,
});

export const DeleteClipEndKeyframeVersionResponseSchema = z.object({
  deleted: z.boolean(),
  project_id: z.string().min(1),
  episode_id: z.string().min(1),
  plan_id: z.string().min(1),
  clip_code: z.string().min(1),
  deleted_version: z.number().int().positive().optional(),
  deleted_version_id: z.string(),
  deleted_rel_path: z.string().optional(),
  has_end_keyframe: z.boolean().optional(),
  end_keyframe_validated: z.boolean(),
  validated_end_keyframe_version_id: z.union([z.string(), z.number().int().nonnegative()]).nullable().optional(),
  active_end_keyframe_version_id: z.union([z.string(), z.number().int().nonnegative()]).nullable().optional(),
  active_end_keyframe_index: z.number().int().nonnegative().optional(),
  end_keyframe_rel_path: z.string().nullable(),
  end_keyframe_media_url: z.string().nullable(),
  versions: ClipVersionSlotSchema,
});

export type AcceptedUploadImageFormat = z.infer<typeof AcceptedUploadImageFormatSchema>;
export type V131ImportEndframeContract = z.infer<typeof V131ImportEndframeContractSchema>;
export type UploadEpisodeReferenceResponse = z.infer<typeof UploadEpisodeReferenceResponseSchema>;
export type UploadClipKeyframeResponse = z.infer<typeof UploadClipKeyframeResponseSchema>;
export type EndKeyframeMutationResponse = z.infer<typeof EndKeyframeMutationResponseSchema>;
export type SelectEndKeyframeVersionResponse = z.infer<typeof SelectEndKeyframeVersionResponseSchema>;
export type ValidateClipEndKeyframeResponse = z.infer<typeof ValidateClipEndKeyframeResponseSchema>;
export type DeleteClipEndKeyframeVersionResponse = z.infer<typeof DeleteClipEndKeyframeVersionResponseSchema>;

export type FlowMode = z.infer<typeof FlowModeSchema>;
export type FlowPromptLintCode = z.infer<typeof FlowPromptLintCodeSchema>;
export type FlowPromptLintWarning = z.infer<typeof FlowPromptLintWarningSchema>;
export type Lot3aV13Contract = z.infer<typeof Lot3aV13ContractSchema>;
export type Lot4aV13Contract = z.infer<typeof Lot4aV13ContractSchema>;

export type SfxCategory = z.infer<typeof SfxCategorySchema>;
export type DefaultFabricationMode = z.infer<typeof DefaultFabricationModeSchema>;
export type DeleteClipLipsyncVersionResponse = z.infer<typeof DeleteClipLipsyncVersionResponseSchema>;
export type ResetMontagePlanResponse = z.infer<typeof ResetMontagePlanResponseSchema>;
export type UpdateProjectDefaultFabricationModeResponse = z.infer<
  typeof UpdateProjectDefaultFabricationModeResponseSchema
>;
export type UpdateEpisodeDefaultFabricationModeResponse = z.infer<
  typeof UpdateEpisodeDefaultFabricationModeResponseSchema
>;
export type ResetFabricationOverridesResponse = z.infer<typeof ResetFabricationOverridesResponseSchema>;
export type MontagePlanConflict422 = z.infer<typeof MontagePlanConflict422Schema>;
export type Lot1aV13Contract = z.infer<typeof Lot1aV13ContractSchema>;
export type Lot2aV13Contract = z.infer<typeof Lot2aV13ContractSchema>;

export type HealthResponse = z.infer<typeof HealthResponseSchema>;
export type MirrorSync = z.infer<typeof MirrorSyncSchema>;
export type PreflightResponse = z.infer<typeof PreflightResponseSchema>;
export type CompanionProject = z.infer<typeof CompanionProjectSchema>;
export type ProjectsResponse = z.infer<typeof ProjectsResponseSchema>;
export type EpisodeStatus = z.infer<typeof EpisodeStatusSchema>;
export type EpisodeSummary = z.infer<typeof EpisodeSummarySchema>;
export type EpisodesResponse = z.infer<typeof EpisodesResponseSchema>;
export type VoiceFit = z.infer<typeof VoiceFitSchema>;
export type ClipVersionSlot = z.infer<typeof ClipVersionSlotSchema>;
export type ClipVersionsBundle = z.infer<typeof ClipVersionsBundleSchema>;
export type EpisodeScene = z.infer<typeof EpisodeSceneSchema>;
export type MusicTake = z.infer<typeof MusicTakeSchema>;
export type MusicSegment = z.infer<typeof MusicSegmentSchema>;
export type SfxScope = z.infer<typeof SfxScopeSchema>;
export type EpisodeSfxItem = z.infer<typeof EpisodeSfxItemSchema>;
export type EpisodePlan = z.infer<typeof EpisodePlanSchema>;
export type EpisodeDetailResponse = z.infer<typeof EpisodeDetailResponseSchema>;
export type BibleEntity = z.infer<typeof BibleEntitySchema>;
export type BibleElement = z.infer<typeof BibleElementSchema>;
export type BibleVisualRefItem = z.infer<typeof BibleVisualRefItemSchema>;
export type BibleSummaryResponse = z.infer<typeof BibleSummaryResponseSchema>;
export type JobMetadata = z.infer<typeof JobMetadataSchema>;
export type Job = z.infer<typeof JobSchema>;
export type JobsListResponse = z.infer<typeof JobsListResponseSchema>;
export type ContractDump = z.infer<typeof ContractDumpSchema>;
export type VideoSnapshot = z.infer<typeof VideoSnapshotSchema>;
export type VersionedAssetEntry = z.infer<typeof VersionedAssetEntrySchema>;
export type DraftMoodboard = z.infer<typeof DraftMoodboardSchema>;
export type DraftConcreteImpact = z.infer<typeof DraftConcreteImpactSchema>;
export type DraftUniverse = z.infer<typeof DraftUniverseSchema>;
export type DraftUniversesListResponse = z.infer<typeof DraftUniversesListResponseSchema>;
export type DeleteDraftUniverseResponse = z.infer<typeof DeleteDraftUniverseResponseSchema>;
export type DraftMoodboardGenerateResponse = z.infer<typeof DraftMoodboardGenerateResponseSchema>;
export type ValidateDraftUniverseResponse = z.infer<typeof ValidateDraftUniverseResponseSchema>;
export type EpisodeImportDraftTarget = z.infer<typeof EpisodeImportDraftTargetSchema>;
export type EpisodeImportFileItem = z.infer<typeof EpisodeImportFileItemSchema>;
export type EpisodeImportsListResponse = z.infer<typeof EpisodeImportsListResponseSchema>;
export type EpisodeImportPreviewResponse = z.infer<typeof EpisodeImportPreviewResponseSchema>;
export type EpisodeImportExecutedResponse = z.infer<typeof EpisodeImportExecutedResponseSchema>;
export type EpisodeImportsContract = z.infer<typeof EpisodeImportsContractSchema>;
export type CompileFrToEnResponse = z.infer<typeof CompileFrToEnResponseSchema>;
export type EpisodeReference = z.infer<typeof EpisodeReferenceSchema>;
export type EpisodeReferencesListResponse = z.infer<typeof EpisodeReferencesListResponseSchema>;
export type GenerateEpisodeReferenceResponse = z.infer<typeof GenerateEpisodeReferenceResponseSchema>;
export type PatchEpisodeReferenceResponse = z.infer<typeof PatchEpisodeReferenceResponseSchema>;
export type DeleteEpisodeReferenceResponse = z.infer<typeof DeleteEpisodeReferenceResponseSchema>;
export type VoiceTestResponse = z.infer<typeof VoiceTestResponseSchema>;
export type SnapshotExportResponse = z.infer<typeof SnapshotExportResponseSchema>;
export type PatchProjectArchivedResponse = z.infer<typeof PatchProjectArchivedResponseSchema>;
export type CreateEpisodeResponse = z.infer<typeof CreateEpisodeResponseSchema>;
export type StoryDocumentEntry = z.infer<typeof StoryDocumentEntrySchema>;
export type EpisodeStoryResponse = z.infer<typeof EpisodeStoryResponseSchema>;
export type SaveEpisodeStoryResponse = z.infer<typeof SaveEpisodeStoryResponseSchema>;
export type SfxLibraryItem = z.infer<typeof SfxLibraryItemSchema>;
export type SfxLibraryFamily = z.infer<typeof SfxLibraryFamilySchema>;
export type SfxLibraryResponse = z.infer<typeof SfxLibraryResponseSchema>;
export type AddSfxToLibraryResponse = z.infer<typeof AddSfxToLibraryResponseSchema>;
export type WaveformResponse = z.infer<typeof WaveformResponseSchema>;
export type CreateSceneResponse = z.infer<typeof CreateSceneResponseSchema>;
export type UpdateSceneResponse = z.infer<typeof UpdateSceneResponseSchema>;
export type CreateClipResponse = z.infer<typeof CreateClipResponseSchema>;
export type UpdateClipResponse = z.infer<typeof UpdateClipResponseSchema>;
export type RegenerateKeyframeResponse = z.infer<typeof RegenerateKeyframeResponseSchema>;
export type SelectKeyframeVersionResponse = z.infer<typeof SelectKeyframeVersionResponseSchema>;
export type RegenerateVoiceResponse = z.infer<typeof RegenerateVoiceResponseSchema>;
export type SelectVoiceVersionResponse = z.infer<typeof SelectVoiceVersionResponseSchema>;
export type DiscardClipResponse = z.infer<typeof DiscardClipResponseSchema>;
export type RestoreClipResponse = z.infer<typeof RestoreClipResponseSchema>;
export type MusicSegmentCreateResponse = z.infer<typeof MusicSegmentCreateResponseSchema>;
export type MusicSegmentUpdateResponse = z.infer<typeof MusicSegmentUpdateResponseSchema>;
export type MusicSegmentGenerateResponse = z.infer<typeof MusicSegmentGenerateResponseSchema>;
export type MusicSegmentDeleteResponse = z.infer<typeof MusicSegmentDeleteResponseSchema>;
export type EpisodeSfxCreateResponse = z.infer<typeof EpisodeSfxCreateResponseSchema>;
export type EpisodeSfxUpdateResponse = z.infer<typeof EpisodeSfxUpdateResponseSchema>;
export type EpisodeSfxDeleteResponse = z.infer<typeof EpisodeSfxDeleteResponseSchema>;
export type EpisodeDuplicateResponse = z.infer<typeof EpisodeDuplicateResponseSchema>;
export type VideoReadiness = z.infer<typeof VideoReadinessSchema>;
export type FlowInboxItem = z.infer<typeof FlowInboxItemSchema>;
export type FlowInboxResponse = z.infer<typeof FlowInboxResponseSchema>;
export type FlowCardResponse = z.infer<typeof FlowCardResponseSchema>;
export type ImportClipRushResponse = z.infer<typeof ImportClipRushResponseSchema>;
export type SelectClipRushVersionResponse = z.infer<typeof SelectClipRushVersionResponseSchema>;
export type SelectClipLipsyncVersionResponse = z.infer<typeof SelectClipLipsyncVersionResponseSchema>;
export type AcknowledgeClipLipsyncResponse = z.infer<typeof AcknowledgeClipLipsyncResponseSchema>;
export type ImportClipLipsyncResponse = z.infer<typeof ImportClipLipsyncResponseSchema>;
export type VideoJob = z.infer<typeof VideoJobSchema>;
export type FilmRenderItem = z.infer<typeof FilmRenderItemSchema>;
export type FilmPreviewItem = z.infer<typeof FilmPreviewItemSchema>;
export type BlockingLipsyncClip = z.infer<typeof BlockingLipsyncClipSchema>;
export type FilmQcMouthAlert = z.infer<typeof FilmQcMouthAlertSchema>;
export type FilmQcLuminanceWarning = z.infer<typeof FilmQcLuminanceWarningSchema>;
export type FilmQcContactSheet = z.infer<typeof FilmQcContactSheetSchema>;
export type FilmScenePreviewItem = z.infer<typeof FilmScenePreviewItemSchema>;
export type InterSceneWarning = z.infer<typeof InterSceneWarningSchema>;
export type AnimaticPreviewSummary = z.infer<typeof AnimaticPreviewSummarySchema>;
export type FilmQcDiagnostic = z.infer<typeof FilmQcDiagnosticSchema>;
export type FilmCachedScene = z.infer<typeof FilmCachedSceneSchema>;
export type FilmScenesCache = z.infer<typeof FilmScenesCacheSchema>;
export type FilmChapter = z.infer<typeof FilmChapterSchema>;
export type FilmStateResponse = z.infer<typeof FilmStateResponseSchema>;
export type RenderFinal409Error = z.infer<typeof RenderFinal409ErrorSchema>;
export type BibleCandidateRef = z.infer<typeof BibleCandidateRefSchema>;
export type BibleCandidateNote = z.infer<typeof BibleCandidateNoteSchema>;
export type TempInventoryCategoryStats = z.infer<typeof TempInventoryCategoryStatsSchema>;
export type TempInventoryFile = z.infer<typeof TempInventoryFileSchema>;
export type TempInventory = z.infer<typeof TempInventorySchema>;
export type LatestStagingLot = z.infer<typeof LatestStagingLotSchema>;
export type ClosureStateResponse = z.infer<typeof ClosureStateResponseSchema>;
export type BibleDryRunResult = z.infer<typeof BibleDryRunResultSchema>;
export type CloseWithBibleResponse = z.infer<typeof CloseWithBibleResponseSchema>;
export type CloseWithoutBibleResponse = z.infer<typeof CloseWithoutBibleResponseSchema>;
export type RecycleBinResult = z.infer<typeof RecycleBinResultSchema>;
export type DeleteClipRushVersionResponse = z.infer<typeof DeleteClipRushVersionResponseSchema>;
export type LipsyncBatch409Error = z.infer<typeof LipsyncBatch409ErrorSchema>;
export type CleanupTempResponse = z.infer<typeof CleanupTempResponseSchema>;
export type ReopenEpisodeResponse = z.infer<typeof ReopenEpisodeResponseSchema>;
export type ExtractKeyframeFromPreviousResponse = z.infer<typeof ExtractKeyframeFromPreviousResponseSchema>;
export type ClipVideoTrimResponse = z.infer<typeof ClipVideoTrimResponseSchema>;
export type ImageRetouchResponse = z.infer<typeof ImageRetouchResponseSchema>;
export type EpisodeReferenceVariant = z.infer<typeof EpisodeReferenceVariantSchema>;
export type EpisodeReferenceVariantsListResponse = z.infer<typeof EpisodeReferenceVariantsListResponseSchema>;
export type CreateEpisodeReferenceVariantResponse = z.infer<typeof CreateEpisodeReferenceVariantResponseSchema>;
export type SceneKeyframesBatchErrorItem = z.infer<typeof SceneKeyframesBatchErrorItemSchema>;
export type SceneKeyframesBatchResult = z.infer<typeof SceneKeyframesBatchResultSchema>;
export type SceneKeyframesBatchJobMetadata = z.infer<typeof SceneKeyframesBatchJobMetadataSchema>;
export type SceneKeyframesBatchJob = z.infer<typeof SceneKeyframesBatchJobSchema>;
export type SceneKeyframesBatch409Error = z.infer<typeof SceneKeyframesBatch409ErrorSchema>;
export type SceneKeyframesBatchContract = z.infer<typeof SceneKeyframesBatchContractSchema>;
export type MergedVoiceCastingEntry = z.infer<typeof MergedVoiceCastingEntrySchema>;
export type VoiceStatus = z.infer<typeof VoiceStatusSchema>;
export type AudioBadgeMode = z.infer<typeof AudioBadgeModeSchema>;
export type ResolvedVoiceSource = z.infer<typeof ResolvedVoiceSourceSchema>;
export type UpdateEpisodeVoiceCastingResponse = z.infer<typeof UpdateEpisodeVoiceCastingResponseSchema>;
export type GenerateMissingVoicesResponse = z.infer<typeof GenerateMissingVoicesResponseSchema>;
export type InspirationImageItem = z.infer<typeof InspirationImageItemSchema>;
export type EpisodeInspirationsListResponse = z.infer<typeof EpisodeInspirationsListResponseSchema>;
export type AddEpisodeInspirationResponse = z.infer<typeof AddEpisodeInspirationResponseSchema>;
export type DeleteEpisodeInspirationResponse = z.infer<typeof DeleteEpisodeInspirationResponseSchema>;
export type PlanEntreeEnCours = z.infer<typeof PlanEntreeEnCoursSchema>;
export type FlowAttachmentItem = z.infer<typeof FlowAttachmentItemSchema>;
export type UsedKeyframeInput = z.infer<typeof UsedKeyframeInputSchema>;
export type UnifiedKeyframeGenerateResponse = z.infer<typeof UnifiedKeyframeGenerateResponseSchema>;
export type TransitionMontageH = z.infer<typeof TransitionMontageHSchema>;
export type IntensiteMusicaleH = z.infer<typeof IntensiteMusicaleHSchema>;
export type ChevauchementSonoreH = z.infer<typeof ChevauchementSonoreHSchema>;
export type RespirationH = z.infer<typeof RespirationHSchema>;
export type AccentMusicalH = z.infer<typeof AccentMusicalHSchema>;
export type MontagePlanChangeItem = z.infer<typeof MontagePlanChangeItemSchema>;
export type MontagePlanSceneState = z.infer<typeof MontagePlanSceneStateSchema>;
export type MontagePlanPlanState = z.infer<typeof MontagePlanPlanStateSchema>;
export type MontagePlanState = z.infer<typeof MontagePlanStateSchema>;
export type MontagePlanPatchScene = z.infer<typeof MontagePlanPatchSceneSchema>;
export type MontagePlanPatchPlan = z.infer<typeof MontagePlanPatchPlanSchema>;
export type MontagePlanPatch = z.infer<typeof MontagePlanPatchSchema>;
export type UpdateMontagePlanResponse = z.infer<typeof UpdateMontagePlanResponseSchema>;
export type ProposeMontagePlanAiResponse = z.infer<typeof ProposeMontagePlanAiResponseSchema>;
export type UndoMontagePlanResponse = z.infer<typeof UndoMontagePlanResponseSchema>;
export type Lot2aV12Contract = z.infer<typeof Lot2aV12ContractSchema>;
export type Lot3aV12Contract = z.infer<typeof Lot3aV12ContractSchema>;
export type Lot4aV12Contract = z.infer<typeof Lot4aV12ContractSchema>;
export type Lot5aV121Contract = z.infer<typeof Lot5aV121ContractSchema>;
export type ValidatedKeyframeClip = z.infer<typeof ValidatedKeyframeClipSchema>;
export type ValidateEpisodeReferenceResponse = z.infer<typeof ValidateEpisodeReferenceResponseSchema>;
export type DeleteEpisodeReferenceVersionResponse = z.infer<typeof DeleteEpisodeReferenceVersionResponseSchema>;
export type ValidateClipKeyframeResponse = z.infer<typeof ValidateClipKeyframeResponseSchema>;
export type DeleteClipKeyframeVersionResponse = z.infer<typeof DeleteClipKeyframeVersionResponseSchema>;

export type FabricationModeV14 = z.infer<typeof FabricationModeV14Schema>;
export type SheetMode = z.infer<typeof SheetModeSchema>;
export type TargetToolV14 = z.infer<typeof TargetToolV14Schema>;
export type RaccordSceneMode = z.infer<typeof RaccordSceneModeSchema>;
export type CartonStyle = z.infer<typeof CartonStyleSchema>;
export type CameraMovement = z.infer<typeof CameraMovementSchema>;
export type CameraMovementsResponse = z.infer<typeof CameraMovementsResponseSchema>;
export type SceneRush = z.infer<typeof SceneRushSchema>;
export type IngredientRef = z.infer<typeof IngredientRefSchema>;
export type ActingCharacterMotive = z.infer<typeof ActingCharacterMotiveSchema>;
export type ActingNotes = z.infer<typeof ActingNotesSchema>;
export type VoiceRescue = z.infer<typeof VoiceRescueSchema>;
export type ScenePromptResult = z.infer<typeof ScenePromptResultSchema>;
export type CartonCard = z.infer<typeof CartonCardSchema>;
export type CartonsConfig = z.infer<typeof CartonsConfigSchema>;
export type BlockingSceneCompleteItem = z.infer<typeof BlockingSceneCompleteItemSchema>;
export type UpdateSceneSettingsResponse = z.infer<typeof UpdateSceneSettingsResponseSchema>;
export type SceneRushMutationResponse = z.infer<typeof SceneRushMutationResponseSchema>;
export type ExportIngredientsPackResponse = z.infer<typeof ExportIngredientsPackResponseSchema>;
export type SceneVoiceRescueResponse = z.infer<typeof SceneVoiceRescueResponseSchema>;
export type UpdateEpisodeCartonsResponse = z.infer<typeof UpdateEpisodeCartonsResponseSchema>;
export type V14SceneCompleteContract = z.infer<typeof V14SceneCompleteContractSchema>;
