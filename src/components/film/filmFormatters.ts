import type {
  BlockingLipsyncClip,
  FilmStateResponse,
  Job,
} from "../../contracts/companionSchemas";

export const TEMP_CATEGORY_ORDER = [
  "scenes_cache",
  "archive",
  "inactive_versions",
  "temp_backups",
] as const;

export type TempCategoryKey = (typeof TEMP_CATEGORY_ORDER)[number];

export const TEMP_CATEGORY_LABELS: Record<TempCategoryKey, string> = {
  scenes_cache: "Cache des scènes",
  archive: "Archives de travail",
  inactive_versions: "Anciennes prises inactives",
  temp_backups: "Sauvegardes temporaires",
};

export const TEMP_CATEGORY_DESCRIPTIONS: Record<TempCategoryKey, string> = {
  scenes_cache: "Rendus intermédiaires utilisés pour accélérer le montage final.",
  archive: "Anciens essais mis de côté lors des révisions.",
  inactive_versions: "Anciennes prises d'images, de voix ou de vidéos remplacées.",
  temp_backups: "Copies de sécurité temporaires créées avant modification.",
};

export function formatBytesFr(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "0 o";
  }
  if (bytes >= 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(1).replace(".", ",")} Go`;
  }
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} Mo`;
  }
  if (bytes >= 1024) {
    return `${Math.round(bytes / 1024)} Ko`;
  }
  return `${Math.round(bytes)} o`;
}

export function formatDurationFr(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return "0 s";
  }
  const rounded = Math.round(seconds);
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  if (mins === 0) {
    return `${secs} s`;
  }
  return `${mins} min ${String(secs).padStart(2, "0")} s`;
}

export function formatQcVerdictFr(verdict: string | null | undefined): string {
  if (!verdict) {
    return "Contrôle enregistré";
  }
  if (verdict === "FAIL_VOICE_NO_LIP_MOTION") {
    return "Mouvement labial discret à vérifier à l'œil";
  }
  if (verdict === "PASS" || verdict === "OK") {
    return "Contrôle visuel conforme";
  }
  return "Point visuel à vérifier à l'œil";
}

export function formatBlockingReasonFr(clip: BlockingLipsyncClip): string {
  if (clip.missing_lipsync && clip.stale_rush) {
    return "Vidéo source mise à jour et synchronisation du visage manquante.";
  }
  if (clip.stale_rush) {
    return "La vidéo source a changé depuis la dernière synchronisation du visage.";
  }
  if (clip.missing_lipsync) {
    return "Synchronisation du visage absente sur ce plan parlant.";
  }
  return "Synchronisation du visage obsolète à relancer dans Montage.";
}

export function formatLockStatusFr(status: string | null | undefined): string {
  const normalized = (status ?? "IDLE").toUpperCase();
  if (normalized === "IN_PROGRESS") {
    return "Édition en cours";
  }
  if (normalized === "READY_FOR_BIBLE_MERGE") {
    return "Lot prêt pour la Bible";
  }
  return "Verrou libre";
}

export interface ResolveLockStatusInput {
  closureLockStatus?: string | null;
  closureLock?: { status?: string | null; episode_id?: string | null } | null;
  filmLockStatus?: string | null;
  filmLock?: { status?: string | null; episode_id?: string | null } | null;
  projectLock?: { status?: string | null; episode_id?: string | null } | null;
  episodeId?: string | null;
  episodeStatus?: string | null;
}

/**
 * Résout le statut de verrou effectif d'un épisode sans jamais afficher "Verrou libre"
 * lorsqu'un épisode est en statut "En cours" (REX-PV-69).
 */
export function resolveEffectiveLockStatus(input: ResolveLockStatusInput): string {
  const epId = input.episodeId?.trim() ?? "";
  const candidates = [
    input.closureLockStatus,
    input.closureLock?.status,
    input.filmLockStatus,
    input.filmLock?.status,
    !epId || !input.projectLock?.episode_id || input.projectLock.episode_id === epId
      ? input.projectLock?.status
      : null,
  ];
  for (const raw of candidates) {
    const normalized = raw?.trim().toUpperCase();
    if (normalized === "IN_PROGRESS" || normalized === "READY_FOR_BIBLE_MERGE") {
      return normalized;
    }
  }
  if ((input.episodeStatus ?? "").trim() === "En cours") {
    return "IN_PROGRESS";
  }
  return "IDLE";
}

/**
 * Détermine si la carte "Rouvrir l'épisode pour retouches" peut être affichée.
 * Strictement faux tant que l'épisode est en cours (REX-PV-69).
 */
export function resolveCanReopen(
  closureCanReopen: boolean | null | undefined,
  effectiveLockStatus: string | null | undefined,
  effectiveEpisodeStatus: string | null | undefined,
): boolean {
  const normalizedLock = (effectiveLockStatus ?? "IDLE").trim().toUpperCase();
  if (normalizedLock === "IN_PROGRESS") {
    return false;
  }
  if ((effectiveEpisodeStatus ?? "").trim() === "En cours") {
    return false;
  }
  return Boolean(closureCanReopen);
}

export function formatDiagnosticPlanLabel(
  planId: string | null | undefined,
  plans: ReadonlyArray<{ plan_id: string; clip_code?: string | null }>,
): string {
  const trimmed = planId?.trim() ?? "";
  if (!trimmed) {
    return "Plan du montage";
  }
  const matched = plans.find((p) => p.plan_id === trimmed);
  if (matched?.clip_code?.trim()) {
    return `Clip ${matched.clip_code.trim()}`;
  }
  const planMatch = trimmed.match(/^SC\d{2,3}_PL0*(\d+[A-Za-z]?)$/i);
  if (planMatch?.[1]) {
    return `Plan ${planMatch[1]}`;
  }
  if (/SC\d+_PL\w+/i.test(trimmed)) {
    return "Plan du montage";
  }
  return trimmed;
}

export function formatTimecodeMmSs(
  seconds?: number | null,
  label?: string | null,
): string {
  const trimmedLabel = label?.trim() ?? "";
  if (/^\d{2}:\d{2}$/.test(trimmedLabel)) {
    return trimmedLabel;
  }
  const safeSec =
    typeof seconds === "number" && Number.isFinite(seconds) && seconds >= 0
      ? Math.floor(seconds)
      : 0;
  const mins = Math.floor(safeSec / 60);
  const secs = safeSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function sanitizeFilmDiagnosticText(raw: string | null | undefined): string {
  const base = raw?.trim() ?? "";
  if (!base) {
    return "Point visuel à vérifier à l'œil.";
  }
  return base
    .replace(/\bWARN_DECOR_LUMINANCE_JUMP\b/g, "écart de luminosité")
    .replace(/\bWARN_INTER_SCENE_[A-Z0-9_]+\b/g, "transition inter-scènes")
    .replace(/\bFAIL_VOICE_NO_LIP_MOTION\b/g, "mouvement labial discret")
    .replace(/\bANIMATIQUE_KEYFRAME\b/g, "animatique image clé")
    .replace(/\bqc_lipsync_report\.json\b/gi, "rapport local")
    .replace(/\bSC\d+_PL\w+\b/gi, "plan")
    .replace(/\bREF_(?:PERSO|DECOR|AUTRE)_([A-Za-z0-9_]+)\b/g, (_m, name: string) =>
      name.replace(/_/g, " "),
    )
    .replace(/\s*\(\s*\)/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

const SHORT_DATE_FR_FORMATTER = new Intl.DateTimeFormat("fr-FR", {
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export function formatShortDateFr(iso: string | null | undefined): string | null {
  const raw = iso?.trim();
  if (!raw) {
    return null;
  }
  const date = new Date(raw);
  if (!Number.isFinite(date.getTime())) {
    return null;
  }
  const parts = SHORT_DATE_FR_FORMATTER.formatToParts(date);
  const byType = new Map(parts.map((part) => [part.type, part.value]));
  const day = byType.get("day");
  const month = byType.get("month");
  const hour = byType.get("hour");
  const minute = byType.get("minute");
  if (!day || !month || !hour || !minute) {
    return null;
  }
  return `${day}/${month} ${hour}:${minute}`;
}

export function isRenderJobAction(action: string | null | undefined): boolean {
  return (
    action === "render_preview" ||
    action === "render_scene_preview" ||
    action === "render_final"
  );
}

export function parseIsoTimestampMs(raw: string | null | undefined): number | null {
  const trimmed = raw?.trim();
  if (!trimmed) {
    return null;
  }
  const ms = Date.parse(trimmed);
  return Number.isFinite(ms) ? ms : null;
}

export function getJobTimestampMs(job: Job): number | null {
  return parseIsoTimestampMs(
    job.finished_at ?? job.updated_at ?? job.started_at ?? job.created_at,
  );
}

type FilmTimestampsSlice = Pick<
  FilmStateResponse,
  "preview" | "renders" | "scene_previews"
> | null;

export function getLatestRenderSuccessMs(
  jobs: ReadonlyArray<Job>,
  filmState?: FilmTimestampsSlice,
): number | null {
  let maxMs: number | null = null;
  const consider = (raw: string | null | undefined) => {
    const ms = parseIsoTimestampMs(raw);
    if (ms !== null && (maxMs === null || ms > maxMs)) {
      maxMs = ms;
    }
  };

  if (filmState) {
    consider(filmState.preview?.updated_at);
    for (const render of filmState.renders) {
      consider(render.updated_at);
    }
    for (const sp of filmState.scene_previews ?? []) {
      consider(sp.updated_at);
    }
  }

  for (const job of jobs) {
    if (isRenderJobAction(job.action) && job.status === "SUCCEEDED") {
      const ms = getJobTimestampMs(job);
      if (ms !== null && (maxMs === null || ms > maxMs)) {
        maxMs = ms;
      }
    }
  }

  return maxMs;
}

export function resolveActiveFailedRenderJob(
  jobs: ReadonlyArray<Job>,
  filmState?: FilmTimestampsSlice,
  dismissedJobIds?: ReadonlySet<string>,
): Job | null {
  let candidate: Job | null = null;
  let candidateIndex = -1;
  let candidateMs: number | null = null;

  for (let i = 0; i < jobs.length; i += 1) {
    const job = jobs[i];
    if (!job || !isRenderJobAction(job.action) || job.status !== "FAILED") {
      continue;
    }
    const ms = getJobTimestampMs(job);
    if (candidate === null) {
      candidate = job;
      candidateIndex = i;
      candidateMs = ms;
    } else if (ms !== null && (candidateMs === null || ms > candidateMs)) {
      candidate = job;
      candidateIndex = i;
      candidateMs = ms;
    }
  }

  if (!candidate) {
    return null;
  }

  const latestSuccessMs = getLatestRenderSuccessMs(jobs, filmState);
  if (candidateMs !== null && latestSuccessMs !== null && latestSuccessMs >= candidateMs) {
    return null;
  }
  if (candidateMs === null) {
    const hasNewerSucceededRender = jobs.some(
      (job, idx) =>
        idx < candidateIndex &&
        isRenderJobAction(job.action) &&
        job.status === "SUCCEEDED",
    );
    if (hasNewerSucceededRender) {
      return null;
    }
  }

  if (dismissedJobIds?.has(candidate.job_id)) {
    return null;
  }

  return candidate;
}
