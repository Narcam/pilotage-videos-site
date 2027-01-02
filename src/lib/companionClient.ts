import {
  AcknowledgeClipLipsyncResponseSchema,
  AddSfxToLibraryResponseSchema,
  AddEpisodeInspirationResponseSchema,
  BibleSummaryResponseSchema,
  CleanupTempResponseSchema,
  ClipVideoTrimResponseSchema,
  CloseWithBibleResponseSchema,
  CloseWithoutBibleResponseSchema,
  ClosureStateResponseSchema,
  CompileFrToEnResponseSchema,
  CreateClipResponseSchema,
  CreateEpisodeReferenceVariantResponseSchema,
  CreateEpisodeResponseSchema,
  CreateSceneResponseSchema,
  DeleteClipKeyframeVersionResponseSchema,
  DeleteClipLipsyncVersionResponseSchema,
  DeleteClipRushVersionResponseSchema,
  DeleteDraftUniverseResponseSchema,
  DeleteEpisodeInspirationResponseSchema,
  DeleteEpisodeReferenceResponseSchema,
  DeleteEpisodeReferenceVersionResponseSchema,
  DiscardClipResponseSchema,
  DraftMoodboardGenerateResponseSchema,
  DraftUniverseSchema,
  DraftUniversesListResponseSchema,
  EpisodeDetailResponseSchema,
  EpisodeDuplicateResponseSchema,
  EpisodeImportExecutedResponseSchema,
  EpisodeImportPreviewResponseSchema,
  EpisodeImportsListResponseSchema,
  EpisodeInspirationsListResponseSchema,
  EpisodeReferenceVariantsListResponseSchema,
  EpisodeReferencesListResponseSchema,
  EpisodeSfxCreateResponseSchema,
  EpisodeSfxDeleteResponseSchema,
  EpisodeSfxUpdateResponseSchema,
  EpisodeStoryResponseSchema,
  EpisodesResponseSchema,
  ExtractKeyframeFromPreviousResponseSchema,
  FilmStateResponseSchema,
  FlowCardResponseSchema,
  FlowInboxResponseSchema,
  GenerateEpisodeReferenceResponseSchema,
  GenerateMissingVoicesResponseSchema,
  HealthResponseSchema,
  ImageRetouchResponseSchema,
  ImportClipLipsyncResponseSchema,
  ImportClipRushResponseSchema,
  JobSchema,
  JobsListResponseSchema,
  MusicSegmentCreateResponseSchema,
  MusicSegmentDeleteResponseSchema,
  MusicSegmentGenerateResponseSchema,
  MusicSegmentUpdateResponseSchema,
  PatchEpisodeReferenceResponseSchema,
  PatchProjectArchivedResponseSchema,
  PreflightResponseSchema,
  ProjectsResponseSchema,
  ProposeMontagePlanAiResponseSchema,
  RegenerateKeyframeResponseSchema,
  RegenerateVoiceResponseSchema,
  RenderFinal409ErrorSchema,
  ReopenEpisodeResponseSchema,
  ResetFabricationOverridesResponseSchema,
  ResetMontagePlanResponseSchema,
  RestoreClipResponseSchema,
  SaveEpisodeStoryResponseSchema,
  SceneKeyframesBatchJobSchema,
  SelectClipLipsyncVersionResponseSchema,
  SelectClipRushVersionResponseSchema,
  SelectKeyframeVersionResponseSchema,
  SelectVoiceVersionResponseSchema,
  SfxLibraryResponseSchema,
  SnapshotExportResponseSchema,
  UndoMontagePlanResponseSchema,
  UnifiedKeyframeGenerateResponseSchema,
  UpdateClipResponseSchema,
  UpdateEpisodeDefaultFabricationModeResponseSchema,
  UpdateEpisodeVoiceCastingResponseSchema,
  UpdateMontagePlanResponseSchema,
  UpdateProjectDefaultFabricationModeResponseSchema,
  UpdateSceneResponseSchema,
  CameraMovementsResponseSchema,
  ExportIngredientsPackResponseSchema,
  ScenePromptResultSchema,
  SceneRushMutationResponseSchema,
  SceneVoiceRescueResponseSchema,
  UpdateEpisodeCartonsResponseSchema,
  UpdateSceneSettingsResponseSchema,
  DeleteClipEndKeyframeVersionResponseSchema,
  EndKeyframeMutationResponseSchema,
  SelectEndKeyframeVersionResponseSchema,
  UploadClipKeyframeResponseSchema,
  UploadEpisodeReferenceResponseSchema,
  ValidateClipEndKeyframeResponseSchema,
  ValidateClipKeyframeResponseSchema,
  ValidateDraftUniverseResponseSchema,
  ValidateEpisodeReferenceResponseSchema,
  VoiceTestResponseSchema,
  WaveformResponseSchema,
  type AddSfxToLibraryResponse,
  type AcknowledgeClipLipsyncResponse,
  type ImportClipLipsyncResponse,
  type AddEpisodeInspirationResponse,
  type BibleSummaryResponse,
  type CleanupTempResponse,
  type ClipVideoTrimResponse,
  type CloseWithBibleResponse,
  type CloseWithoutBibleResponse,
  type ClosureStateResponse,
  type CompileFrToEnResponse,
  type CreateClipResponse,
  type CreateEpisodeReferenceVariantResponse,
  type CreateEpisodeResponse,
  type CreateSceneResponse,
  type DefaultFabricationMode,
  type DeleteClipKeyframeVersionResponse,
  type DeleteClipLipsyncVersionResponse,
  type DeleteClipRushVersionResponse,
  type DeleteDraftUniverseResponse,
  type DeleteEpisodeInspirationResponse,
  type DeleteEpisodeReferenceResponse,
  type DeleteEpisodeReferenceVersionResponse,
  type DiscardClipResponse,
  type DraftMoodboardGenerateResponse,
  type DraftUniverse,
  type DraftUniversesListResponse,
  type EpisodeDetailResponse,
  type EpisodeDuplicateResponse,
  type EpisodeImportExecutedResponse,
  type EpisodeImportPreviewResponse,
  type EpisodeImportsListResponse,
  type EpisodeInspirationsListResponse,
  type EpisodePlan,
  type EpisodeReferenceVariantsListResponse,
  type EpisodeReferencesListResponse,
  type EpisodeSfxCreateResponse,
  type EpisodeSfxDeleteResponse,
  type EpisodeSfxUpdateResponse,
  type EpisodeStoryResponse,
  type EpisodesResponse,
  type ExtractKeyframeFromPreviousResponse,
  type FilmStateResponse,
  type FlowCardResponse,
  type FlowInboxResponse,
  type GenerateEpisodeReferenceResponse,
  type GenerateMissingVoicesResponse,
  type HealthResponse,
  type ImageRetouchResponse,
  type ImportClipRushResponse,
  type Job,
  type JobsListResponse,
  type MontagePlanPatch,
  type MusicSegmentCreateResponse,
  type MusicSegmentDeleteResponse,
  type MusicSegmentGenerateResponse,
  type MusicSegmentUpdateResponse,
  type PatchEpisodeReferenceResponse,
  type PatchProjectArchivedResponse,
  type PreflightResponse,
  type ProjectsResponse,
  type ProposeMontagePlanAiResponse,
  type RegenerateKeyframeResponse,
  type RegenerateVoiceResponse,
  type RenderFinal409Error,
  type ReopenEpisodeResponse,
  type ResetFabricationOverridesResponse,
  type ResetMontagePlanResponse,
  type RestoreClipResponse,
  type SaveEpisodeStoryResponse,
  type SceneKeyframesBatchJob,
  type SelectClipLipsyncVersionResponse,
  type SelectClipRushVersionResponse,
  type SelectKeyframeVersionResponse,
  type SelectVoiceVersionResponse,
  type SfxCategory,
  type SfxLibraryResponse,
  type SfxScope,
  type SnapshotExportResponse,
  type UndoMontagePlanResponse,
  type UnifiedKeyframeGenerateResponse,
  type UpdateClipResponse,
  type UpdateEpisodeDefaultFabricationModeResponse,
  type UpdateEpisodeVoiceCastingResponse,
  type UpdateMontagePlanResponse,
  type UpdateProjectDefaultFabricationModeResponse,
  type UpdateSceneResponse,
  type ActingNotes,
  type CameraMovementsResponse,
  type CartonsConfig,
  type ExportIngredientsPackResponse,
  type IngredientRef,
  type RaccordSceneMode,
  type ScenePromptResult,
  type SceneRushMutationResponse,
  type SceneVoiceRescueResponse,
  type SheetMode,
  type TargetToolV14,
  type UpdateEpisodeCartonsResponse,
  type UpdateSceneSettingsResponse,
  type VoiceRescue,
  type DeleteClipEndKeyframeVersionResponse,
  type EndKeyframeMutationResponse,
  type SelectEndKeyframeVersionResponse,
  type UploadClipKeyframeResponse,
  type UploadEpisodeReferenceResponse,
  type ValidateClipEndKeyframeResponse,
  type ValidateClipKeyframeResponse,
  type ValidateDraftUniverseResponse,
  type ValidateEpisodeReferenceResponse,
  type VoiceTestResponse,
  type WaveformResponse,
} from "../contracts/companionSchemas";
import { validateImageUploadPayload } from "./imageUploadUtils";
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
  readonly details?: unknown;

  constructor(status: number, message: string, code?: string, details?: unknown) {
    super(message);
    this.name = "CompanionHttpError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export class RenderFinalBlockedError extends CompanionHttpError {
  readonly payload: RenderFinal409Error;

  constructor(payload: RenderFinal409Error) {
    super(409, payload.message, payload.error, payload);
    this.name = "RenderFinalBlockedError";
    this.payload = payload;
  }
}

export function isRenderFinalBlockedError(err: unknown): err is RenderFinalBlockedError {
  return err instanceof RenderFinalBlockedError;
}

export class KeyframeContinuityConflictError extends CompanionHttpError {
  constructor(message: string, code?: string, details?: unknown) {
    super(409, message, code, details);
    this.name = "KeyframeContinuityConflictError";
  }
}

export function isKeyframeContinuityConflictError(
  err: unknown,
): err is KeyframeContinuityConflictError {
  return err instanceof KeyframeContinuityConflictError;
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
  if (mediaUrlOrRel.startsWith("/api/")) {
    return `${baseUrl}${mediaUrlOrRel}`;
  }
  return buildCompanionMediaUrl(projectId, episodeId, mediaUrlOrRel, baseUrl);
}

export function appendCacheBustParam(url: string, token: string): string {
  if (!token || url.startsWith("data:") || url.startsWith("blob:")) {
    return url;
  }
  const hashIndex = url.indexOf("#");
  const base = hashIndex >= 0 ? url.slice(0, hashIndex) : url;
  const hash = hashIndex >= 0 ? url.slice(hashIndex) : "";
  const encoded = encodeURIComponent(token);
  const vParamRegex = /([?&])v=[^&]*/;
  if (vParamRegex.test(base)) {
    return `${base.replace(vParamRegex, `$1v=${encoded}`)}${hash}`;
  }
  const separator = base.includes("?") ? "&" : "?";
  return `${base}${separator}v=${encoded}${hash}`;
}

export function resolveClipKeyframeMediaUrl(
  plan: Pick<
    EpisodePlan,
    | "keyframe_media_url"
    | "keyframe_rel_path"
    | "keyframe_validated"
    | "validated_keyframe_version_id"
    | "versions"
  >,
  projectId: string,
  episodeId: string,
  options?: {
    isFixture?: boolean;
    canLoadCompanionMedia?: boolean;
    cacheBust?: string | number | null;
    baseUrl?: string;
  },
): string | null {
  const isFixture = options?.isFixture ?? false;
  const canLoadCompanionMedia = options?.canLoadCompanionMedia ?? true;
  const kfSlot = plan.versions?.keyframe;
  const kfIndex = kfSlot?.active_index ?? 0;
  const validatedVid =
    plan.keyframe_validated && plan.validated_keyframe_version_id != null
      ? String(plan.validated_keyframe_version_id)
      : null;
  const validatedEntry =
    validatedVid && kfSlot?.versions
      ? kfSlot.versions.find(
          (v) => v.version_id === validatedVid || `v${v.version}` === validatedVid || String(v.version) === validatedVid,
        )
      : undefined;
  const activeEntry = validatedEntry ?? kfSlot?.versions?.[kfIndex];

  const rawSource = isFixture
    ? activeEntry?.media_url ?? plan.keyframe_media_url
    : canLoadCompanionMedia
      ? activeEntry?.media_url ?? plan.keyframe_media_url ?? plan.keyframe_rel_path
      : null;

  const resolved = resolveCompanionMediaUrl(
    rawSource,
    projectId,
    episodeId,
    options?.baseUrl,
  );
  if (!resolved) {
    return null;
  }

  const tokenParts: string[] = [];
  const activeVersion = activeEntry?.version ?? kfSlot?.active_version;
  if (typeof activeVersion === "number" && activeVersion > 0) {
    tokenParts.push(`v${activeVersion}`);
  }
  if (kfSlot && kfSlot.total_versions > 0) {
    tokenParts.push(`i${kfIndex}`);
  }
  const sha = activeEntry?.sha256 ?? kfSlot?.sha256;
  if (sha) {
    tokenParts.push(sha.slice(0, 12));
  }
  if (
    options?.cacheBust !== undefined &&
    options.cacheBust !== null &&
    String(options.cacheBust).trim() !== ""
  ) {
    tokenParts.push(String(options.cacheBust).trim());
  }

  const token = tokenParts.join("-");
  return token ? appendCacheBustParam(resolved, token) : resolved;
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

export function resolveSfxMediaUrl(
  mediaUrlOrRel: string | null | undefined,
  family?: string | null,
  filename?: string | null,
  baseUrl = COMPANION_BASE_URL,
): string | null {
  if (mediaUrlOrRel) {
    if (
      mediaUrlOrRel.startsWith("data:") ||
      mediaUrlOrRel.startsWith("blob:") ||
      mediaUrlOrRel.startsWith("http://") ||
      mediaUrlOrRel.startsWith("https://")
    ) {
      return mediaUrlOrRel;
    }
    if (mediaUrlOrRel.startsWith("/api/")) {
      return `${baseUrl}${mediaUrlOrRel}`;
    }
  }
  if (family && filename) {
    return `${baseUrl}/api/sfx/media/${encodeURIComponent(family)}/${encodeURIComponent(filename)}`;
  }
  if (mediaUrlOrRel) {
    const cleanRel = mediaUrlOrRel
      .replace(/\\/g, "/")
      .split("/")
      .filter((part) => part.length > 0)
      .map((part) => encodeURIComponent(part))
      .join("/");
    if (cleanRel) {
      return `${baseUrl}/api/sfx/media/${cleanRel}`;
    }
  }
  return null;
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
    body?: Record<string, unknown> | FormData;
    customFetch?: typeof fetch;
    timeoutMs?: number;
  } = {},
): Promise<T> {
  const fetcher = bindFetch(options.customFetch);
  const controller =
    options.timeoutMs && options.timeoutMs > 0 ? new AbortController() : null;
  let timedOut = false;
  const timer = controller
    ? setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, options.timeoutMs)
    : null;

  const init: LoopbackRequestInit = {
    method: options.method ?? "GET",
    targetAddressSpace: "loopback",
    cache: "no-store",
    ...(controller ? { signal: controller.signal } : {}),
  };
  if (options.body !== undefined) {
    if (options.body instanceof FormData) {
      init.body = options.body;
    } else {
      init.headers = { "Content-Type": "application/json" };
      init.body = JSON.stringify(options.body);
    }
  }
  let response: Response;
  try {
    response = await fetcher(`${COMPANION_BASE_URL}${path}`, init);
  } catch (error) {
    if (timedOut) {
      throw new Error(
        "Délai dépassé lors de la communication avec le poste local. Vérifiez que Google Drive est accessible et réessayez.",
      );
    }
    if (error instanceof TypeError) {
      throw new Error(
        "Impossible de joindre le poste local pour cette action. Vérifiez que le compagnon PC est démarré puis réessayez.",
      );
    }
    throw error;
  } finally {
    if (timer !== null) {
      clearTimeout(timer);
    }
  }
  if (!response.ok) {
    let errorMessage = `Requête locale refusée (${response.status}) sur ${path}.`;
    let errorCode: string | undefined;
    let errorDetails: unknown;
    try {
      const rawErrBody: unknown = await response.json();
      errorDetails = rawErrBody;
      const errBody = rawErrBody as { error?: unknown; message?: unknown };
      if (typeof errBody.message === "string" && errBody.message.trim()) {
        errorMessage = errBody.message;
      }
      if (typeof errBody.error === "string" && errBody.error.trim()) {
        errorCode = errBody.error;
      }
    } catch {
      // Keep default status message
    }
    throw new CompanionHttpError(response.status, errorMessage, errorCode, errorDetails);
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

export function fetchJob(
  jobId: string,
  sinceLine = 0,
  customFetch?: typeof fetch,
): Promise<Job> {
  return requestCompanionJson(
    `/api/jobs/${encodeURIComponent(jobId)}?since_line=${encodeURIComponent(String(sinceLine))}`,
    JobSchema,
    { customFetch },
  );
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
  timeoutMs = 30000,
): Promise<SnapshotExportResponse> {
  return requestCompanionJson("/api/drive/export-snapshot", SnapshotExportResponseSchema, {
    method: "POST",
    body: {},
    customFetch,
    timeoutMs,
  });
}

// --- J2a: Épisodes / Atelier / Story / IA / Références / Voix ---

export interface CreateEpisodePayload {
  title: string;
  episode_id?: string;
  ratio_image?: string;
  initial_text?: string;
  duree_totale_cible_sec?: number;
  default_fabrication_mode?: DefaultFabricationMode | null;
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

export type ImportEpisodeRequest =
  | {
      mode: "auto";
      filename?: string;
      rel_path?: string;
      dry_run?: boolean;
      preview?: boolean;
    }
  | {
      mode: "manual";
      payload: Record<string, unknown>;
      dry_run?: boolean;
      preview?: boolean;
    };

export function listEpisodeImports(
  projectId: string,
  customFetch?: typeof fetch,
): Promise<EpisodeImportsListResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episode-imports`,
    EpisodeImportsListResponseSchema,
    { customFetch },
  );
}

export function importEpisode(
  projectId: string,
  payload: ImportEpisodeRequest & { dry_run: true },
  customFetch?: typeof fetch,
): Promise<EpisodeImportPreviewResponse>;
export function importEpisode(
  projectId: string,
  payload: ImportEpisodeRequest & { preview: true },
  customFetch?: typeof fetch,
): Promise<EpisodeImportPreviewResponse>;
export function importEpisode(
  projectId: string,
  payload: ImportEpisodeRequest,
  customFetch?: typeof fetch,
): Promise<EpisodeImportPreviewResponse | EpisodeImportExecutedResponse>;
export function importEpisode(
  projectId: string,
  payload: ImportEpisodeRequest,
  customFetch?: typeof fetch,
): Promise<EpisodeImportPreviewResponse | EpisodeImportExecutedResponse> {
  const path = `/api/projects/${encodeURIComponent(projectId)}/episodes/import`;
  const body = payload as unknown as Record<string, unknown>;
  if (payload.dry_run || payload.preview) {
    return requestCompanionJson(path, EpisodeImportPreviewResponseSchema, {
      method: "POST",
      body,
      customFetch,
    });
  }
  return requestCompanionJson(path, EpisodeImportExecutedResponseSchema, {
    method: "POST",
    body,
    customFetch,
  });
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
  ref_type: "PERSO" | "DECOR" | "AUTRE";
  name?: string;
  ref_id?: string;
  description_fr?: string;
  style_context?: string;
  prompt_en?: string;
  sheet_mode?: SheetMode;
  inspiration_ids?: string[];
  extra_reference_ids?: string[];
  mock_ai?: boolean;
}

export interface AddEpisodeInspirationPayload {
  filename: string;
  content_base64: string;
  role?: string;
  note_fr?: string;
  entity_refs?: string[];
}

export function listEpisodeInspirations(
  projectId: string,
  episodeId: string,
  customFetch?: typeof fetch,
): Promise<EpisodeInspirationsListResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/inspirations`,
    EpisodeInspirationsListResponseSchema,
    { customFetch },
  );
}

export function addEpisodeInspiration(
  projectId: string,
  episodeId: string,
  payload: AddEpisodeInspirationPayload,
  customFetch?: typeof fetch,
): Promise<AddEpisodeInspirationResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/inspirations`,
    AddEpisodeInspirationResponseSchema,
    {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export function deleteEpisodeInspiration(
  projectId: string,
  episodeId: string,
  inspirationId: string,
  customFetch?: typeof fetch,
): Promise<DeleteEpisodeInspirationResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/inspirations/${encodeURIComponent(inspirationId)}`,
    DeleteEpisodeInspirationResponseSchema,
    {
      method: "DELETE",
      customFetch,
    },
  );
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
  payload: {
    active_version?: number;
    active_index?: number;
    validated?: boolean;
    sheet_mode?: SheetMode;
    extra_reference_ids?: string[];
  },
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

export function deleteEpisodeReference(
  projectId: string,
  episodeId: string,
  refId: string,
  versionIndex?: number,
  customFetch?: typeof fetch,
): Promise<DeleteEpisodeReferenceResponse> {
  const qs =
    versionIndex !== undefined
      ? `?version_index=${encodeURIComponent(String(versionIndex))}`
      : "";
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/references/${encodeURIComponent(refId)}${qs}`,
    DeleteEpisodeReferenceResponseSchema,
    {
      method: "DELETE",
      customFetch,
    },
  );
}

export function validateEpisodeReference(
  projectId: string,
  episodeId: string,
  refId: string,
  payload: { version_id?: string | number; version_index?: number; validated: boolean },
  customFetch?: typeof fetch,
): Promise<ValidateEpisodeReferenceResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/references/${encodeURIComponent(refId)}/validate`,
    ValidateEpisodeReferenceResponseSchema,
    {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export function deleteEpisodeReferenceVersion(
  projectId: string,
  episodeId: string,
  refId: string,
  versionId: string | number,
  customFetch?: typeof fetch,
): Promise<DeleteEpisodeReferenceVersionResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/references/${encodeURIComponent(refId)}/versions/${encodeURIComponent(String(versionId))}`,
    DeleteEpisodeReferenceVersionResponseSchema,
    {
      method: "DELETE",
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

// --- J3a: Atelier Montage, Formes d'onde, SFX & Musique ---

export interface CreateScenePayload {
  scene_id?: string;
  titre?: string;
  atmosphere?: string;
  decor_id?: string | null;
  create_initial_clip?: boolean;
  initial_clip_description?: string;
}

export function createScene(
  projectId: string,
  episodeId: string,
  payload: CreateScenePayload,
  customFetch?: typeof fetch,
): Promise<CreateSceneResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/scenes`,
    CreateSceneResponseSchema,
    {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export interface UpdateScenePayload {
  titre?: string;
  atmosphere?: string;
  decor_id?: string | null;
}

export function updateScene(
  projectId: string,
  episodeId: string,
  sceneId: string,
  payload: UpdateScenePayload,
  customFetch?: typeof fetch,
): Promise<UpdateSceneResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/scenes/${encodeURIComponent(sceneId)}`,
    UpdateSceneResponseSchema,
    {
      method: "PATCH",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export interface CreateClipPayload {
  after_clip_code?: string;
  after_clip_id?: string;
  scene_id?: string;
  description_fr?: string;
  niveau_fabrication?: "ANIMATION_FLOW" | "LIPSYNC_LOCAL" | "KEN_BURNS_2D";
  cadrage_lip_sync?: string;
  duree_cible_sec?: number;
  personnage?: string | null;
  dialogue?: string;
}

export function createClip(
  projectId: string,
  episodeId: string,
  payload: CreateClipPayload,
  customFetch?: typeof fetch,
): Promise<CreateClipResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/clips`,
    CreateClipResponseSchema,
    {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export interface UpdateClipPayload {
  scene_id?: string;
  description_fr?: string;
  prompt_image_en?: string | null;
  prompt_video_en?: string | null;
  personnage?: string | null;
  personnages_presents?: string[];
  variantes_personnages?: string[];
  decor_id?: string | null;
  flow_extra_reference_ids?: string[];
  flow_extra_inspiration_ids?: string[];
  use_next_clip_end_frame?: boolean;
  dialogue?: string;
  emotion_vocale?: string | null;
  voix_off?: string | null;
  niveau_fabrication?: "ANIMATION_FLOW" | "LIPSYNC_LOCAL" | "KEN_BURNS_2D";
  fabrication_override?: DefaultFabricationMode | null;
  cadrage_lip_sync?: string | null;
  duree_cible_sec?: number | "auto" | null;
  palier_flow_sec?: number | null;
  face_side?: "left" | "center" | "right" | "auto" | null;
  audio_natif_volume?: number;
  trim_start_sec?: number | null;
  trim_end_sec?: number | null;
  voice_offset_sec?: number;
  camera_movement_id?: string | null;
  raccord_scene_mode?: RaccordSceneMode | null;
  include_keyframe_in_scene_prompt?: boolean;
}

export function normalizeClipUpdateHttpError(err: unknown): Error {
  if (!(err instanceof CompanionHttpError) || err.status !== 400) {
    return err instanceof Error ? err : new Error("Impossible de mettre à jour ce clip.");
  }
  const cleanMsg = err.message.trim();
  if (/audio_natif|son natif|plan parl|spoken|native_audio/i.test(cleanMsg)) {
    return new CompanionHttpError(
      400,
      "Le son d'origine de la vidéo est désactivé sur les plans parlés pour préserver la netteté de la voix.",
      err.code,
      err.details,
    );
  }
  if (/trim|voix|0[.,]18|marge|tronqu/i.test(cleanMsg)) {
    return new CompanionHttpError(
      400,
      "La coupe demandée tronquerait la voix : la fin doit rester au moins 0,18 s après la fin de la voix.",
      err.code,
      err.details,
    );
  }
  const sanitized = cleanMsg
    .replace(/\b(audio_natif_volume|trim_start_sec|trim_end_sec|use_next_clip_end_frame|voice_offset_sec)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  return new CompanionHttpError(
    400,
    sanitized || "Les réglages demandés pour ce clip sont invalides.",
    err.code,
    err.details,
  );
}

export function normalizeClipTrimHttpError(err: unknown): Error {
  if (!(err instanceof CompanionHttpError) || err.status !== 400) {
    return err instanceof Error ? err : new Error("Impossible d'enregistrer la coupe vidéo.");
  }
  const cleanMsg = err.message.trim();
  if (/trim|voix|0[.,]18|marge|tronqu/i.test(cleanMsg)) {
    return new CompanionHttpError(
      400,
      "La coupe demandée tronquerait la voix : la fin doit rester au moins 0,18 s après la fin de la voix.",
      err.code,
      err.details,
    );
  }
  const sanitized = cleanMsg
    .replace(/\b(trim_start_sec|trim_end_sec)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  return new CompanionHttpError(
    400,
    sanitized || "Les bornes de coupe vidéo sont invalides.",
    err.code,
    err.details,
  );
}

export function updateClip(
  projectId: string,
  episodeId: string,
  clipId: string,
  payload: UpdateClipPayload,
  customFetch?: typeof fetch,
): Promise<UpdateClipResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/clips/${encodeURIComponent(clipId)}`,
    UpdateClipResponseSchema,
    {
      method: "PATCH",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  ).catch((err: unknown) => {
    throw normalizeClipUpdateHttpError(err);
  });
}

export function discardClip(
  projectId: string,
  episodeId: string,
  clipId: string,
  customFetch?: typeof fetch,
): Promise<DiscardClipResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/clips/${encodeURIComponent(clipId)}/discard`,
    DiscardClipResponseSchema,
    { method: "POST", body: {}, customFetch },
  );
}

export function restoreClip(
  projectId: string,
  episodeId: string,
  clipId: string,
  customFetch?: typeof fetch,
): Promise<RestoreClipResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/clips/${encodeURIComponent(clipId)}/restore`,
    RestoreClipResponseSchema,
    { method: "POST", body: {}, customFetch },
  );
}

export function regenerateKeyframe(
  projectId: string,
  episodeId: string,
  clipId: string,
  payload: {
    description_fr?: string;
    prompt_image_en?: string;
    compile_fr_en?: boolean;
    count?: 1 | 2 | 3;
    mock_ai?: boolean;
  } = {},
  customFetch?: typeof fetch,
): Promise<RegenerateKeyframeResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/clips/${encodeURIComponent(clipId)}/regenerate-keyframe`,
    RegenerateKeyframeResponseSchema,
    {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export interface UnifiedKeyframeGeneratePayload {
  mode: "from_scratch" | "retouch_current";
  prompt_fr?: string;
  prompt_en?: string;
  prompt_image_en?: string;
  reference_ids?: string[];
  variant_ids?: string[];
  inspiration_ids?: string[];
  keyframe_clip_ids?: string[];
  preserve_composition?: boolean;
  count?: 1 | 2 | 3;
  compile_fr_en?: boolean;
  mock_ai?: boolean;
}

export function generateClipKeyframeUnified(
  projectId: string,
  episodeId: string,
  planId: string,
  payload: UnifiedKeyframeGeneratePayload,
  customFetch?: typeof fetch,
): Promise<UnifiedKeyframeGenerateResponse> {
  return requestCompanionJson(
    `/api/episodes/${encodeURIComponent(projectId)}/${encodeURIComponent(episodeId)}/plans/${encodeURIComponent(planId)}/generate-keyframe`,
    UnifiedKeyframeGenerateResponseSchema,
    {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export function selectClipActiveKeyframe(
  projectId: string,
  episodeId: string,
  planId: string,
  payload: { version_index: number },
  customFetch?: typeof fetch,
): Promise<SelectKeyframeVersionResponse> {
  return requestCompanionJson(
    `/api/episodes/${encodeURIComponent(projectId)}/${encodeURIComponent(episodeId)}/plans/${encodeURIComponent(planId)}/active-keyframe`,
    SelectKeyframeVersionResponseSchema,
    {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export function selectKeyframeVersion(
  projectId: string,
  episodeId: string,
  clipId: string,
  payload: { active_index?: number; active_version?: number },
  customFetch?: typeof fetch,
): Promise<SelectKeyframeVersionResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/clips/${encodeURIComponent(clipId)}/keyframe-version`,
    SelectKeyframeVersionResponseSchema,
    {
      method: "PATCH",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export function validateClipKeyframe(
  projectId: string,
  episodeId: string,
  clipCode: string,
  payload: { version_id?: string | number; version_index?: number; validated: boolean },
  customFetch?: typeof fetch,
): Promise<ValidateClipKeyframeResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/clips/${encodeURIComponent(clipCode)}/keyframe/validate`,
    ValidateClipKeyframeResponseSchema,
    {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export function deleteClipKeyframeVersion(
  projectId: string,
  episodeId: string,
  clipCode: string,
  versionId: string | number,
  customFetch?: typeof fetch,
): Promise<DeleteClipKeyframeVersionResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/clips/${encodeURIComponent(clipCode)}/keyframe/versions/${encodeURIComponent(String(versionId))}`,
    DeleteClipKeyframeVersionResponseSchema,
    {
      method: "DELETE",
      customFetch,
    },
  );
}

export function regenerateVoice(
  projectId: string,
  episodeId: string,
  clipId: string,
  payload: {
    text_fr?: string;
    dialogue?: string;
    personnage?: string;
    emotion_vocale?: string;
    voice?: string;
    mock_ai?: boolean;
  } = {},
  customFetch?: typeof fetch,
): Promise<RegenerateVoiceResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/clips/${encodeURIComponent(clipId)}/regenerate-voice`,
    RegenerateVoiceResponseSchema,
    {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export function selectVoiceVersion(
  projectId: string,
  episodeId: string,
  clipId: string,
  payload: { active_index?: number; active_version?: number },
  customFetch?: typeof fetch,
): Promise<SelectVoiceVersionResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/clips/${encodeURIComponent(clipId)}/voice-version`,
    SelectVoiceVersionResponseSchema,
    {
      method: "PATCH",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export function duplicateEpisode(
  projectId: string,
  episodeId: string,
  payload: { trial_label?: string; suffix?: string } = {},
  customFetch?: typeof fetch,
): Promise<EpisodeDuplicateResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/duplicate`,
    EpisodeDuplicateResponseSchema,
    {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export type GetWaveformQuery =
  | { source?: "episode"; rel_path: string; buckets?: number }
  | { source: "sfx"; family: string; filename: string; buckets?: number };

export function getWaveform(
  projectId: string,
  episodeId: string,
  query: GetWaveformQuery,
  customFetch?: typeof fetch,
): Promise<WaveformResponse> {
  const params = new URLSearchParams();
  if (query.buckets !== undefined) {
    params.set("buckets", String(query.buckets));
  }
  if (query.source === "sfx") {
    params.set("source", "sfx");
    params.set("family", query.family);
    params.set("filename", query.filename);
  } else {
    params.set("rel_path", query.rel_path);
  }
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/waveform?${params.toString()}`,
    WaveformResponseSchema,
    { customFetch },
  );
}

export function getSfxLibrary(customFetch?: typeof fetch): Promise<SfxLibraryResponse> {
  return requestCompanionJson("/api/sfx/library", SfxLibraryResponseSchema, { customFetch });
}

export interface AddSfxToLibraryPayload {
  family: string;
  filename: string;
  content_base64: string;
  title?: string;
  tags?: string[];
  on_collision?: "suffix" | "error";
}

export function addSfxToLibrary(
  payload: AddSfxToLibraryPayload,
  customFetch?: typeof fetch,
): Promise<AddSfxToLibraryResponse> {
  return requestCompanionJson("/api/sfx/library/add", AddSfxToLibraryResponseSchema, {
    method: "POST",
    body: payload as unknown as Record<string, unknown>,
    customFetch,
  });
}

export interface CreateEpisodeSfxPayload {
  family: string;
  filename?: string;
  label?: string;
  scope: SfxScope;
  sfx_category?: SfxCategory;
  offset_sec?: number;
  clip_id?: string | null;
  target_clip_id?: string | null;
  scene_ids?: string[];
  start_scene_id?: string;
  end_scene_id?: string;
  variant_index?: number;
  volume?: number;
}

export function createEpisodeSfx(
  projectId: string,
  episodeId: string,
  payload: CreateEpisodeSfxPayload,
  customFetch?: typeof fetch,
): Promise<EpisodeSfxCreateResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/sfx`,
    EpisodeSfxCreateResponseSchema,
    {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export interface UpdateEpisodeSfxPayload {
  scope?: SfxScope;
  sfx_category?: SfxCategory;
  offset_sec?: number;
  scene_id?: string | null;
  scene_start?: string | null;
  scene_end?: string | null;
  start_scene_id?: string;
  end_scene_id?: string;
  scene_ids?: string[];
  clip_id?: string | null;
  target_clip_id?: string | null;
  clip_code?: string | null;
  volume?: number;
  volume_db?: number;
  family?: string;
  filename?: string | null;
  library_rel_path?: string | null;
  source_rel_path?: string | null;
  variant_index?: number;
  label?: string;
  removed?: boolean;
}

export function updateEpisodeSfx(
  projectId: string,
  episodeId: string,
  sfxId: string,
  payload: UpdateEpisodeSfxPayload,
  customFetch?: typeof fetch,
): Promise<EpisodeSfxUpdateResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/sfx/${encodeURIComponent(sfxId)}`,
    EpisodeSfxUpdateResponseSchema,
    {
      method: "PATCH",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export function deleteEpisodeSfx(
  projectId: string,
  episodeId: string,
  sfxId: string,
  customFetch?: typeof fetch,
): Promise<EpisodeSfxDeleteResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/sfx/${encodeURIComponent(sfxId)}`,
    EpisodeSfxDeleteResponseSchema,
    { method: "DELETE", customFetch },
  );
}

export interface CreateMusicSegmentPayload {
  segment_id?: string;
  label?: string;
  start_scene: string;
  end_scene: string;
  volume?: number;
  prompt_fr?: string;
  prompt_en?: string;
}

export function createMusicSegment(
  projectId: string,
  episodeId: string,
  payload: CreateMusicSegmentPayload,
  customFetch?: typeof fetch,
): Promise<MusicSegmentCreateResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/music-segments`,
    MusicSegmentCreateResponseSchema,
    {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export interface UpdateMusicSegmentPayload {
  label?: string;
  start_scene?: string;
  end_scene?: string;
  volume?: number;
  volume_db?: number;
  prompt_fr?: string;
  prompt_en?: string;
  active_take_index?: number;
}

export function updateMusicSegment(
  projectId: string,
  episodeId: string,
  segmentId: string,
  payload: UpdateMusicSegmentPayload,
  customFetch?: typeof fetch,
): Promise<MusicSegmentUpdateResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/music-segments/${encodeURIComponent(segmentId)}`,
    MusicSegmentUpdateResponseSchema,
    {
      method: "PATCH",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export function generateMusicTake(
  projectId: string,
  episodeId: string,
  segmentId: string,
  payload: { prompt_fr?: string; prompt_en?: string; duration_sec?: number; mock_ai?: boolean } = {},
  customFetch?: typeof fetch,
): Promise<MusicSegmentGenerateResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/music-segments/${encodeURIComponent(segmentId)}/generate`,
    MusicSegmentGenerateResponseSchema,
    {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export function deleteMusicSegment(
  projectId: string,
  episodeId: string,
  segmentId: string,
  customFetch?: typeof fetch,
): Promise<MusicSegmentDeleteResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/music-segments/${encodeURIComponent(segmentId)}`,
    MusicSegmentDeleteResponseSchema,
    { method: "DELETE", customFetch },
  );
}

// --- J4a/J4b: Google Flow, Boîte de réception, Ken Burns 2D & Synchro labiale locale ---

export function getFlowInbox(
  limit = 20,
  customFetch?: typeof fetch,
): Promise<FlowInboxResponse> {
  return requestCompanionJson(
    `/api/flow/inbox?limit=${encodeURIComponent(String(limit))}`,
    FlowInboxResponseSchema,
    { customFetch },
  );
}

export function getClipFlowCard(
  projectId: string,
  episodeId: string,
  clipId: string,
  customFetch?: typeof fetch,
): Promise<FlowCardResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/clips/${encodeURIComponent(clipId)}/flow-card`,
    FlowCardResponseSchema,
    { customFetch },
  );
}

export type ImportClipRushPayload =
  | { source: "inbox"; filename: string }
  | { source: "upload"; filename: string; content_base64: string };

export function importClipRush(
  projectId: string,
  episodeId: string,
  clipId: string,
  payload: ImportClipRushPayload,
  customFetch?: typeof fetch,
): Promise<ImportClipRushResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/clips/${encodeURIComponent(clipId)}/import-rush`,
    ImportClipRushResponseSchema,
    {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export type VersionSelectionInput = number | { active_index?: number; active_version?: number };

function normalizeVersionSelectionPayload(
  input: VersionSelectionInput,
): { active_index?: number; active_version?: number } {
  return typeof input === "number" ? { active_index: input } : input;
}

export function selectClipRushVersion(
  projectId: string,
  episodeId: string,
  clipId: string,
  versionId: VersionSelectionInput,
  customFetch?: typeof fetch,
): Promise<SelectClipRushVersionResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/clips/${encodeURIComponent(clipId)}/rush-version`,
    SelectClipRushVersionResponseSchema,
    {
      method: "PATCH",
      body: normalizeVersionSelectionPayload(versionId) as Record<string, unknown>,
      customFetch,
    },
  );
}

export function deleteClipRushVersion(
  projectId: string,
  episodeId: string,
  clipId: string,
  versionId: string | number,
  customFetch?: typeof fetch,
): Promise<DeleteClipRushVersionResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/clips/${encodeURIComponent(clipId)}/rush-version/${encodeURIComponent(String(versionId))}`,
    DeleteClipRushVersionResponseSchema,
    {
      method: "DELETE",
      customFetch,
    },
  );
}

/**
 * Supprime une prise lipsync par index 0-based (CD-18 / REX-PV-59).
 */
export function deleteClipLipsyncVersion(
  projectId: string,
  episodeId: string,
  planId: string,
  versionIndex: number,
  customFetch?: typeof fetch,
): Promise<DeleteClipLipsyncVersionResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/plans/${encodeURIComponent(planId)}/lipsync-versions/${encodeURIComponent(String(versionIndex))}`,
    DeleteClipLipsyncVersionResponseSchema,
    {
      method: "DELETE",
      customFetch,
    },
  );
}

/**
 * Définit le mode de fabrication par défaut d'un projet (CD-17 / REX-PV-58).
 */
export function updateProjectDefaultFabricationMode(
  projectId: string,
  defaultFabricationMode: DefaultFabricationMode | null,
  customFetch?: typeof fetch,
): Promise<UpdateProjectDefaultFabricationModeResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/default-fabrication-mode`,
    UpdateProjectDefaultFabricationModeResponseSchema,
    {
      method: "PATCH",
      body: { default_fabrication_mode: defaultFabricationMode },
      customFetch,
    },
  );
}

/**
 * Définit le mode de fabrication par défaut d'un épisode (CD-17 / REX-PV-58).
 */
export function updateEpisodeDefaultFabricationMode(
  projectId: string,
  episodeId: string,
  defaultFabricationMode: DefaultFabricationMode | null,
  customFetch?: typeof fetch,
): Promise<UpdateEpisodeDefaultFabricationModeResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/default-fabrication-mode`,
    UpdateEpisodeDefaultFabricationModeResponseSchema,
    {
      method: "PATCH",
      body: { default_fabrication_mode: defaultFabricationMode },
      customFetch,
    },
  );
}

/**
 * Réinitialise tous les débrayages de mode de fabrication d'un épisode (CD-17 / REX-PV-58).
 */
export function resetEpisodeFabricationOverrides(
  projectId: string,
  episodeId: string,
  customFetch?: typeof fetch,
): Promise<ResetFabricationOverridesResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/fabrication-overrides/reset`,
    ResetFabricationOverridesResponseSchema,
    {
      method: "POST",
      body: {},
      customFetch,
    },
  );
}

export type KenBurnsMotion = "zoom_in" | "zoom_out" | "pan_left" | "pan_right";

export interface RenderClipKenBurnsPayload {
  motion?: KenBurnsMotion;
  duration_sec?: number;
  mock_render?: boolean;
}

export function renderClipKenBurns(
  projectId: string,
  episodeId: string,
  clipId: string,
  payload: RenderClipKenBurnsPayload = {},
  customFetch?: typeof fetch,
): Promise<Job> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/clips/${encodeURIComponent(clipId)}/render-ken-burns`,
    JobSchema,
    {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export interface RunClipLipsyncPayload {
  face_side?: "left" | "center" | "right" | "auto";
  mock_ai?: boolean;
}

export function runClipLipsync(
  projectId: string,
  episodeId: string,
  clipId: string,
  payload: RunClipLipsyncPayload = {},
  customFetch?: typeof fetch,
): Promise<Job> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/clips/${encodeURIComponent(clipId)}/run-lipsync`,
    JobSchema,
    {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export function acknowledgeClipLipsync(
  projectId: string,
  episodeId: string,
  clipId: string,
  customFetch?: typeof fetch,
): Promise<AcknowledgeClipLipsyncResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/clips/${encodeURIComponent(clipId)}/acknowledge-lipsync`,
    AcknowledgeClipLipsyncResponseSchema,
    {
      method: "POST",
      body: {},
      customFetch,
    },
  );
}

export interface ImportClipLipsyncPayload {
  filename: string;
  content_base64: string;
}

export function importClipLipsync(
  projectId: string,
  episodeId: string,
  clipId: string,
  payload: ImportClipLipsyncPayload,
  customFetch?: typeof fetch,
): Promise<ImportClipLipsyncResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/clips/${encodeURIComponent(clipId)}/import-lipsync`,
    ImportClipLipsyncResponseSchema,
    {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export interface RunEpisodeLipsyncBatchPayload {
  clip_ids?: string[];
  force?: boolean;
  face_side?: "left" | "center" | "right" | "auto";
  mock_ai?: boolean;
}

export function runEpisodeLipsyncBatch(
  projectId: string,
  episodeId: string,
  payload: RunEpisodeLipsyncBatchPayload = {},
  customFetch?: typeof fetch,
): Promise<Job> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/run-lipsync-batch`,
    JobSchema,
    {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export function selectClipLipsyncVersion(
  projectId: string,
  episodeId: string,
  clipId: string,
  versionId: VersionSelectionInput,
  customFetch?: typeof fetch,
): Promise<SelectClipLipsyncVersionResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/clips/${encodeURIComponent(clipId)}/lipsync-version`,
    SelectClipLipsyncVersionResponseSchema,
    {
      method: "PATCH",
      body: normalizeVersionSelectionPayload(versionId) as Record<string, unknown>,
      customFetch,
    },
  );
}

// --- J5a/J5b: Film final, garde-fou 409, clôture 3 issues, Corbeille Windows & réouverture Option A ---

export interface RenderOptionsPayload {
  etalonnage?: "neutre" | "froid" | "chaud" | "retropunk" | "noir_et_blanc" | "aucun";
  grain?: number;
  plans?: string;
  no_finish?: boolean;
  no_habillage?: boolean;
  no_loudnorm?: boolean;
  no_contact_sheet?: boolean;
  no_scene_cache?: boolean;
  no_music?: boolean;
  cpu_only?: boolean;
  mock_render?: boolean;
  scene_id?: string;
}

export function fetchEpisodeFilmState(
  projectId: string,
  episodeId: string,
  customFetch?: typeof fetch,
): Promise<FilmStateResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/film`,
    FilmStateResponseSchema,
    { customFetch },
  );
}

export function startRenderPreview(
  projectId: string,
  episodeId: string,
  payload: RenderOptionsPayload = {},
  customFetch?: typeof fetch,
): Promise<Job> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/render/preview`,
    JobSchema,
    {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export function startScenePreviewRender(
  projectId: string,
  episodeId: string,
  sceneId: string,
  payload: Omit<RenderOptionsPayload, "scene_id"> = {},
  customFetch?: typeof fetch,
): Promise<Job> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/scenes/${encodeURIComponent(sceneId)}/render/preview`,
    JobSchema,
    {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export async function startRenderFinal(
  projectId: string,
  episodeId: string,
  payload: RenderOptionsPayload = {},
  customFetch?: typeof fetch,
): Promise<Job> {
  try {
    return await requestCompanionJson(
      `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/render/final`,
      JobSchema,
      {
        method: "POST",
        body: payload as unknown as Record<string, unknown>,
        customFetch,
      },
    );
  } catch (err) {
    if (err instanceof CompanionHttpError && err.status === 409 && err.details) {
      const parsed = RenderFinal409ErrorSchema.safeParse(err.details);
      if (parsed.success) {
        throw new RenderFinalBlockedError(parsed.data);
      }
    }
    throw err;
  }
}

export function fetchEpisodeClosureState(
  projectId: string,
  episodeId: string,
  customFetch?: typeof fetch,
): Promise<ClosureStateResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/closure`,
    ClosureStateResponseSchema,
    { customFetch },
  );
}

export interface CloseWithBiblePayload {
  selected_ids?: string[];
  notes?: string;
}

export function closeEpisodeWithBible(
  projectId: string,
  episodeId: string,
  payload: CloseWithBiblePayload = {},
  customFetch?: typeof fetch,
): Promise<CloseWithBibleResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/closure/with-bible`,
    CloseWithBibleResponseSchema,
    {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export interface CloseWithoutBiblePayload {
  archive_trial?: boolean;
  reason?: string;
}

export function closeEpisodeWithoutBible(
  projectId: string,
  episodeId: string,
  payload: CloseWithoutBiblePayload = {},
  customFetch?: typeof fetch,
): Promise<CloseWithoutBibleResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/closure/without-bible`,
    CloseWithoutBibleResponseSchema,
    {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export interface CleanupTempPayload {
  categories?: string[];
  rel_paths?: string[];
}

export function cleanupEpisodeTempFiles(
  projectId: string,
  episodeId: string,
  payload: CleanupTempPayload = {},
  customFetch?: typeof fetch,
): Promise<CleanupTempResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/closure/cleanup-temp`,
    CleanupTempResponseSchema,
    {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export interface ReopenEpisodePayload {
  phase?: string;
  reason?: string;
}

export function reopenEpisode(
  projectId: string,
  episodeId: string,
  payload: ReopenEpisodePayload = {},
  customFetch?: typeof fetch,
): Promise<ReopenEpisodeResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/closure/reopen`,
    ReopenEpisodeResponseSchema,
    {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

// --- J5.5a: Niveau 2 (Raccord 1 clic, Rognage chirurgical, Retouche Mix & Match, Variantes d'état) ---

export async function extractKeyframeFromPreviousClip(
  projectId: string,
  episodeId: string,
  clipCode: string,
  customFetch?: typeof fetch,
): Promise<ExtractKeyframeFromPreviousResponse> {
  try {
    return await requestCompanionJson(
      `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/clips/${encodeURIComponent(clipCode)}/keyframe/from-previous-clip`,
      ExtractKeyframeFromPreviousResponseSchema,
      {
        method: "POST",
        body: {},
        customFetch,
      },
    );
  } catch (err) {
    if (err instanceof CompanionHttpError && err.status === 409) {
      throw new KeyframeContinuityConflictError(err.message, err.code, err.details);
    }
    throw err;
  }
}

export type TrimClipVideoPayload =
  | {
      trim_start_sec: number;
      trim_end_sec: number;
      mock_render?: boolean;
    }
  | {
      reset: true;
    };

export function trimClipVideo(
  projectId: string,
  episodeId: string,
  clipCode: string,
  payload: TrimClipVideoPayload,
  customFetch?: typeof fetch,
): Promise<ClipVideoTrimResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/clips/${encodeURIComponent(clipCode)}/video/trim`,
    ClipVideoTrimResponseSchema,
    {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  ).catch((err: unknown) => {
    throw normalizeClipTrimHttpError(err);
  });
}

export interface RetouchClipKeyframePayload {
  instruction_fr: string;
  instruction_en?: string;
  reference_paths?: string[];
  preserve_composition?: boolean;
  model?: string;
  mock_ai?: boolean;
}

export function retouchClipKeyframe(
  projectId: string,
  episodeId: string,
  clipCode: string,
  payload: RetouchClipKeyframePayload,
  customFetch?: typeof fetch,
): Promise<ImageRetouchResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/clips/${encodeURIComponent(clipCode)}/keyframe/retouch`,
    ImageRetouchResponseSchema,
    {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export function listEpisodeReferenceVariants(
  projectId: string,
  episodeId: string,
  character?: string,
  customFetch?: typeof fetch,
): Promise<EpisodeReferenceVariantsListResponse> {
  const qs =
    character && character.trim()
      ? `?character=${encodeURIComponent(character.trim())}`
      : "";
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/references/variants${qs}`,
    EpisodeReferenceVariantsListResponseSchema,
    { customFetch },
  );
}

export interface CreateEpisodeReferenceVariantPayload {
  character?: string;
  entity_type?: "personnage" | "lieu" | "element";
  entity?: string;
  base_ref_id?: string;
  variant: string;
  description_fr?: string;
  prompt_en?: string;
  content_base64?: string;
  mock_ai?: boolean;
}

export function createEpisodeReferenceVariant(
  projectId: string,
  episodeId: string,
  payload: CreateEpisodeReferenceVariantPayload,
  customFetch?: typeof fetch,
): Promise<CreateEpisodeReferenceVariantResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/references/variants`,
    CreateEpisodeReferenceVariantResponseSchema,
    {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

// --- Lot 4 (REX-PV-11): Génération en lot incrémental des images clés manquantes d'une scène ---

export interface StartSceneMissingKeyframesBatchPayload {
  count?: 1 | 2 | 3;
  compile_fr_en?: boolean;
  style_context?: string;
  mock_ai?: boolean;
}

export function startSceneMissingKeyframesBatch(
  projectId: string,
  episodeId: string,
  sceneId: string,
  payload: StartSceneMissingKeyframesBatchPayload = {},
  customFetch?: typeof fetch,
): Promise<SceneKeyframesBatchJob> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/scenes/${encodeURIComponent(sceneId)}/generate-missing-keyframes`,
    SceneKeyframesBatchJobSchema,
    {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

// --- Lot 3a (v1.2): Casting vocal fusionné & génération des voix manquantes ---

export interface UpdateEpisodeVoiceCastingPayload {
  character_key: string;
  voice_name: string;
  voice_prompt_en?: string | null;
  style_defaut?: string;
  moteur?: string;
  label?: string;
}

export async function updateEpisodeVoiceCasting(
  projectId: string,
  episodeId: string,
  payload: UpdateEpisodeVoiceCastingPayload,
  customFetch?: typeof fetch,
): Promise<UpdateEpisodeVoiceCastingResponse> {
  try {
    return await requestCompanionJson(
      `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/voice-casting`,
      UpdateEpisodeVoiceCastingResponseSchema,
      {
        method: "PATCH",
        body: payload as unknown as Record<string, unknown>,
        customFetch,
      },
    );
  } catch (err) {
    if (err instanceof CompanionHttpError && err.status === 403) {
      throw new CompanionHttpError(
        403,
        err.message || "Cette voix officielle de la Bible est en lecture seule.",
        err.code ?? "forbidden",
        err.details,
      );
    }
    throw err;
  }
}

export interface GenerateMissingVoicesPayload {
  mock_ai?: boolean;
}

export function generateMissingVoices(
  projectId: string,
  episodeId: string,
  payload: GenerateMissingVoicesPayload = {},
  customFetch?: typeof fetch,
): Promise<GenerateMissingVoicesResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/voices/generate-missing`,
    GenerateMissingVoicesResponseSchema,
    {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

// --- Lot 4a/4b (v1.2): Plan de Montage déclaratif H & Consigne au monteur IA ---

export function formatMontagePlanConflict422Fr(rawMessage?: string | null): string {
  const base =
    "Combinaison impossible : un son qui déborde sur le plan suivant est incompatible avec un silence appuyé (respiration longue) en fin de plan.";
  if (!rawMessage) {
    return base;
  }
  const stripped = rawMessage
    .replace(/\[ERR_H_CONFLICT_CHEVAUCHEMENT_RESPIRATION\]/gi, "")
    .replace(/\[BLOQU[EÉ]\]\s*/gi, "")
    .replace(/\bchevauchement_sonore\s*=\s*son_qui_deborde\b/gi, "son qui déborde")
    .replace(/\brespiration\s*=\s*(silence_appuye|longue)\b/gi, "silence appuyé")
    .replace(/\s+/g, " ")
    .trim();
  if (!stripped || /ERR_H_CONFLICT/i.test(stripped)) {
    return base;
  }
  return base;
}

function normalizeMontagePlanHttpError(
  err: unknown,
  action: "patch" | "propose" | "apply" | "undo" | "reset",
): Error {
  if (!(err instanceof CompanionHttpError)) {
    return err instanceof Error ? err : new Error("Impossible de mettre à jour le plan de montage.");
  }
  const cleanMsg = err.message.trim();
  const isRawFallback = /^Requête locale refusée \(\d+\)/.test(cleanMsg);
  const detailsObj =
    err.details && typeof err.details === "object"
      ? (err.details as Record<string, unknown>)
      : null;
  const bodyCode = typeof detailsObj?.code === "string" ? detailsObj.code : undefined;
  const isConflict422 =
    err.status === 422 ||
    err.code === "ERR_H_CONFLICT_CHEVAUCHEMENT_RESPIRATION" ||
    bodyCode === "ERR_H_CONFLICT_CHEVAUCHEMENT_RESPIRATION" ||
    /ERR_H_CONFLICT_CHEVAUCHEMENT_RESPIRATION/i.test(cleanMsg);
  if (isConflict422) {
    return new CompanionHttpError(
      422,
      formatMontagePlanConflict422Fr(cleanMsg),
      "ERR_H_CONFLICT_CHEVAUCHEMENT_RESPIRATION",
      err.details,
    );
  }
  if (err.status === 503) {
    return new CompanionHttpError(
      503,
      !isRawFallback && cleanMsg
        ? cleanMsg
        : "Le monteur IA est indisponible sans clé API configurée sur le poste local. Utilisez les sélecteurs manuels sobres pour ajuster votre plan de montage.",
      err.code ?? "ai_unavailable",
      err.details,
    );
  }
  if (err.status === 409) {
    return new CompanionHttpError(
      409,
      !isRawFallback && cleanMsg
        ? cleanMsg
        : action === "undo"
          ? "Aucune modification récente du plan de montage à annuler."
          : "Conflit lors de la mise à jour du plan de montage.",
      err.code ?? "conflict",
      err.details,
    );
  }
  if (err.status === 400) {
    return new CompanionHttpError(
      400,
      !isRawFallback && cleanMsg
        ? cleanMsg
        : "Réglage du plan de montage invalide. Vérifiez les contraintes de scène et de clip.",
      err.code ?? "validation_error",
      err.details,
    );
  }
  return err;
}

export async function patchEpisodeMontagePlan(
  projectId: string,
  episodeId: string,
  patch: MontagePlanPatch,
  customFetch?: typeof fetch,
): Promise<UpdateMontagePlanResponse> {
  try {
    return await requestCompanionJson(
      `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/montage-plan`,
      UpdateMontagePlanResponseSchema,
      {
        method: "PATCH",
        body: patch as unknown as Record<string, unknown>,
        customFetch,
      },
    );
  } catch (err) {
    throw normalizeMontagePlanHttpError(err, "patch");
  }
}

export async function proposeMontagePlanAi(
  projectId: string,
  episodeId: string,
  payload: { instruction_fr: string; mock_ai?: boolean },
  customFetch?: typeof fetch,
): Promise<ProposeMontagePlanAiResponse> {
  try {
    return await requestCompanionJson(
      `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/montage-plan/ai-propose`,
      ProposeMontagePlanAiResponseSchema,
      {
        method: "POST",
        body: payload as unknown as Record<string, unknown>,
        customFetch,
      },
    );
  } catch (err) {
    throw normalizeMontagePlanHttpError(err, "propose");
  }
}

export async function applyMontagePlanAi(
  projectId: string,
  episodeId: string,
  payload: { proposal_id?: string; patch: MontagePlanPatch },
  customFetch?: typeof fetch,
): Promise<UpdateMontagePlanResponse> {
  try {
    return await requestCompanionJson(
      `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/montage-plan/ai-apply`,
      UpdateMontagePlanResponseSchema,
      {
        method: "POST",
        body: payload as unknown as Record<string, unknown>,
        customFetch,
      },
    );
  } catch (err) {
    throw normalizeMontagePlanHttpError(err, "apply");
  }
}

export async function undoMontagePlan(
  projectId: string,
  episodeId: string,
  customFetch?: typeof fetch,
): Promise<UndoMontagePlanResponse> {
  try {
    return await requestCompanionJson(
      `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/montage-plan/undo`,
      UndoMontagePlanResponseSchema,
      {
        method: "POST",
        body: {},
        customFetch,
      },
    );
  } catch (err) {
    throw normalizeMontagePlanHttpError(err, "undo");
  }
}

/**
 * Réinitialise les réglages du plan de montage déclaratif H aux valeurs neutres (CD-19 / REX-PV-60).
 */
export async function resetMontagePlan(
  projectId: string,
  episodeId: string,
  customFetch?: typeof fetch,
): Promise<ResetMontagePlanResponse> {
  try {
    return await requestCompanionJson(
      `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/montage-plan/reset`,
      ResetMontagePlanResponseSchema,
      {
        method: "POST",
        body: {},
        customFetch,
      },
    );
  } catch (err) {
    throw normalizeMontagePlanHttpError(err, "reset");
  }
}

// --- Lot v1.3.1-b : Import d'images (Histoire/Montage) & Image clé de fin par clip ---

export interface UploadImagePayload {
  filename: string;
  content_base64: string;
  data_url?: string;
}

export interface GenerateClipEndKeyframePayload {
  prompt_fr?: string;
  reference_ids?: string[];
  variant_ids?: string[];
  inspiration_ids?: string[];
  compile_fr_en?: boolean;
  mock_ai?: boolean;
}

function assertValidImageUploadPayload(payload: { filename: string; content_base64: string }): void {
  const errMsg = validateImageUploadPayload(payload);
  if (errMsg) {
    throw new Error(errMsg);
  }
}

export function uploadEpisodeReferenceImage(
  projectId: string,
  episodeId: string,
  refId: string,
  payload: { filename: string; content_base64: string },
  customFetch?: typeof fetch,
): Promise<UploadEpisodeReferenceResponse> {
  assertValidImageUploadPayload(payload);
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/references/${encodeURIComponent(refId)}/upload`,
    UploadEpisodeReferenceResponseSchema,
    {
      method: "POST",
      body: {
        filename: payload.filename,
        content_base64: payload.content_base64,
      },
      customFetch,
    },
  );
}

export function uploadClipKeyframeImage(
  projectId: string,
  episodeId: string,
  clipId: string,
  payload: { filename: string; content_base64: string },
  customFetch?: typeof fetch,
): Promise<UploadClipKeyframeResponse> {
  assertValidImageUploadPayload(payload);
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/clips/${encodeURIComponent(clipId)}/keyframe/upload`,
    UploadClipKeyframeResponseSchema,
    {
      method: "POST",
      body: {
        filename: payload.filename,
        content_base64: payload.content_base64,
      },
      customFetch,
    },
  );
}

export function uploadClipEndKeyframeImage(
  projectId: string,
  episodeId: string,
  clipId: string,
  payload: { filename: string; content_base64: string },
  customFetch?: typeof fetch,
): Promise<EndKeyframeMutationResponse> {
  assertValidImageUploadPayload(payload);
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/clips/${encodeURIComponent(clipId)}/end-keyframe/upload`,
    EndKeyframeMutationResponseSchema,
    {
      method: "POST",
      body: {
        filename: payload.filename,
        content_base64: payload.content_base64,
      },
      customFetch,
    },
  );
}

export function generateClipEndKeyframe(
  projectId: string,
  episodeId: string,
  clipId: string,
  payload: GenerateClipEndKeyframePayload = {},
  customFetch?: typeof fetch,
): Promise<EndKeyframeMutationResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/clips/${encodeURIComponent(clipId)}/end-keyframe/generate`,
    EndKeyframeMutationResponseSchema,
    {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export function selectClipEndKeyframeVersion(
  projectId: string,
  episodeId: string,
  clipId: string,
  payload: { version_index: number },
  customFetch?: typeof fetch,
): Promise<SelectEndKeyframeVersionResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/clips/${encodeURIComponent(clipId)}/end-keyframe/select`,
    SelectEndKeyframeVersionResponseSchema,
    {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export function validateClipEndKeyframe(
  projectId: string,
  episodeId: string,
  clipId: string,
  payload: { version_id?: string | number; version_index?: number; validated: boolean },
  customFetch?: typeof fetch,
): Promise<ValidateClipEndKeyframeResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/clips/${encodeURIComponent(clipId)}/end-keyframe/validate`,
    ValidateClipEndKeyframeResponseSchema,
    {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export function deleteClipEndKeyframeVersion(
  projectId: string,
  episodeId: string,
  clipId: string,
  versionId: string | number,
  customFetch?: typeof fetch,
): Promise<DeleteClipEndKeyframeVersionResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/clips/${encodeURIComponent(clipId)}/end-keyframe/versions/${encodeURIComponent(String(versionId))}`,
    DeleteClipEndKeyframeVersionResponseSchema,
    {
      method: "DELETE",
      customFetch,
    },
  );
}

// --- Lot 4a (v1.4): Scène complète (IA native) ---

export function listCameraMovements(
  customFetch?: typeof fetch,
): Promise<CameraMovementsResponse> {
  return requestCompanionJson("/api/camera-movements", CameraMovementsResponseSchema, {
    customFetch,
  });
}

export interface UpdateSceneSettingsPayload {
  native_music_present?: boolean;
  audio_volume?: number;
  audio_muted?: boolean;
  voice_rescue?: VoiceRescue | null;
  target_tool?: TargetToolV14;
  acting_notes?: ActingNotes | null;
  ingredient_refs?: Array<IngredientRef | string>;
  goal_en?: string | null;
  lighting_atmosphere_en?: string | null;
  visual_style_en?: string | null;
  exclusions_en?: string[];
  prompt_en?: string | null;
  prompt_edited_manually?: boolean;
}

export function updateSceneSettings(
  projectId: string,
  episodeId: string,
  sceneId: string,
  payload: UpdateSceneSettingsPayload,
  customFetch?: typeof fetch,
): Promise<UpdateSceneSettingsResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/scenes/${encodeURIComponent(sceneId)}/settings`,
    UpdateSceneSettingsResponseSchema,
    {
      method: "PATCH",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export interface GenerateScenePromptPayload {
  target_tool?: TargetToolV14;
  rush_id?: string;
  clip_ids?: string[];
  force_regenerate?: boolean;
}

export function generateScenePrompt(
  projectId: string,
  episodeId: string,
  sceneId: string,
  payload: GenerateScenePromptPayload = {},
  customFetch?: typeof fetch,
): Promise<ScenePromptResult> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/scenes/${encodeURIComponent(sceneId)}/prompt`,
    ScenePromptResultSchema,
    {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export type UploadSceneRushPayload =
  | FormData
  | {
      inbox_filename: string;
      label_fr?: string;
      clip_ids?: string[];
      target_tool?: TargetToolV14;
    };

export function uploadSceneRush(
  projectId: string,
  episodeId: string,
  sceneId: string,
  payload: UploadSceneRushPayload,
  customFetch?: typeof fetch,
): Promise<SceneRushMutationResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/scenes/${encodeURIComponent(sceneId)}/rushes`,
    SceneRushMutationResponseSchema,
    {
      method: "POST",
      body: payload instanceof FormData ? payload : (payload as unknown as Record<string, unknown>),
      customFetch,
    },
  );
}

export interface ReorderSceneRushesPayload {
  rush_ids?: string[];
  rushes?: Array<{ rush_id: string; label_fr?: string; clip_ids?: string[] }>;
}

export function reorderSceneRushes(
  projectId: string,
  episodeId: string,
  sceneId: string,
  payload: ReorderSceneRushesPayload,
  customFetch?: typeof fetch,
): Promise<SceneRushMutationResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/scenes/${encodeURIComponent(sceneId)}/rushes/reorder`,
    SceneRushMutationResponseSchema,
    {
      method: "PATCH",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export interface UpdateSceneRushPayload {
  label_fr?: string;
  clip_ids?: string[];
}

export function updateSceneRush(
  projectId: string,
  episodeId: string,
  sceneId: string,
  rushId: string,
  payload: UpdateSceneRushPayload,
  customFetch?: typeof fetch,
): Promise<SceneRushMutationResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/scenes/${encodeURIComponent(sceneId)}/rushes/${encodeURIComponent(rushId)}`,
    SceneRushMutationResponseSchema,
    {
      method: "PATCH",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}

export function deleteSceneRush(
  projectId: string,
  episodeId: string,
  sceneId: string,
  rushId: string,
  customFetch?: typeof fetch,
): Promise<SceneRushMutationResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/scenes/${encodeURIComponent(sceneId)}/rushes/${encodeURIComponent(rushId)}`,
    SceneRushMutationResponseSchema,
    {
      method: "DELETE",
      customFetch,
    },
  );
}

export function exportSceneIngredientsPack(
  projectId: string,
  episodeId: string,
  sceneId: string,
  customFetch?: typeof fetch,
): Promise<ExportIngredientsPackResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/scenes/${encodeURIComponent(sceneId)}/export-ingredients-pack`,
    ExportIngredientsPackResponseSchema,
    {
      method: "POST",
      customFetch,
    },
  );
}

export type UpdateSceneVoiceRescuePayload =
  | FormData
  | {
      enabled: boolean;
      voice_rel_path?: string | null;
      native_duck_db?: number;
    };

export function updateSceneVoiceRescue(
  projectId: string,
  episodeId: string,
  sceneId: string,
  payload: UpdateSceneVoiceRescuePayload,
  customFetch?: typeof fetch,
): Promise<SceneVoiceRescueResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/scenes/${encodeURIComponent(sceneId)}/voice-rescue`,
    SceneVoiceRescueResponseSchema,
    {
      method: "POST",
      body: payload instanceof FormData ? payload : (payload as unknown as Record<string, unknown>),
      customFetch,
    },
  );
}

export function updateEpisodeCartons(
  projectId: string,
  episodeId: string,
  payload: CartonsConfig,
  customFetch?: typeof fetch,
): Promise<UpdateEpisodeCartonsResponse> {
  return requestCompanionJson(
    `/api/projects/${encodeURIComponent(projectId)}/episodes/${encodeURIComponent(episodeId)}/cartons`,
    UpdateEpisodeCartonsResponseSchema,
    {
      method: "PATCH",
      body: payload as unknown as Record<string, unknown>,
      customFetch,
    },
  );
}
