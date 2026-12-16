import type { CompanionProject, EpisodeSummary } from "../contracts/companionSchemas";

export const STUDIO_ACTIVE_SELECTION_KEY = "studio_video_active_selection_v1";

export interface SavedActiveSelection {
  projectId: string;
  episodeId: string;
}

export function loadActiveSelection(): SavedActiveSelection | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(STUDIO_ACTIVE_SELECTION_KEY);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") {
      return null;
    }
    const obj = parsed as Record<string, unknown>;
    const projectId = typeof obj.projectId === "string" ? obj.projectId.trim() : "";
    const episodeId = typeof obj.episodeId === "string" ? obj.episodeId.trim() : "";
    if (!projectId) {
      return null;
    }
    return { projectId, episodeId };
  } catch {
    return null;
  }
}

export function saveActiveSelection(projectId: string, episodeId: string): void {
  if (typeof window === "undefined" || !projectId.trim()) {
    return;
  }
  try {
    window.localStorage.setItem(
      STUDIO_ACTIVE_SELECTION_KEY,
      JSON.stringify({ projectId: projectId.trim(), episodeId: episodeId.trim() }),
    );
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

function parseTimestampMs(raw: string | null | undefined): number {
  if (!raw) {
    return 0;
  }
  const ms = Date.parse(raw);
  return Number.isFinite(ms) ? ms : 0;
}

export function pickMostRecentEpisodeId(
  episodes: EpisodeSummary[],
  lockEpisodeId?: string | null,
): string {
  if (episodes.length === 0) {
    return "";
  }
  const scored = episodes.map((ep, idx) => ({
    episodeId: ep.episode_id,
    updatedMs: parseTimestampMs(ep.updated_at),
    createdMs: parseTimestampMs(ep.created_date),
    isLocked: Boolean(lockEpisodeId && ep.episode_id === lockEpisodeId),
    idx,
  }));
  scored.sort((a, b) => {
    if (b.updatedMs !== a.updatedMs) {
      return b.updatedMs - a.updatedMs;
    }
    if (b.createdMs !== a.createdMs) {
      return b.createdMs - a.createdMs;
    }
    if (a.isLocked !== b.isLocked) {
      return a.isLocked ? -1 : 1;
    }
    return a.idx - b.idx;
  });
  return scored[0]?.episodeId ?? "";
}

export function pickFallbackProjectId(projects: CompanionProject[]): string {
  if (projects.length === 0) {
    return "";
  }
  const nonArchived = projects.filter((p) => !p.archived);
  const pool = nonArchived.length > 0 ? nonArchived : projects;
  const sorted = [...pool].sort((a, b) => {
    const aMs = parseTimestampMs(a.lock?.updated_at ?? a.lock?.locked_at);
    const bMs = parseTimestampMs(b.lock?.updated_at ?? b.lock?.locked_at);
    return bMs - aMs;
  });
  return sorted[0]?.project_id ?? "";
}
