import type { BlockingLipsyncClip } from "../../contracts/companionSchemas";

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
