import {
  AtelierExportsListResponseSchema,
  BibleSummaryResponseSchema,
  CompileFrToEnResponseSchema,
  CreateEpisodeResponseSchema,
  DeleteDraftUniverseResponseSchema,
  DraftMoodboardGenerateResponseSchema,
  DraftUniverseSchema,
  DraftUniversesListResponseSchema,
  EpisodeDetailResponseSchema,
  EpisodeReferencesListResponseSchema,
  EpisodeStoryResponseSchema,
  EpisodesResponseSchema,
  GenerateEpisodeReferenceResponseSchema,
  HealthResponseSchema,
  ImportAtelierExportResponseSchema,
  JobSchema,
  JobsListResponseSchema,
  PatchEpisodeReferenceResponseSchema,
  PatchProjectArchivedResponseSchema,
  PreflightResponseSchema,
  ProjectsResponseSchema,
  SaveEpisodeStoryResponseSchema,
  SnapshotExportResponseSchema,
  ValidateDraftUniverseResponseSchema,
  VoiceTestResponseSchema,
  type AtelierExportsListResponse,
  type BibleSummaryResponse,
  type CompileFrToEnResponse,
  type CreateEpisodeResponse,
  type DeleteDraftUniverseResponse,
  type DraftMoodboardGenerateResponse,
  type DraftUniverse,
  type DraftUniversesListResponse,
  type EpisodeDetailResponse,
  type EpisodeReferencesListResponse,
  type EpisodeStoryResponse,
  type EpisodesResponse,
  type GenerateEpisodeReferenceResponse,
  type HealthResponse,
  type ImportAtelierExportResponse,
  type Job,
  type JobsListResponse,
  type PatchEpisodeReferenceResponse,
  type PatchProjectArchivedResponse,
  type PreflightResponse,
  type ProjectsResponse,
  type SaveEpisodeStoryResponse,
  type SnapshotExportResponse,
  type ValidateDraftUniverseResponse,
  type VoiceTestResponse,
} from "../contracts/companionSchemas";
import { bindFetch, type LoopbackRequestInit } from "./safeFetch";

export const COMPANION_BASE_URL = "http://127.0.0.1:5185";

export type ConnectionState =
  | "connected_pc"
  | "lna_permission_required"
  | "consultation_drive";

export type LnaPermissionState = "granted" | "denied" | "prompt" | "unsupported";

export interface ProbeCompanionResult {
  state: ConnectionState;
  health?: HealthResponse;
  reason?: string;
}

export class CompanionHttpError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = "CompanionHttpError";
    this.status = status;
    this.code = code;
  }
}

export function buildCompanionMediaUrl(
  projectId: string,
  episodeId: string,
  relPath: string,
  baseUrl = COMPANION_BASE_URL,
): string {
  const cleanRel = relPath
    .replace(/\\/g, "/")
    .split("/")
    .filter((part) => part.length > 0)
    .map((part) => encodeURIComponent(part))
    .join("/");
  return `${baseUrl}/api/media/${encodeURIComponent(projectId)}/${encodeURIComponent(episodeId)}/${cleanRel}`;
}

export function resolveCompanionMediaUrl(
  mediaUrlOrRel: string | null | undefined,
  projectId: string,
  episodeId: string,
  baseUrl = COMPANION_BASE_URL,
): string | null {
  if (!mediaUrlOrRel) {
    return null;
  }
  if (
    mediaUrlOrRel.startsWith("data:") ||
    mediaUrlOrRel.startsWith("blob:") ||
    mediaUrlOrRel.startsWith("http://") ||
    mediaUrlOrRel.startsWith("https://")
  ) {
    return mediaUrlOrRel;
  }
  if (mediaUrlOrRel.startsWith("/api/media/")) {
    return `${baseUrl}${mediaUrlOrRel}`;
  }
  return buildCompanionMediaUrl(projectId, episodeId, mediaUrlOrRel, baseUrl);
}

export function resolveDraftMediaUrl(
  mediaUrlOrRel: string | null | undefined,
  baseUrl = COMPANION_BASE_URL,
): string | null {
  if (!mediaUrlOrRel) {
    return null;
  }
  if (
    mediaUrlOrRel.startsWith("data:") ||
    mediaUrlOrRel.startsWith("blob:") ||
    mediaUrlOrRel.startsWith("http://") ||
    mediaUrlOrRel.startsWith("https://")
  ) {
    return mediaUrlOrRel;
  }
  if (mediaUrlOrRel.startsWith("/")) {
    return `${baseUrl}${mediaUrlOrRel}`;
  }
  return `${baseUrl}/${mediaUrlOrRel}`;
}

export function classifyCompanionProbeError(params: {
  error: unknown;
  permissionState: LnaPermissionState;
  isSecureRemoteOrigin: boolean;
  isTimedOut: boolean;
}): Exclude<ConnectionState, "connected_pc"> {
  if (params.permissionState === "denied" || params.permissionState === "prompt") {
    return "lna_permission_required";
  }

  const msg = params.error instanceof Error ? params.error.message.toLowerCase() : "";
  if (
    msg.includes("private network") ||
    msg.includes("local network") ||
    msg.includes("loopback") ||
    msg.includes("permission")
  ) {
    return "lna_permission_required";
  }

  if (
    params.isSecureRemoteOrigin &&
    !params.isTimedOut &&
    params.permissionState === "unsupported" &&
    params.error instanceof TypeError
  ) {
    return "lna_permission_required";
  }

  return "consultation_drive";
}

async function queryLnaPermission(): Promise<LnaPermissionState> {
  if (typeof navigator === "undefined" || !navigator.permissions?.query) {
    return "unsupported";
  }
  try {
    const status = await navigator.permissions.query({
      name: "local-network-access" as PermissionName,
    });
    if (status.state === "granted" || status.state === "denied" || status.state === "prompt") {
      return status.state;
    }
    return "unsupported";
  } catch {
    return "unsupported";
  }
}

function isRemoteHttpsOrigin(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  const { protocol, hostname } = window.location;
  return (
    protocol === "https:" &&
    hostname !== "localhost" &&
    hostname !== "127.0.0.1"
  );
}

export async function probeCompanionHealth(
  customFetch?: typeof fetch,
  timeoutMs = 2000,
): Promise<ProbeCompanionResult> {
  const fetcher = bindFetch(customFetch);
  const permissionState = await queryLnaPermission();
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    const init: LoopbackRequestInit = {
      method: "GET",
      signal: controller.signal,
      targetAddressSpace: "loopback",
      cache: "no-store",
    };
    const response = await fetcher(`${COMPANION_BASE_URL}/api/health`, init);
    if (!response.ok) {
      return {
        state: "consultation_drive",
        reason: `Le service local a répondu avec le statut ${response.status}.`,
      };
    }
    const raw: unknown = await response.json();
    const parsed = HealthResponseSchema.parse(raw);
    return { state: "connected_pc", health: parsed };
  } catch (error) {
    const fallbackState = classifyCompanionProbeError({
      error,
      permissionState,
      isSecureRemoteOrigin: isRemoteHttpsOrigin(),
      isTimedOut: timedOut,
    });
    const reason =
      fallbackState === "lna_permission_required"
        ? "Le navigateur demande une autorisation d'accès au réseau local pour joindre votre PC."
        : "Votre PC n'est pas joignable pour le moment.";
    return { state: fallbackState, reason };
  } finally {
    clearTimeout(timer);
  }
}

async function requestCompanionJson<T>(
  path: string,
  schema: { parse: (data: unknown) => T },
  options: {
    method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
    body?: Record<string, unknown>;
    customFetch?: typeof fetch;
  } = {},
): Promise<T> {
  const fetcher = bindFetch(options.customFetch);
  const init: LoopbackRequestInit = {
    method: options.method ?? "GET",
    targetAddressSpace: "loopback",
    cache: "no-store",
  };
  if (options.body !== undefined) {
    init.headers = { "Content-Type": "application/json" };
    init.body = JSON.stringify(options.body);
  }
  const response = await fetcher(`${COMPANION_BASE_URL}${path}`, init);
  if (!response.ok) {
    let errorMessage = `Requête locale refusée (${response.status}) sur ${path}.`;
    let errorCode: string | undefined;
    try {
      const errBody = (await response.json()) as { error?: unknown; message?: unknown };
      if (typeof errBody.message === "string" && errBody.message.trim()) {
        errorMessage = errBody.message;
      }
      if (typeof errBody.error === "string" && errBody.error.trim()) {
        errorCode = errBody.error;
      }
    } catch {
      // Keep default status message
    }
    throw new CompanionHttpError(response.status, errorMessage, errorCode);
  }
  const data: unknown = await response.json();
  return schema.parse(data);
}

export function fetchPreflight(refresh = false, customFetch?: typeof fetch): Promise<PreflightResponse> {
  const query = refresh ? "?refresh=1" : "";
  return requestCompanionJson(`/api/preflight${query}`, PreflightResponseSchema, { customFetch });
}

export function fetchProjects(customFetch?: typeof fetch): Promise<ProjectsResponse> {
  return requestCompanionJson("/api/projects", ProjectsResponseSchema, { customFetch });
}

export function fetchEpisodes(projectId: string, customFetch?: typeof fetch): Promise<EpisodesResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes`,
    EpisodesResponseSchema,
    { customFetch },
  );
}

export function fetchEpisodeDetail(
  projectId: string,
  episodeId: string,
  customFetch?: typeof fetch,
): Promise<EpisodeDetailResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}`,
    EpisodeDetailResponseSchema,
    { customFetch },
  );
}

export function fetchBibleSummary(
  projectId: string,
  customFetch?: typeof fetch,
): Promise<BibleSummaryResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/bible`,
    BibleSummaryResponseSchema,
    { customFetch },
  );
}

export function fetchJobs(customFetch?: typeof fetch): Promise<JobsListResponse> {
  return requestCompanionJson("/api/jobs", JobsListResponseSchema, { customFetch });
}

export function startPreflightJob(customFetch?: typeof fetch): Promise<Job> {
  return requestCompanionJson("/api/jobs/preflight", JobSchema, {
    method: "POST",
    customFetch,
  });
}

export function cancelJob(jobId: string, customFetch?: typeof fetch): Promise<Job> {
  return requestCompanionJson(
    `/api/jobs/${encodeURIComponent(jobId)}/cancel`,
    JobSchema,
    { method: "POST", customFetch },
  );
}

// --- J2a: Brouillons d'univers ---

export function listDraftUniverses(
  customFetch?: typeof fetch,
): Promise<DraftUniversesListResponse> {
  return requestCompanionJson("/api/universes/drafts", DraftUniversesListResponseSchema, {
    customFetch,
  });
}

export interface CreateDraftUniversePayload {
  slug: string;
  display_name: string;
  mode?: "serie" | "unitaire";
  default_ratio?: string;
  synopsis?: string;
  rules?: string[];
  visual_style?: string;
}

export function createDraftUniverse(
  payload: CreateDraftUniversePayload,
  customFetch?: typeof fetch,
): Promise<DraftUniverse> {
  return requestCompanionJson("/api/universes/drafts", DraftUniverseSchema, {
    method: "POST",
    body: payload as unknown as Record<string, unknown>,
    customFetch,
  });
}

export function getDraftUniverse(
  slug: string,
  customFetch?: typeof fetch,
): Promise<DraftUniverse> {
  return requestCompanionJson(
    `/api/universes/drafts/${encodeURIComponent(slug)}`,
    DraftUniverseSchema,
    { customFetch },
  );
}

export interface UpdateDraftUniversePayload {
  display_name?: string;
  synopsis?: string;
  rules?: string[];
  visual_style?: string;
  default_ratio?: string;
  mode?: "serie" | "unitaire";
  active_moodboard_version?: number;
  active_moodboard_index?: number;
}

export function updateDraftUniverse(
  slug: string,
  payload: UpdateDraftUniversePayload,
  customFetch?: typeof fetch,
): Promise<DraftUniverse> {
  return requestCompanionJson(
    `/api/universes/drafts/${encodeURIComponent(slug)}`,
    DraftUniverseSchema,
    {
      method: "PATCH",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export function deleteDraftUniverse(
  slug: string,
  customFetch?: typeof fetch,
): Promise<DeleteDraftUniverseResponse> {
  return requestCompanionJson(
    `/api/universes/drafts/${encodeURIComponent(slug)}`,
    DeleteDraftUniverseResponseSchema,
    { method: "DELETE", customFetch },
  );
}

export function generateDraftMoodboard(
  slug: string,
  payload: { prompt_en?: string; prompt?: string; mock_ai?: boolean } = {},
  customFetch?: typeof fetch,
): Promise<DraftMoodboardGenerateResponse> {
  return requestCompanionJson(
    `/api/universes/drafts/${encodeURIComponent(slug)}/moodboard`,
    DraftMoodboardGenerateResponseSchema,
    {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export function validateDraftUniverse(
  slug: string,
  customFetch?: typeof fetch,
): Promise<ValidateDraftUniverseResponse> {
  return requestCompanionJson(
    `/api/universes/drafts/${encodeURIComponent(slug)}/validate`,
    ValidateDraftUniverseResponseSchema,
    {
      method: "POST",
      body: {},
      customFetch,
    },
  );
}

// --- J2a: Projet / Miroir / Snapshot ---

export function setProjectArchived(
  projectId: string,
  archived: boolean,
  customFetch?: typeof fetch,
): Promise<PatchProjectArchivedResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}`,
    PatchProjectArchivedResponseSchema,
    {
      method: "PATCH",
      body: { archived },
      customFetch,
    },
  );
}

export function syncBibleMirror(
  projectId: string,
  customFetch?: typeof fetch,
): Promise<Job> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/sync-bible-mirror`,
    JobSchema,
    {
      method: "POST",
      body: {},
      customFetch,
    },
  );
}

export function exportDriveSnapshot(
  customFetch?: typeof fetch,
): Promise<SnapshotExportResponse> {
  return requestCompanionJson("/api/drive/export-snapshot", SnapshotExportResponseSchema, {
    method: "POST",
    body: {},
    customFetch,
  });
}

// --- J2a: Épisodes / Atelier / Story / IA / Références / Voix ---

export interface CreateEpisodePayload {
  title: string;
  episode_id?: string;
  ratio_image?: string;
  initial_text?: string;
  duree_totale_cible_sec?: number;
}

export function createEpisode(
  projectId: string,
  payload: CreateEpisodePayload,
  customFetch?: typeof fetch,
): Promise<CreateEpisodeResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes`,
    CreateEpisodeResponseSchema,
    {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export function listAtelierExports(
  projectId: string,
  customFetch?: typeof fetch,
): Promise<AtelierExportsListResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/atelier-exports`,
    AtelierExportsListResponseSchema,
    { customFetch },
  );
}

export function importAtelierExport(
  projectId: string,
  episodeId: string,
  payload: { rel_path: string },
  customFetch?: typeof fetch,
): Promise<ImportAtelierExportResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/import-atelier`,
    ImportAtelierExportResponseSchema,
    {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export function getEpisodeStory(
  projectId: string,
  episodeId: string,
  customFetch?: typeof fetch,
): Promise<EpisodeStoryResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/story`,
    EpisodeStoryResponseSchema,
    { customFetch },
  );
}

export function saveEpisodeStory(
  projectId: string,
  episodeId: string,
  payload: { doc_key: string; content: string },
  customFetch?: typeof fetch,
): Promise<SaveEpisodeStoryResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/story`,
    SaveEpisodeStoryResponseSchema,
    {
      method: "PUT",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export function compileFrToEn(
  payload: {
    text_fr: string;
    style_context?: string;
    target?: string;
    mock_ai?: boolean;
  },
  customFetch?: typeof fetch,
): Promise<CompileFrToEnResponse> {
  return requestCompanionJson("/api/ai/compile-fr-en", CompileFrToEnResponseSchema, {
    method: "POST",
    body: payload as unknown as Record<string, unknown>,
    customFetch,
  });
}

export function listEpisodeReferences(
  projectId: string,
  episodeId: string,
  customFetch?: typeof fetch,
): Promise<EpisodeReferencesListResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/references`,
    EpisodeReferencesListResponseSchema,
    { customFetch },
  );
}

export interface GenerateEpisodeReferencePayload {
  ref_type: "PERSO" | "DECOR";
  name?: string;
  ref_id?: string;
  description_fr?: string;
  style_context?: string;
  prompt_en?: string;
  mock_ai?: boolean;
}

export function generateEpisodeReference(
  projectId: string,
  episodeId: string,
  payload: GenerateEpisodeReferencePayload,
  customFetch?: typeof fetch,
): Promise<GenerateEpisodeReferenceResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/references`,
    GenerateEpisodeReferenceResponseSchema,
    {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export function updateEpisodeReference(
  projectId: string,
  episodeId: string,
  refId: string,
  payload: { active_version?: number; active_index?: number; validated?: boolean },
  customFetch?: typeof fetch,
): Promise<PatchEpisodeReferenceResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/references/${encodeURIComponent(refId)}`,
    PatchEpisodeReferenceResponseSchema,
    {
      method: "PATCH",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export interface GenerateVoiceTestPayload {
  speaker: string;
  voice?: string;
  style_en?: string;
  text_fr: string;
  mock_ai?: boolean;
}

export function generateVoiceTest(
  projectId: string,
  episodeId: string,
  payload: GenerateVoiceTestPayload,
  customFetch?: typeof fetch,
): Promise<VoiceTestResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/voice-test`,
    VoiceTestResponseSchema,
    {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}
