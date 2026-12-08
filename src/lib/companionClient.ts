import {
  BibleSummaryResponseSchema,
  EpisodeDetailResponseSchema,
  EpisodesResponseSchema,
  HealthResponseSchema,
  JobSchema,
  JobsListResponseSchema,
  PreflightResponseSchema,
  ProjectsResponseSchema,
  type BibleSummaryResponse,
  type EpisodeDetailResponse,
  type EpisodesResponse,
  type HealthResponse,
  type Job,
  type JobsListResponse,
  type PreflightResponse,
  type ProjectsResponse,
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

  constructor(status: number, message: string) {
    super(message);
    this.name = "CompanionHttpError";
    this.status = status;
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
  options: { method?: "GET" | "POST"; customFetch?: typeof fetch } = {},
): Promise<T> {
  const fetcher = bindFetch(options.customFetch);
  const init: LoopbackRequestInit = {
    method: options.method ?? "GET",
    targetAddressSpace: "loopback",
    cache: "no-store",
  };
  const response = await fetcher(`${COMPANION_BASE_URL}${path}`, init);
  if (!response.ok) {
    throw new CompanionHttpError(
      response.status,
      `Requête locale refusée (${response.status}) sur ${path}.`,
    );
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
