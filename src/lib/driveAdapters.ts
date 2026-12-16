import type {
  BibleElement,
  BibleSummaryResponse,
  BibleVisualRefItem,
  EpisodeDetailResponse,
  EpisodePlan,
  EpisodeReference,
  EpisodeScene,
  EpisodeStoryResponse,
  EpisodesResponse,
  FilmChapter,
  FilmRenderItem,
  FilmStateResponse,
  ProjectsResponse,
  VideoReadiness,
  VideoSnapshot,
} from "../contracts/companionSchemas";

type SnapshotPlanInput = VideoSnapshot["projects"][number]["episodes"][number]["plans"][number];

const READONLY_STORY_ARTEFACTS = [
  "BATCH_GENERATION_FLOW.md",
  "QC_REPORT.md",
  "ADR_PLAN_DE_REVUE.md",
  "charte_graphique.md",
];

function mapSnapshotPlan(p: SnapshotPlanInput): EpisodePlan {
  return {
    index_1based: p.index_1based,
    index_c: p.index_c,
    clip_code: p.clip_code ?? p.index_c,
    plan_id: p.plan_id,
    source_external_id: p.source_external_id ?? null,
    scene_id: p.scene_id,
    acte: p.acte,
    titre: p.titre ?? null,
    statut_sync: p.statut_sync,
    is_cut: p.is_cut,
    niveau_fabrication: p.niveau_fabrication,
    cadrage_lip_sync: p.cadrage_lip_sync,
    face_side: p.face_side,
    audio_natif_volume: p.audio_natif_volume ?? 0,
    has_audio: p.has_audio ?? (p.has_flow_rush || p.has_lipsync),
    duree_estimee_sec: p.duree_estimee_sec,
    duree_cible_sec: p.duree_cible_sec ?? p.duree_estimee_sec,
    duree_rush_reelle_sec: p.duree_rush_reelle_sec,
    trim_start_sec: p.trim_start_sec ?? null,
    trim_end_sec: p.trim_end_sec ?? null,
    duree_audio_reelle_sec: p.duree_audio_reelle_sec,
    duree_audio_sec: p.duree_audio_sec ?? p.duree_audio_reelle_sec ?? 0,
    palier_flow_sec: p.palier_flow_sec,
    description_visuelle: p.description_visuelle,
    description_fr: p.description_fr ?? p.description_visuelle,
    prompt_visuel_fr: p.prompt_visuel_fr ?? null,
    prompt_image_en: p.prompt_image_en ?? null,
    prompt_video_en: p.prompt_video_en ?? null,
    camera: p.camera ?? null,
    type_plan: p.type_plan ?? null,
    actions_personnages: p.actions_personnages ?? null,
    humeur: p.humeur ?? null,
    personnages_presents: p.personnages_presents ?? [],
    variantes_personnages: p.variantes_personnages ?? [],
    variantes_etat_ids: p.variantes_etat_ids ?? [],
    entrees_en_cours_de_plan: p.entrees_en_cours_de_plan ?? [],
    raccord_plan_precedent: p.raccord_plan_precedent ?? null,
    visage_locuteur_degage: p.visage_locuteur_degage ?? null,
    est_plan_maitre: p.est_plan_maitre ?? false,
    personnage: p.personnage ?? null,
    decor_id: p.decor_id ?? null,
    elements_presents: p.elements_presents ?? [],
    flow_extra_reference_ids: p.flow_extra_reference_ids ?? [],
    flow_extra_inspiration_ids: p.flow_extra_inspiration_ids ?? [],
    dialogue: p.dialogue ?? p.dialogues[0]?.replique ?? p.voix_off ?? "",
    emotion_vocale: p.emotion_vocale ?? null,
    voix_off: p.voix_off,
    dialogues: p.dialogues,
    bruitages_sfx: p.bruitages_sfx ?? null,
    continuite_sfx: p.continuite_sfx ?? null,
    intention_musicale: p.intention_musicale ?? null,
    transition_montage: p.transition_montage ?? "coupe_franche",
    chevauchement_sonore: p.chevauchement_sonore ?? "aucun",
    respiration: p.respiration ?? "normale",
    accent_musical: p.accent_musical ?? "heriter_scene",
    voice_fit: p.voice_fit,
    has_keyframe: p.has_keyframe,
    keyframe_rel_path: p.keyframe_rel_path,
    keyframe_media_url: p.keyframe_media_url ?? null,
    active_keyframe_version_id: p.active_keyframe_version_id ?? p.versions?.keyframe?.active_version ?? null,
    active_keyframe_index: p.active_keyframe_index ?? p.versions?.keyframe?.active_index ?? 0,
    can_lipsync: p.can_lipsync,
    lipsync_disabled_reason_fr: p.lipsync_disabled_reason_fr ?? null,
    can_extract_last_frame: p.can_extract_last_frame,
    last_frame_disabled_reason_fr: p.last_frame_disabled_reason_fr ?? null,
    has_flow_rush: p.has_flow_rush,
    flow_rush_rel_path: p.flow_rush_rel_path,
    flow_rush_media_url: p.flow_rush_media_url ?? null,
    video_source_url: p.video_source_url ?? null,
    stale_rush: p.stale_rush,
    stale_lipsync: p.stale_lipsync ?? false,
    lipsync_required: p.lipsync_required,
    has_lipsync: p.has_lipsync,
    lipsync_rel_path: p.lipsync_rel_path,
    lipsync_media_url: p.lipsync_media_url ?? null,
    lipsync_url: p.lipsync_url ?? null,
    has_before_after: p.has_before_after ?? Boolean(p.has_flow_rush && p.has_lipsync),
    lipsync_qc_png_rel_path: p.lipsync_qc_png_rel_path,
    lipsync_qc_verdict: p.lipsync_qc_verdict,
    audio_rel_paths: p.audio_rel_paths,
    voice_url: p.voice_url ?? null,
    voice_status: p.voice_status,
    audio_badge_mode: p.audio_badge_mode,
    resolved_voice_name: p.resolved_voice_name ?? null,
    resolved_voice_source: p.resolved_voice_source,
    resolved_speaker_label: p.resolved_speaker_label ?? null,
    sfx_rel_path: p.sfx_rel_path,
    versions: p.versions,
  };
}

export function computeVideoReadiness(plans: EpisodePlan[]): VideoReadiness {
  let activeClips = 0;
  let readyClips = 0;
  let missingRushes = 0;
  let staleRushes = 0;
  let missingLipsync = 0;
  let staleLipsync = 0;

  let eligibleLipsyncCount = 0;

  for (const plan of plans) {
    if (plan.is_cut || plan.statut_sync === "COUPE") {
      continue;
    }
    activeClips += 1;
    if (!plan.has_flow_rush) {
      missingRushes += 1;
    } else if (plan.stale_rush) {
      staleRushes += 1;
    }

    if (plan.lipsync_required) {
      if (!plan.has_lipsync) {
        missingLipsync += 1;
      } else if (plan.stale_lipsync) {
        staleLipsync += 1;
      }
      const canLs =
        plan.can_lipsync ??
        (plan.has_flow_rush && (plan.audio_rel_paths.length > 0 || Boolean(plan.voice_url)));
      if ((!plan.has_lipsync || plan.stale_lipsync) && canLs) {
        eligibleLipsyncCount += 1;
      }
    }

    const rushOk = plan.has_flow_rush && !plan.stale_rush;
    const lipsyncOk = !plan.lipsync_required || (plan.has_lipsync && !plan.stale_lipsync);
    if (rushOk && lipsyncOk) {
      readyClips += 1;
    }
  }

  return {
    active_clips: activeClips,
    ready_clips: readyClips,
    missing_rushes: missingRushes,
    stale_rushes: staleRushes,
    missing_lipsync: missingLipsync,
    stale_lipsync: staleLipsync,
    eligible_lipsync_count: eligibleLipsyncCount,
    ready_for_assembly:
      activeClips > 0 &&
      missingRushes === 0 &&
      staleRushes === 0 &&
      missingLipsync === 0 &&
      staleLipsync === 0,
  };
}

export function snapshotToProjectsResponse(snapshot: VideoSnapshot): ProjectsResponse {
  return {
    registry_ok: true,
    registry_error: null,
    active_locks_accessible: true,
    active_locks_error: null,
    projects: snapshot.projects.map((p) =>
      p.is_draft
        ? {
            project_id: p.project_id,
            display_name: p.display_name,
            status: "En préparation",
            mode: p.mode,
            mode_univers: p.mode_univers,
            universe_mode: p.universe_mode,
            default_ratio: p.default_ratio,
            archived: p.archived,
            is_draft: true as const,
            slug: p.project_id,
            draft_dir: "",
            moodboard_count: 0,
            bible_exists: false,
            bible_mirror_sync_ok: true,
            mirror_sync_status: p.mirror_sync_status,
            work_media_exists: false,
            orphan_lock: false,
            orphan_lock_episode_dir: null,
            lock: p.lock,
          }
        : {
            project_id: p.project_id,
            display_name: p.display_name,
            status: p.archived ? "Archivé" : "Prêt pour la production",
            mode: p.mode,
            mode_univers: p.mode_univers,
            universe_mode: p.universe_mode,
            default_ratio: p.default_ratio,
            archived: p.archived,
            is_draft: false as const,
            work_media_root: null,
            bible_root: null,
            drive_mirror_root: null,
            bible_exists: p.bible_exists,
            bible_mirror_sync_ok: p.bible_mirror_sync_ok,
            mirror_sync_status: p.mirror_sync_status,
            work_media_exists: false,
            orphan_lock: p.orphan_lock,
            orphan_lock_episode_dir: p.orphan_lock_episode_dir ?? null,
            lock: p.lock,
          },
    ),
  };
}

export function snapshotToEpisodesResponse(
  snapshot: VideoSnapshot,
  projectId: string,
): EpisodesResponse | null {
  const proj = snapshot.projects.find((item) => item.project_id === projectId);
  if (!proj) {
    return null;
  }
  return {
    project_id: proj.project_id,
    is_draft: proj.is_draft,
    work_media_exists: false,
    active_locks_accessible: true,
    orphan_lock: proj.orphan_lock,
    orphan_lock_episode_dir: proj.orphan_lock_episode_dir ?? null,
    episodes: proj.episodes.map((ep) => ({
      episode_id: ep.episode_id,
      episode_dir: ep.episode_dir ?? null,
      episode_code: ep.episode_code ?? null,
      source_external_id: ep.source_external_id ?? null,
      episode_number: ep.episode_number ?? null,
      title: ep.title,
      created_date: ep.created_date ?? null,
      episode_status: ep.episode_status,
      local_media_missing: ep.local_media_missing,
      has_bible_draft_dir: ep.has_bible_draft_dir,
      is_legacy_without_bible_draft: ep.is_legacy_without_bible_draft,
      plan_count: ep.plan_count ?? ep.plans_count ?? ep.plans.length,
      final_video_count: ep.final_video_count ?? ep.final_video_versions.length,
      latest_final_rel_path: ep.latest_final_rel_path ?? ep.final_video_rel_path,
      trial_of: ep.trial_of ?? null,
    })),
  };
}

export function snapshotToEpisodeDetailResponse(
  snapshot: VideoSnapshot,
  projectId: string,
  episodeId: string,
): EpisodeDetailResponse | null {
  const proj = snapshot.projects.find((item) => item.project_id === projectId);
  const ep = proj?.episodes.find((item) => item.episode_id === episodeId);
  if (!proj || !ep) {
    return null;
  }
  const plans: EpisodePlan[] = ep.plans.map(mapSnapshotPlan);

  const sceneMap = new Map<string, EpisodeScene>();
  for (const plan of plans) {
    const existing = sceneMap.get(plan.scene_id);
    if (!existing) {
      sceneMap.set(plan.scene_id, {
        scene_id: plan.scene_id,
        acte: plan.acte,
        titre: `Scène ${plan.acte}`,
        atmosphere: "",
        decor_id: null,
        transition_entree: "coupe_franche",
        intensite_musicale: "normale",
        clip_count: 1,
        active_clip_count: plan.is_cut ? 0 : 1,
        discarded_clip_count: plan.is_cut ? 1 : 0,
        clip_ids: [plan.plan_id],
      });
    } else {
      existing.clip_count = (existing.clip_count ?? 0) + 1;
      if (plan.is_cut) {
        existing.discarded_clip_count = (existing.discarded_clip_count ?? 0) + 1;
      } else {
        existing.active_clip_count = (existing.active_clip_count ?? 0) + 1;
      }
      existing.clip_ids = [...(existing.clip_ids ?? []), plan.plan_id];
    }
  }

  const discardedClips: EpisodePlan[] =
    ep.discarded_clips !== undefined
      ? ep.discarded_clips.map(mapSnapshotPlan)
      : plans.filter((p) => p.is_cut);

  return {
    project_id: proj.project_id,
    episode_id: ep.episode_id,
    episode_dir: ep.episode_dir,
    source_external_id: ep.source_external_id ?? null,
    episode_number: ep.episode_number ?? null,
    title: ep.title,
    episode_status: ep.episode_status,
    local_media_missing: ep.local_media_missing,
    has_bible_draft_dir: ep.has_bible_draft_dir,
    is_legacy_without_bible_draft: ep.is_legacy_without_bible_draft,
    parent_episode_id: ep.parent_episode_id ?? ep.trial_of ?? null,
    trial_label: ep.trial_label ?? null,
    ratio_image: ep.ratio_image,
    mode_generation_video: ep.mode_generation_video,
    intention_montage_fr: ep.intention_montage_fr ?? "",
    can_undo_montage_plan: ep.can_undo_montage_plan ?? false,
    montage_plan_warnings: ep.montage_plan_warnings ?? [],
    can_assemble_final: ep.can_assemble_final,
    missing_lipsync_plan_ids: ep.missing_lipsync_plan_ids,
    stale_lipsync_plan_ids: ep.stale_lipsync_plan_ids ?? [],
    video_readiness: ep.video_readiness ?? computeVideoReadiness(plans),
    final_video_rel_path: ep.final_video_rel_path,
    final_video_versions: ep.final_video_versions,
    preview_video_rel_path: ep.preview_video_rel_path,
    qc_lipsync_diagnostics: ep.qc_lipsync_diagnostics ?? [],
    qc_lipsync_is_blocking: ep.qc_lipsync_is_blocking ?? false,
    docs_present: ep.docs_present,
    reference_images: ep.reference_images,
    music_takes: ep.music_takes,
    music_segments: ep.music_segments ?? [],
    sfx_items: ep.sfx_items ?? [],
    scenes: ep.scenes && ep.scenes.length > 0 ? ep.scenes : Array.from(sceneMap.values()),
    discarded_clips: discardedClips,
    contact_sheets: ep.contact_sheets ?? [],
    plans,
    ...(ep.story_documents ? { story_documents: ep.story_documents } : {}),
    ...(ep.references !== undefined ? { references: ep.references } : {}),
  };
}

export function snapshotToEpisodeStoryResponse(
  snapshot: VideoSnapshot,
  projectId: string,
  episodeId: string,
): EpisodeStoryResponse | null {
  const proj = snapshot.projects.find((item) => item.project_id === projectId);
  const ep = proj?.episodes.find((item) => item.episode_id === episodeId);
  if (!proj || !ep || !ep.story_documents) {
    return null;
  }
  return {
    project_id: proj.project_id,
    episode_id: ep.episode_id,
    documents: ep.story_documents,
    readonly_artefacts: READONLY_STORY_ARTEFACTS,
  };
}

export function snapshotToEpisodeReferences(
  snapshot: VideoSnapshot,
  projectId: string,
  episodeId: string,
): EpisodeReference[] {
  const proj = snapshot.projects.find((item) => item.project_id === projectId);
  const ep = proj?.episodes.find((item) => item.episode_id === episodeId);
  if (!proj || !ep) {
    return [];
  }
  return ep.references ?? [];
}

function mapVisualRefElements(items: BibleVisualRefItem[] | undefined): BibleElement[] {
  if (!items || items.length === 0) {
    return [];
  }
  return items.map((item) => ({
    id: item.label || item.ref_id,
    rel_path: item.rel_path ?? null,
    ref_id: item.ref_id,
    image_rel_path: item.mirror_rel_path ?? item.rel_path ?? null,
    media_url: null,
    content: null,
  }));
}

function visualRefFilename(item: BibleVisualRefItem): string {
  const raw = item.mirror_rel_path ?? item.rel_path;
  if (raw) {
    const file = raw.split("/").pop();
    if (file) {
      return file;
    }
  }
  return `${item.ref_id}.png`;
}

export function snapshotToBibleResponse(
  snapshot: VideoSnapshot,
  projectId: string,
): BibleSummaryResponse | null {
  const proj = snapshot.projects.find((item) => item.project_id === projectId);
  if (!proj) {
    return null;
  }
  const snapshotElements = proj.visual_refs?.elements ?? proj.elements ?? [];
  if (proj.bible) {
    const elements =
      proj.bible.elements && proj.bible.elements.length > 0
        ? proj.bible.elements
        : mapVisualRefElements(snapshotElements);
    const visualRefElements =
      proj.bible.visual_refs.elements && proj.bible.visual_refs.elements.length > 0
        ? proj.bible.visual_refs.elements
        : snapshotElements.map(visualRefFilename);
    return {
      ...proj.bible,
      project_id: proj.bible.project_id || proj.project_id,
      read_only: true,
      elements,
      visual_refs: {
        ...proj.bible.visual_refs,
        elements: visualRefElements,
      },
    };
  }

  const summary = proj.bible_summary;
  const fallbackCasting: Record<string, unknown> = {};
  for (const key of summary?.casting_keys ?? []) {
    fallbackCasting[key] = { nom_voix: "Voix assignée" };
  }

  return {
    project_id: proj.project_id,
    read_only: true,
    bible_exists: proj.bible_exists,
    bible_root: null,
    drive_mirror_root: null,
    mirror_sync: summary?.mirror_sync ?? {
      status: proj.mirror_sync_status,
      bible_exists: proj.bible_exists,
      mirror_exists: proj.bible_mirror_sync_ok,
      hub_file_count: 0,
      mirror_file_count: 0,
      missing_in_mirror: [],
      extra_in_mirror: [],
      modified_files: [],
      checked_at: snapshot.generated_at,
    },
    schema: summary?.schema ?? {
      schema_version: snapshot.schema_version,
      universe_name: proj.display_name,
      mode: proj.mode,
    },
    univers_docs: [],
    characters: [],
    locations: [],
    elements: mapVisualRefElements(snapshotElements),
    visual_refs: {
      personnages: [],
      decors: [],
      elements: snapshotElements.map(visualRefFilename),
    },
    casting_voix: fallbackCasting,
    episodes_index: proj.episodes.map((ep) => ({
      id: ep.episode_id,
      titre: ep.title,
      statut: ep.episode_status,
    })),
  };
}

export const snapshotToBibleSummary = snapshotToBibleResponse;

export function snapshotToFilmStateResponse(
  snapshot: VideoSnapshot,
  projectId: string,
  episodeId: string,
): FilmStateResponse | null {
  const proj = snapshot.projects.find((item) => item.project_id === projectId);
  const ep = proj?.episodes.find((item) => item.episode_id === episodeId);
  if (!proj || !ep) {
    return null;
  }

  if (ep.film_state) {
    return {
      ...ep.film_state,
      project_id: ep.film_state.project_id || proj.project_id,
      episode_id: ep.film_state.episode_id || ep.episode_id,
      can_render_final: false,
      can_render_preview: false,
    };
  }

  const renders: FilmRenderItem[] = ep.final_video_versions.map((ver, idx) => {
    const filename = ver.filename ?? ver.rel_path.split("/").pop() ?? `${episodeId}_FINAL.mp4`;
    return {
      version_label: ver.version_label,
      version_number: ver.version_number ?? Math.max(1, ep.final_video_versions.length - idx),
      filename,
      rel_path: ver.rel_path,
      media_url: ver.media_url ?? "",
      size_bytes: 0,
      is_latest: ver.is_latest,
      drive_web_view_link: ver.drive_web_view_link ?? null,
    };
  });

  const previewRel = ep.preview_video_rel_path;
  const preview = previewRel
    ? {
        filename: previewRel.split("/").pop() ?? `${episodeId}_APERCU.mp4`,
        rel_path: previewRel,
        media_url: "",
        size_bytes: 0,
      }
    : null;

  const chapterMap = new Map<string, FilmChapter>();
  let cursor = 0;
  for (const plan of ep.plans) {
    if (plan.is_cut || plan.statut_sync === "COUPE") {
      continue;
    }
    const dur = plan.duree_rush_reelle_sec ?? plan.duree_estimee_sec ?? 4;
    const existing = chapterMap.get(plan.scene_id);
    if (!existing) {
      chapterMap.set(plan.scene_id, {
        scene_id: plan.scene_id,
        titre: `Scène ${plan.acte}`,
        start_sec: Number(cursor.toFixed(3)),
        duration_sec: Number(dur.toFixed(3)),
        active_clip_count: 1,
      });
    } else {
      existing.duration_sec = Number((existing.duration_sec + dur).toFixed(3));
      existing.active_clip_count += 1;
    }
    cursor += dur;
  }

  const latestRel =
    renders.find((r) => r.is_latest)?.rel_path ??
    renders[0]?.rel_path ??
    ep.final_video_rel_path ??
    null;

  return {
    project_id: proj.project_id,
    episode_id: ep.episode_id,
    ratio_image: ep.ratio_image,
    fps: 25,
    audio_sample_rate_hz: 48000,
    latest_final_rel_path: latestRel,
    latest_final_media_url: null,
    renders,
    preview,
    blocking_lipsync_clips: [],
    can_render_final: false,
    can_render_preview: false,
    qc_diagnostic: {
      is_blocking: false,
      present: false,
      rel_path: null,
      item_count: 0,
      warning_count: 0,
      items: [],
      note_fr: "Diagnostic informatif uniquement : ne bloque jamais la création du film final.",
    },
    scenes_cache: {
      cache_dir_rel: "04_RUSHS_PRETS_FLOW/scenes_cache",
      exists: false,
      cached_scene_count: 0,
      total_bytes: 0,
      cached_scenes: [],
    },
    chapters: Array.from(chapterMap.values()),
    lock_status: proj.lock?.status ?? "IDLE",
    lock: proj.lock,
  };
}
