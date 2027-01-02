import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type {
  AddSfxToLibraryResponse,
  BibleSummaryResponse,
  CameraMovement,
  CartonsConfig,
  CleanupTempResponse,
  ClipVideoTrimResponse,
  CloseWithBibleResponse,
  CloseWithoutBibleResponse,
  ClosureStateResponse,
  CompanionProject,
  CompileFrToEnResponse,
  CreateEpisodeResponse,
  DefaultFabricationMode,
  DeleteClipEndKeyframeVersionResponse,
  DeleteClipKeyframeVersionResponse,
  DeleteClipLipsyncVersionResponse,
  DeleteEpisodeReferenceResponse,
  DeleteEpisodeReferenceVersionResponse,
  DraftUniverse,
  EndKeyframeMutationResponse,
  EpisodeDetailResponse,
  EpisodeDuplicateResponse,
  EpisodeImportDraftTarget,
  EpisodeImportExecutedResponse,
  EpisodeImportPreviewResponse,
  EpisodeImportsListResponse,
  EpisodePlan,
  EpisodeReference,
  EpisodeReferenceVariant,
  EpisodeScene,
  EpisodesResponse,
  EpisodeSfxItem,
  EpisodeStoryResponse,
  EpisodeStatus,
  EpisodeSummary,
  ExportIngredientsPackResponse,
  ExtractKeyframeFromPreviousResponse,
  FilmStateResponse,
  FlowCardResponse,
  FlowInboxResponse,
  ImageRetouchResponse,
  IngredientRef,
  InspirationImageItem,
  Job,
  JobsListResponse,
  MontagePlanPatch,
  MusicSegment,
  PreflightResponse,
  ProjectsResponse,
  ProposeMontagePlanAiResponse,
  RenderFinal409Error,
  ReopenEpisodeResponse,
  ScenePromptResult,
  SceneRush,
  SceneVoiceRescueResponse,
  SelectEndKeyframeVersionResponse,
  SelectKeyframeVersionResponse,
  SfxLibraryResponse,
  UndoMontagePlanResponse,
  UnifiedKeyframeGenerateResponse,
  UpdateMontagePlanResponse,
  UploadClipKeyframeResponse,
  UsedKeyframeInput,
  ValidateClipEndKeyframeResponse,
  ValidateClipKeyframeResponse,
  ValidateDraftUniverseResponse,
  VideoSnapshot,
  VoiceRescue,
  VoiceTestResponse,
  WaveformResponse,
} from "../contracts/companionSchemas";
import {
  getJobTimestampMs,
  getLatestRenderSuccessMs,
  isRenderJobAction,
} from "../components/film/filmFormatters";
import {
  addSfxToLibrary as apiAddSfxToLibrary,
  addEpisodeInspiration as apiAddEpisodeInspiration,
  applyMontagePlanAi as apiApplyMontagePlanAi,
  cancelJob as apiCancelJob,
  cleanupEpisodeTempFiles as apiCleanupEpisodeTempFiles,
  closeEpisodeWithBible as apiCloseEpisodeWithBible,
  closeEpisodeWithoutBible as apiCloseEpisodeWithoutBible,
  CompanionHttpError,
  compileFrToEn as apiCompileFrToEn,
  createClip as apiCreateClip,
  createDraftUniverse as apiCreateDraftUniverse,
  createEpisode as apiCreateEpisode,
  createEpisodeReferenceVariant as apiCreateEpisodeReferenceVariant,
  createEpisodeSfx as apiCreateEpisodeSfx,
  createMusicSegment as apiCreateMusicSegment,
  createScene as apiCreateScene,
  deleteClipRushVersion as apiDeleteClipRushVersion,
  deleteClipLipsyncVersion as apiDeleteClipLipsyncVersion,
  deleteClipKeyframeVersion as apiDeleteClipKeyframeVersion,
  deleteDraftUniverse as apiDeleteDraftUniverse,
  deleteEpisodeInspiration as apiDeleteEpisodeInspiration,
  deleteEpisodeReference as apiDeleteEpisodeReference,
  deleteEpisodeReferenceVersion as apiDeleteEpisodeReferenceVersion,
  deleteEpisodeSfx as apiDeleteEpisodeSfx,
  deleteMusicSegment as apiDeleteMusicSegment,
  deleteSceneRush as apiDeleteSceneRush,
  discardClip as apiDiscardClip,
  duplicateEpisode as apiDuplicateEpisode,
  exportDriveSnapshot as apiExportDriveSnapshot,
  exportSceneIngredientsPack as apiExportSceneIngredientsPack,
  extractKeyframeFromPreviousClip as apiExtractKeyframeFromPreviousClip,
  fetchBibleSummary,
  fetchEpisodeClosureState as apiFetchEpisodeClosureState,
  fetchEpisodeDetail,
  fetchEpisodeFilmState as apiFetchEpisodeFilmState,
  fetchEpisodes,
  fetchJobs,
  fetchPreflight,
  fetchProjects,
  generateClipKeyframeUnified as apiGenerateClipKeyframeUnified,
  generateDraftMoodboard as apiGenerateDraftMoodboard,
  generateEpisodeReference as apiGenerateEpisodeReference,
  generateMissingVoices as apiGenerateMissingVoices,
  generateMusicTake as apiGenerateMusicTake,
  generateScenePrompt as apiGenerateScenePrompt,
  generateVoiceTest as apiGenerateVoiceTest,
  getClipFlowCard as apiGetClipFlowCard,
  acknowledgeClipLipsync as apiAcknowledgeClipLipsync,
  getDraftUniverse as apiGetDraftUniverse,
  getEpisodeStory as apiGetEpisodeStory,
  getFlowInbox as apiGetFlowInbox,
  getSfxLibrary as apiGetSfxLibrary,
  listCameraMovements as apiListCameraMovements,
  getWaveform as apiGetWaveform,
  importClipLipsync as apiImportClipLipsync,
  importClipRush as apiImportClipRush,
  importEpisode as apiImportEpisode,
  KeyframeContinuityConflictError,
  listEpisodeImports as apiListEpisodeImports,
  listEpisodeInspirations as apiListEpisodeInspirations,
  listEpisodeReferenceVariants as apiListEpisodeReferenceVariants,
  listEpisodeReferences as apiListEpisodeReferences,
  patchEpisodeMontagePlan as apiPatchEpisodeMontagePlan,
  probeCompanionHealth,
  proposeMontagePlanAi as apiProposeMontagePlanAi,
  regenerateKeyframe as apiRegenerateKeyframe,
  regenerateVoice as apiRegenerateVoice,
  renderClipKenBurns as apiRenderClipKenBurns,
  reorderSceneRushes as apiReorderSceneRushes,
  reopenEpisode as apiReopenEpisode,
  RenderFinalBlockedError,
  resetEpisodeFabricationOverrides as apiResetEpisodeFabricationOverrides,
  resetMontagePlan as apiResetMontagePlan,
  restoreClip as apiRestoreClip,
  retouchClipKeyframe as apiRetouchClipKeyframe,
  runClipLipsync as apiRunClipLipsync,
  runEpisodeLipsyncBatch as apiRunEpisodeLipsyncBatch,
  saveEpisodeStory as apiSaveEpisodeStory,
  startSceneMissingKeyframesBatch as apiStartSceneMissingKeyframesBatch,
  selectClipActiveKeyframe as apiSelectClipActiveKeyframe,
  selectClipLipsyncVersion as apiSelectClipLipsyncVersion,
  selectClipRushVersion as apiSelectClipRushVersion,
  selectKeyframeVersion as apiSelectKeyframeVersion,
  selectVoiceVersion as apiSelectVoiceVersion,
  setProjectArchived as apiSetProjectArchived,
  startPreflightJob,
  startRenderFinal as apiStartRenderFinal,
  startRenderPreview as apiStartRenderPreview,
  startScenePreviewRender as apiStartScenePreviewRender,
  syncBibleMirror as apiSyncBibleMirror,
  trimClipVideo as apiTrimClipVideo,
  undoMontagePlan as apiUndoMontagePlan,
  updateClip as apiUpdateClip,
  updateDraftUniverse as apiUpdateDraftUniverse,
  updateEpisodeCartons as apiUpdateEpisodeCartons,
  updateEpisodeDefaultFabricationMode as apiUpdateEpisodeDefaultFabricationMode,
  updateEpisodeReference as apiUpdateEpisodeReference,
  updateEpisodeSfx as apiUpdateEpisodeSfx,
  updateEpisodeVoiceCasting as apiUpdateEpisodeVoiceCasting,
  updateMusicSegment as apiUpdateMusicSegment,
  updateProjectDefaultFabricationMode as apiUpdateProjectDefaultFabricationMode,
  updateScene as apiUpdateScene,
  updateSceneRush as apiUpdateSceneRush,
  updateSceneSettings as apiUpdateSceneSettings,
  updateSceneVoiceRescue as apiUpdateSceneVoiceRescue,
  uploadSceneRush as apiUploadSceneRush,
  deleteClipEndKeyframeVersion as apiDeleteClipEndKeyframeVersion,
  generateClipEndKeyframe as apiGenerateClipEndKeyframe,
  selectClipEndKeyframeVersion as apiSelectClipEndKeyframeVersion,
  uploadClipEndKeyframeImage as apiUploadClipEndKeyframeImage,
  uploadClipKeyframeImage as apiUploadClipKeyframeImage,
  uploadEpisodeReferenceImage as apiUploadEpisodeReferenceImage,
  validateClipEndKeyframe as apiValidateClipEndKeyframe,
  validateClipKeyframe as apiValidateClipKeyframe,
  validateDraftUniverse as apiValidateDraftUniverse,
  validateEpisodeReference as apiValidateEpisodeReference,
  type AddSfxToLibraryPayload,
  type AddEpisodeInspirationPayload,
  type CleanupTempPayload,
  type CloseWithBiblePayload,
  type CloseWithoutBiblePayload,
  type ConnectionState,
  type CreateClipPayload,
  type CreateDraftUniversePayload,
  type CreateEpisodePayload,
  type CreateEpisodeReferenceVariantPayload,
  type CreateEpisodeSfxPayload,
  type CreateMusicSegmentPayload,
  type CreateScenePayload,
  type GenerateEpisodeReferencePayload,
  type GenerateScenePromptPayload,
  type UploadImagePayload,
  type UploadSceneRushPayload,
  type GenerateMissingVoicesPayload,
  type GenerateVoiceTestPayload,
  type GetWaveformQuery,
  type ImportClipLipsyncPayload,
  type ImportClipRushPayload,
  type ImportEpisodeRequest,
  type RenderClipKenBurnsPayload,
  type RenderOptionsPayload,
  type ReopenEpisodePayload,
  type ReorderSceneRushesPayload,
  type RetouchClipKeyframePayload,
  type RunClipLipsyncPayload,
  type RunEpisodeLipsyncBatchPayload,
  type StartSceneMissingKeyframesBatchPayload,
  type TrimClipVideoPayload,
  type UnifiedKeyframeGeneratePayload,
  type UpdateClipPayload,
  type UpdateDraftUniversePayload,
  type UpdateEpisodeSfxPayload,
  type UpdateEpisodeVoiceCastingPayload,
  type UpdateMusicSegmentPayload,
  type UpdateScenePayload,
  type UpdateSceneRushPayload,
  type UpdateSceneSettingsPayload,
  type UpdateSceneVoiceRescuePayload,
  type VersionSelectionInput,
} from "../lib/companionClient";
import {
  computeVideoReadiness,
  snapshotToBibleResponse,
  snapshotToEpisodeDetailResponse,
  snapshotToEpisodeReferences,
  snapshotToEpisodeStoryResponse,
  snapshotToEpisodesResponse,
  snapshotToFilmStateResponse,
  snapshotToProjectsResponse,
} from "../lib/driveAdapters";
import {
  clearDriveSession,
  loadGoogleIdentityScript,
  loadValidDriveSession,
  requestDriveAccessToken,
  type DriveSession,
} from "../lib/driveAuth";
import { DriveAuthExpiredError, fetchDriveSnapshot } from "../lib/driveClient";
import {
  parseDriveFolderInput,
  resolveDriveFolderId,
  saveDriveFolderId,
} from "../lib/driveFolder";
import {
  buildDeterministicWaveform,
  buildFixtureFlowCard,
  compileFixtureFrToEn,
  computeFixtureVoiceFit,
  createCinemaPlaceholderSvg,
  createFixtureAudioDataUrl,
  createFixtureImageBlobUrl,
  createLandscapePlaceholderSvg,
  EP01_ID,
  FIXTURE_BIBLES,
  FIXTURE_CLOSURE_STATES,
  FIXTURE_DRAFT_UNIVERSES,
  FIXTURE_EPISODE_DETAILS,
  FIXTURE_EPISODE_IMPORTS,
  FIXTURE_EPISODE_INSPIRATIONS,
  FIXTURE_EPISODE_REFERENCES,
  FIXTURE_EPISODE_STORIES,
  FIXTURE_EPISODE_VARIANTS,
  FIXTURE_EPISODES_BY_PROJECT,
  FIXTURE_FILM_STATES,
  FIXTURE_FLOW_INBOX,
  FIXTURE_JOBS,
  FIXTURE_PREFLIGHT,
  FIXTURE_PROJECTS,
  FIXTURE_CAMERA_MOVEMENTS,
  FIXTURE_SFX_LIBRARY,
  isFixtureModeEnabled,
  slugifyUniverseName,
} from "../lib/fixtureData";
import {
  applyFixtureMontagePlanPatch,
  buildFixtureMontagePlanProposal,
  buildFixtureMontagePlanState,
} from "../lib/montagePlanFixture";
import {
  loadActiveSelection,
  pickFallbackProjectId,
  pickMostRecentEpisodeId,
  saveActiveSelection,
} from "../lib/activeSelectionStorage";

export type AsyncViewState = "loading" | "ready" | "empty" | "error";

export interface SnapshotExportNotice {
  generated_at: string;
  project_count: number;
  episode_count: number;
}

export interface FailedJobAlert {
  jobId: string;
  action: string;
  planId: string | null;
  clipCode: string | null;
  message: string;
  finishedAtMs?: number | null;
}

export function shouldSurfaceFailedJob(
  job: Job,
  opts: {
    prevStatus?: Job["status"];
    wasTrackedInSession: boolean;
    sessionOpenedAtMs: number;
  },
): boolean {
  if (job.status !== "FAILED") {
    return false;
  }
  if (opts.prevStatus === "RUNNING" || opts.prevStatus === "QUEUED") {
    return true;
  }
  if (opts.wasTrackedInSession) {
    return true;
  }
  const tsRaw = job.finished_at ?? job.created_at;
  if (tsRaw) {
    const parsedMs = Date.parse(tsRaw);
    if (Number.isFinite(parsedMs) && parsedMs >= opts.sessionOpenedAtMs - 1000) {
      return true;
    }
  }
  return false;
}

function defaultFailedJobMessageFr(action?: string): string {
  switch (action) {
    case "lipsync_local":
      return "La synchronisation du visage a échoué sur votre poste local.";
    case "ken_burns_2d":
      return "La création de l'image animée 2D a échoué sur votre poste local.";
    case "render_preview":
      return "La génération de l'aperçu vidéo a échoué.";
    case "render_final":
      return "L'assemblage du film final a échoué.";
    case "scene_keyframes_batch":
      return "La génération des images clés de la scène a échoué sur votre poste local.";
    case "generate_missing_voices":
      return "La génération des voix manquantes a échoué sur votre poste local.";
    default:
      return "Une tâche de fabrication a échoué sur votre poste local.";
  }
}

const PROCESS_EXIT_CODE_REGEX = /\bProcess exited with code\s+(-?\d+)\b/gi;

const SHELL_TOKEN_REGEX = /\bpower[s]hell\b/gi;
const ANSI_CSI_REGEX = /\u001b\[[0-?]*[ -/]*[@-~]/g;
const ANSI_OSC_REGEX = /\u001b\][^\u0007\u001b]*(?:\u0007|\u001b\\)/g;
const ANSI_ESC_REGEX = /\u001b[@-_]/g;

export function sanitizeJobTextForDisplay(
  rawText: string | null | undefined,
): string | null {
  if (!rawText) {
    return null;
  }
  const normalizedCr = rawText.includes("\r")
    ? (rawText
        .split(/\r\n|\n|\r/)
        .map((part) => part.trim())
        .filter(Boolean)
        .pop() ?? "")
    : rawText;
  const cleaned = normalizedCr
    .replace(ANSI_OSC_REGEX, "")
    .replace(ANSI_CSI_REGEX, "")
    .replace(ANSI_ESC_REGEX, "")
    .replace(PROCESS_EXIT_CODE_REGEX, "")
    .replace(/\[BLOQU[EÉ]\]\s*/gi, "")
    .replace(/\[ERR_H_CONFLICT_CHEVAUCHEMENT_RESPIRATION\]/gi, "")
    .replace(/["'][A-Za-z]:[\\/][^"'\r\n]+["']/g, "fichier local")
    .replace(/[A-Za-z]:[\\/][^\s"'<>|)\],;]+/g, "fichier local")
    .replace(/[A-Za-z]:[\\/]/g, "")
    .replace(SHELL_TOKEN_REGEX, "console")
    .replace(/[\u20AC\u0024]/g, "")
    .replace(/\s+/g, " ")
    .replace(/^[\s:—–-]+|[\s:—–-]+$/g, "")
    .trim();
  return cleaned || null;
}

const VOICE_TRIM_MARGIN_SEC = 0.18;

function isPlanSpoken(plan: {
  dialogue?: string | null;
  voix_off?: string | null;
  dialogues?: ReadonlyArray<{ replique?: string | null }>;
}): boolean {
  if (plan.dialogue?.trim()) {
    return true;
  }
  if (plan.voix_off?.trim()) {
    return true;
  }
  return Boolean(plan.dialogues?.some((d) => Boolean(d.replique?.trim())));
}

export function shouldClearFailedJobAlert(
  alert: FailedJobAlert | null,
  jobs: ReadonlyArray<Job>,
): boolean {
  if (!alert) {
    return false;
  }
  const alertIsRender = isRenderJobAction(alert.action);
  return jobs.some((job) => {
    if (job.status !== "QUEUED" && job.status !== "RUNNING" && job.status !== "SUCCEEDED") {
      return false;
    }
    if (job.job_id === alert.jobId) {
      return true;
    }
    const sameAction = job.action === alert.action;
    const bothRender = alertIsRender && isRenderJobAction(job.action);
    if (!sameAction && !bothRender) {
      return false;
    }
    if (bothRender && job.status === "SUCCEEDED" && alert.finishedAtMs != null) {
      const jobTsMs = getJobTimestampMs(job);
      if (jobTsMs !== null && jobTsMs < alert.finishedAtMs) {
        return false;
      }
    }
    const rawPlanId = job.metadata?.plan_id;
    const jobPlanId = typeof rawPlanId === "string" && rawPlanId.trim() ? rawPlanId : null;
    if (alert.planId) {
      return jobPlanId === alert.planId;
    }
    return true;
  });
}

export function sanitizeJobErrorForDisplay(
  rawError: string | null | undefined,
  action?: string,
): string {
  const fallback = defaultFailedJobMessageFr(action);
  if (rawError && /\bProcess exited with code\s+2\b/i.test(rawError)) {
    const cleanedWithoutExit = sanitizeJobTextForDisplay(rawError);
    if (!cleanedWithoutExit || cleanedWithoutExit === "fichier local") {
      return "Contrôle qualité bloquant avant assemblage : vérifiez que tous les rushs actifs et voix parlées sont prêts.";
    }
    return cleanedWithoutExit;
  }
  return sanitizeJobTextForDisplay(rawError) ?? fallback;
}

export interface StudioStoreValue {
  isFixture: boolean;
  connectionState: ConnectionState;
  connectionMessage: string | null;
  asyncState: AsyncViewState;
  errorMessage: string | null;
  projects: CompanionProject[];
  showArchivedProjects: boolean;
  setShowArchivedProjects: (show: boolean) => void;
  selectedProjectId: string;
  selectedProject: CompanionProject | null;
  episodes: EpisodeSummary[];
  episodesMeta: EpisodesResponse | null;
  selectedEpisodeId: string;
  episodeDetail: EpisodeDetailResponse | null;
  bible: BibleSummaryResponse | null;
  draftUniverse: DraftUniverse | null;
  episodeStory: EpisodeStoryResponse | null;
  episodeReferences: EpisodeReference[];
  episodeInspirations: InspirationImageItem[];
  episodeReferenceVariants: EpisodeReferenceVariant[];
  lastVoiceTest: VoiceTestResponse | null;
  validatedDraftBanner: ValidateDraftUniverseResponse | null;
  dismissValidatedDraftBanner: () => void;
  lastSnapshotExport: SnapshotExportNotice | null;
  preflight: PreflightResponse | null;
  jobs: Job[];
  lastFailedJobAlert: FailedJobAlert | null;
  dismissFailedJobAlert: () => void;
  reportFixtureFailedJobAction: (input: {
    action: string;
    error: string;
    plan_id?: string;
    clip_code?: string;
  }) => void;
  driveFolderId: string;
  driveSession: DriveSession | null;
  driveSnapshotAt: string | null;
  driveError: string | null;
  isSettingsOpen: boolean;
  setSettingsOpen: (open: boolean) => void;
  selectProject: (projectId: string) => void;
  selectEpisode: (episodeId: string) => void;
  retryLoad: () => Promise<void>;
  retryLocalConnection: () => Promise<void>;
  refreshPreflight: () => Promise<void>;
  cancelActiveJob: (jobId: string) => Promise<void>;
  saveDriveFolder: (rawInput: string) => { ok: boolean; error?: string };
  connectDrive: () => Promise<void>;
  disconnectDrive: () => void;
  setFixtureAsyncState: (state: AsyncViewState) => void;
  setFixtureConnectionState: (state: ConnectionState) => void;
  createDraftProject: (input: {
    display_name: string;
    mode: "serie" | "unitaire";
    default_ratio: "9:16" | "16:9";
    synopsis?: string;
  }) => Promise<DraftUniverse>;
  saveDraftProject: (slug: string, patch: UpdateDraftUniversePayload) => Promise<DraftUniverse>;
  removeDraftProject: (slug: string) => Promise<void>;
  generateMoodboardForDraft: (slug: string) => Promise<DraftUniverse>;
  selectDraftMoodboardIndex: (slug: string, index: number) => Promise<DraftUniverse>;
  validateDraftForProduction: (slug: string) => Promise<ValidateDraftUniverseResponse>;
  createNewEpisode: (input: CreateEpisodePayload) => Promise<CreateEpisodeResponse | void>;
  listEpisodeImports: (projectId?: string) => Promise<EpisodeImportsListResponse>;
  importEpisode: (
    request: ImportEpisodeRequest,
    projectId?: string,
  ) => Promise<EpisodeImportPreviewResponse | EpisodeImportExecutedResponse>;
  saveStoryDocument: (docKey: string, content: string) => Promise<void>;
  translateFrToEn: (
    textFr: string,
    styleContext?: string,
    target?: string,
  ) => Promise<CompileFrToEnResponse>;
  generateReference: (input: GenerateEpisodeReferencePayload) => Promise<EpisodeReference>;
  uploadReferenceImage: (
    refId: string,
    payload: UploadImagePayload,
    createMeta?: { ref_type?: "PERSO" | "DECOR" | "AUTRE"; name?: string; description_fr?: string },
  ) => Promise<EpisodeReference>;
  updateReference: (
    refId: string,
    patch: { active_version?: number; active_index?: number; validated?: boolean },
  ) => Promise<EpisodeReference>;
  deleteReference: (
    refId: string,
    versionIndex?: number,
  ) => Promise<DeleteEpisodeReferenceResponse>;
  validateReferenceAction: (
    refId: string,
    payload: { version_id?: string | number; version_index?: number; validated: boolean },
  ) => Promise<EpisodeReference>;
  deleteReferenceVersionAction: (
    refId: string,
    versionId: string | number,
  ) => Promise<DeleteEpisodeReferenceVersionResponse>;
  addInspiration: (payload: AddEpisodeInspirationPayload) => Promise<InspirationImageItem>;
  deleteInspiration: (inspirationId: string) => Promise<void>;
  runVoiceTest: (input: GenerateVoiceTestPayload) => Promise<VoiceTestResponse>;
  toggleProjectArchived: (projectId: string, archived: boolean) => Promise<void>;
  triggerSyncBibleMirror: (projectId: string) => Promise<Job | null>;
  triggerExportDriveSnapshot: () => Promise<SnapshotExportNotice | null>;
  // J3b Montage, Formes d'onde, SFX & Musique
  sfxLibrary: SfxLibraryResponse | null;
  cameraMovements: CameraMovement[];
  createSceneAction: (payload: CreateScenePayload) => Promise<void>;
  updateSceneAction: (sceneId: string, payload: UpdateScenePayload) => Promise<void>;
  createClipAction: (payload: CreateClipPayload) => Promise<string | null>;
  updateClipAction: (clipId: string, payload: UpdateClipPayload) => Promise<void>;
  discardClipAction: (clipId: string) => Promise<void>;
  restoreClipAction: (clipId: string) => Promise<void>;
  regenerateKeyframeAction: (
    clipId: string,
    payload?: {
      description_fr?: string;
      prompt_image_en?: string;
      compile_fr_en?: boolean;
      count?: 1 | 2 | 3;
    },
  ) => Promise<void>;
  selectKeyframeVersionAction: (clipId: string, patch: { active_index?: number; active_version?: number }) => Promise<void>;
  generateClipKeyframeUnifiedAction: (
    clipId: string,
    payload: UnifiedKeyframeGeneratePayload,
  ) => Promise<UnifiedKeyframeGenerateResponse | null>;
  selectClipActiveKeyframeAction: (
    clipId: string,
    versionIndex: number,
  ) => Promise<SelectKeyframeVersionResponse | null>;
  validateClipKeyframeAction: (
    clipId: string,
    payload: { version_id?: string | number; version_index?: number; validated: boolean },
  ) => Promise<ValidateClipKeyframeResponse | null>;
  deleteClipKeyframeVersionAction: (
    clipId: string,
    versionId: string | number,
  ) => Promise<DeleteClipKeyframeVersionResponse | null>;
  uploadClipKeyframeAction: (
    clipId: string,
    payload: UploadImagePayload,
  ) => Promise<UploadClipKeyframeResponse | null>;
  uploadClipEndKeyframeAction: (
    clipId: string,
    payload: UploadImagePayload,
  ) => Promise<EndKeyframeMutationResponse | null>;
  generateClipEndKeyframeAction: (
    clipId: string,
    payload?: { prompt_fr?: string },
  ) => Promise<EndKeyframeMutationResponse | null>;
  selectClipEndKeyframeAction: (
    clipId: string,
    versionIndex: number,
  ) => Promise<SelectEndKeyframeVersionResponse | null>;
  validateClipEndKeyframeAction: (
    clipId: string,
    payload: { version_id?: string | number; version_index?: number; validated: boolean },
  ) => Promise<ValidateClipEndKeyframeResponse | null>;
  deleteClipEndKeyframeVersionAction: (
    clipId: string,
    versionId: string | number,
  ) => Promise<DeleteClipEndKeyframeVersionResponse | null>;
  extractKeyframeFromPreviousClipAction: (
    clipId: string,
  ) => Promise<ExtractKeyframeFromPreviousResponse | null>;
  trimClipVideoAction: (
    clipId: string,
    payload: TrimClipVideoPayload,
  ) => Promise<ClipVideoTrimResponse | null>;
  retouchClipKeyframeAction: (
    clipId: string,
    payload: RetouchClipKeyframePayload,
  ) => Promise<ImageRetouchResponse | null>;
  refreshEpisodeReferenceVariantsAction: (
    character?: string,
  ) => Promise<EpisodeReferenceVariant[]>;
  createEpisodeReferenceVariantAction: (
    payload: CreateEpisodeReferenceVariantPayload,
  ) => Promise<EpisodeReferenceVariant | null>;
  regenerateVoiceAction: (clipId: string, payload?: { text_fr?: string; dialogue?: string; personnage?: string; emotion_vocale?: string }) => Promise<void>;
  selectVoiceVersionAction: (clipId: string, patch: { active_index?: number; active_version?: number }) => Promise<void>;
  updateEpisodeVoiceCastingAction: (payload: UpdateEpisodeVoiceCastingPayload) => Promise<void>;
  generateMissingVoicesAction: (payload?: GenerateMissingVoicesPayload) => Promise<Job | null>;
  duplicateEpisodeAction: (payload: { trial_label?: string; switchToTrial?: boolean }) => Promise<EpisodeDuplicateResponse | void>;
  loadWaveform: (query: GetWaveformQuery) => Promise<WaveformResponse>;
  addSfxToLibraryAction: (payload: AddSfxToLibraryPayload) => Promise<AddSfxToLibraryResponse>;
  createEpisodeSfxAction: (payload: CreateEpisodeSfxPayload) => Promise<void>;
  updateEpisodeSfxAction: (sfxId: string, payload: UpdateEpisodeSfxPayload) => Promise<void>;
  deleteEpisodeSfxAction: (sfxId: string) => Promise<void>;
  createMusicSegmentAction: (payload: CreateMusicSegmentPayload) => Promise<void>;
  updateMusicSegmentAction: (segmentId: string, payload: UpdateMusicSegmentPayload) => Promise<void>;
  generateMusicTakeAction: (segmentId: string, payload?: { prompt_fr?: string; prompt_en?: string }) => Promise<void>;
  deleteMusicSegmentAction: (segmentId: string) => Promise<void>;
  // J4b Vidéo 3 niveaux, Boîte de réception Google Flow, Ken Burns 2D & Synchro labiale PC
  flowInbox: FlowInboxResponse | null;
  refreshFlowInboxAction: (limit?: number) => Promise<FlowInboxResponse | null>;
  loadClipFlowCardAction: (clipId: string) => Promise<FlowCardResponse | null>;
  importClipRushAction: (clipId: string, payload: ImportClipRushPayload) => Promise<void>;
  selectClipRushVersionAction: (clipId: string, versionId: VersionSelectionInput) => Promise<void>;
  deleteClipRushVersionAction: (clipId: string, versionId: string | number) => Promise<void>;
  deleteClipLipsyncVersionAction: (
    clipId: string,
    versionIndex: number,
  ) => Promise<DeleteClipLipsyncVersionResponse | null>;
  renderClipKenBurnsAction: (clipId: string, payload?: RenderClipKenBurnsPayload) => Promise<Job | null>;
  runClipLipsyncAction: (clipId: string, payload?: RunClipLipsyncPayload) => Promise<Job | null>;
  acknowledgeClipLipsyncAction: (clipId: string) => Promise<void>;
  importClipLipsyncAction: (clipId: string, payload: ImportClipLipsyncPayload) => Promise<void>;
  runEpisodeLipsyncBatchAction: (payload?: RunEpisodeLipsyncBatchPayload) => Promise<Job | null>;
  runSceneMissingKeyframesBatch: (
    sceneId: string,
    payload?: StartSceneMissingKeyframesBatchPayload,
  ) => Promise<Job | null>;
  selectClipLipsyncVersionAction: (clipId: string, versionId: VersionSelectionInput) => Promise<void>;
  // J5b Film final, assemblage 409, clôture 3 issues, Corbeille Windows & réouverture Option A
  filmState: FilmStateResponse | null;
  closureState: ClosureStateResponse | null;
  lastBibleClosureResult: CloseWithBibleResponse | null;
  lastRenderBlockedError: RenderFinal409Error | null;
  refreshFilmAndClosureAction: () => Promise<void>;
  startRenderPreviewAction: (payload?: RenderOptionsPayload) => Promise<Job | null>;
  startScenePreviewRenderAction: (
    sceneId: string,
    payload?: Omit<RenderOptionsPayload, "scene_id">,
  ) => Promise<Job | null>;
  startRenderFinalAction: (payload?: RenderOptionsPayload) => Promise<Job | null>;
  resolveFixtureBlockingClipsAction: () => void;
  clearRenderBlockedError: () => void;
  closeEpisodeWithBibleAction: (payload?: CloseWithBiblePayload) => Promise<CloseWithBibleResponse | null>;
  closeEpisodeWithoutBibleAction: (payload?: CloseWithoutBiblePayload) => Promise<CloseWithoutBibleResponse | null>;
  cleanupTempFilesAction: (payload?: CleanupTempPayload) => Promise<CleanupTempResponse | null>;
  reopenEpisodeAction: (payload?: ReopenEpisodePayload) => Promise<ReopenEpisodeResponse | null>;
  // Lot 4b (v1.2): Plan de Montage déclaratif H & Consigne au monteur IA
  patchMontagePlanAction: (patch: MontagePlanPatch) => Promise<UpdateMontagePlanResponse | null>;
  proposeMontagePlanAiAction: (instructionFr: string) => Promise<ProposeMontagePlanAiResponse | null>;
  applyMontagePlanAiAction: (
    patch: MontagePlanPatch,
    proposalId?: string,
  ) => Promise<UpdateMontagePlanResponse | null>;
  undoMontagePlanAction: () => Promise<UndoMontagePlanResponse | null>;
  resetMontagePlanAction: () => Promise<void>;
  updateProjectDefaultFabricationModeAction: (
    projectId: string,
    mode: DefaultFabricationMode | null,
  ) => Promise<void>;
  updateEpisodeDefaultFabricationModeAction: (
    mode: DefaultFabricationMode | null,
  ) => Promise<void>;
  resetEpisodeFabricationOverridesAction: () => Promise<void>;
  // Lot 4b (v1.4): Scène complète (IA native) & cartons
  updateSceneSettingsAction: (
    sceneId: string,
    payload: UpdateSceneSettingsPayload,
  ) => Promise<void>;
  generateScenePromptAction: (
    sceneId: string,
    payload?: GenerateScenePromptPayload,
  ) => Promise<ScenePromptResult | null>;
  uploadSceneRushAction: (
    sceneId: string,
    payload: UploadSceneRushPayload,
  ) => Promise<SceneRush[]>;
  reorderSceneRushesAction: (
    sceneId: string,
    payload: ReorderSceneRushesPayload,
  ) => Promise<SceneRush[]>;
  updateSceneRushAction: (
    sceneId: string,
    rushId: string,
    payload: UpdateSceneRushPayload,
  ) => Promise<SceneRush[]>;
  deleteSceneRushAction: (
    sceneId: string,
    rushId: string,
  ) => Promise<SceneRush[]>;
  exportSceneIngredientsPackAction: (
    sceneId: string,
  ) => Promise<ExportIngredientsPackResponse | null>;
  updateSceneVoiceRescueAction: (
    sceneId: string,
    payload: UpdateSceneVoiceRescuePayload,
  ) => Promise<SceneVoiceRescueResponse | null>;
  updateEpisodeCartonsAction: (
    payload: CartonsConfig,
  ) => Promise<CartonsConfig | null>;
}

const StudioContext = createContext<StudioStoreValue | null>(null);

function formatShortTimestampFr(date = new Date()): string {
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const hh = String(date.getHours()).padStart(2, "0");
  const min = String(date.getMinutes()).padStart(2, "0");
  return `${dd}/${mm} ${hh}:${min}`;
}

function makeEmptyBible(projectId: string, displayName: string, mode: string): BibleSummaryResponse {
  return {
    project_id: projectId,
    read_only: true,
    bible_exists: true,
    bible_root: `<FIXTURE>/${projectId}/Bible`,
    drive_mirror_root: `<FIXTURE>/Drive/${displayName}/Bible`,
    mirror_sync: {
      status: "SYNCED",
      bible_exists: true,
      mirror_exists: true,
      hub_file_count: 10,
      mirror_file_count: 10,
      missing_in_mirror: [],
      extra_in_mirror: [],
      modified_files: [],
      checked_at: new Date().toISOString(),
    },
    schema: {
      schema_version: "1.0",
      universe_name: displayName,
      mode,
    },
    univers_docs: [
      {
        filename: "histoire_et_regles.md",
        rel_path: "01_Univers/histoire_et_regles.md",
        preview: `Univers « ${displayName} » prêt pour la production vidéo.`,
      },
    ],
    characters: [],
    locations: [],
    elements: [],
    visual_refs: { personnages: [], decors: [], elements: [] },
    casting_voix: {},
    episodes_index: [],
  };
}

export function StudioProvider({ children }: { children: ReactNode }) {
  const isFixture = useMemo(() => isFixtureModeEnabled(), []);
  const googleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID ?? "").trim();
  const envDriveFolderId = (import.meta.env.VITE_DRIVE_FOLDER_ID ?? "").trim();

  const [connectionState, setConnectionState] = useState<ConnectionState>(
    isFixture ? "connected_pc" : "consultation_drive",
  );
  const [connectionMessage, setConnectionMessage] = useState<string | null>(null);
  const [asyncState, setAsyncState] = useState<AsyncViewState>(isFixture ? "ready" : "loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const initialFixtureSelection = useMemo(() => {
    if (!isFixture) {
      return { projectId: "", episodeId: "", isDraft: false, draftSlug: "" };
    }
    const saved = loadActiveSelection();
    const savedProj = saved
      ? FIXTURE_PROJECTS.projects.find((p) => p.project_id === saved.projectId)
      : undefined;
    if (savedProj) {
      if (savedProj.is_draft) {
        return { projectId: savedProj.project_id, episodeId: "", isDraft: true, draftSlug: savedProj.slug };
      }
      const eps = FIXTURE_EPISODES_BY_PROJECT[savedProj.project_id]?.episodes ?? [];
      const savedEp = saved?.episodeId && eps.some((e) => e.episode_id === saved.episodeId)
        ? saved.episodeId
        : pickMostRecentEpisodeId(eps, savedProj.lock?.episode_id);
      return { projectId: savedProj.project_id, episodeId: savedEp, isDraft: false, draftSlug: "" };
    }
    return { projectId: "chasse-brume", episodeId: EP01_ID, isDraft: false, draftSlug: "" };
  }, [isFixture]);

  const [projectsData, setProjectsData] = useState<ProjectsResponse | null>(
    isFixture ? FIXTURE_PROJECTS : null,
  );
  const [showArchivedProjects, setShowArchivedProjects] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    initialFixtureSelection.projectId,
  );
  const [episodesData, setEpisodesData] = useState<EpisodesResponse | null>(
    isFixture && initialFixtureSelection.projectId
      ? FIXTURE_EPISODES_BY_PROJECT[initialFixtureSelection.projectId] ?? null
      : null,
  );
  const [selectedEpisodeId, setSelectedEpisodeId] = useState<string>(
    initialFixtureSelection.episodeId,
  );
  const [episodeDetail, setEpisodeDetail] = useState<EpisodeDetailResponse | null>(
    isFixture && initialFixtureSelection.episodeId
      ? FIXTURE_EPISODE_DETAILS[initialFixtureSelection.episodeId] ?? null
      : null,
  );
  const [bible, setBible] = useState<BibleSummaryResponse | null>(
    isFixture && initialFixtureSelection.projectId
      ? FIXTURE_BIBLES[initialFixtureSelection.projectId] ?? null
      : null,
  );

  // J2b state
  const [draftUniverse, setDraftUniverse] = useState<DraftUniverse | null>(
    isFixture && initialFixtureSelection.isDraft
      ? FIXTURE_DRAFT_UNIVERSES[initialFixtureSelection.draftSlug] ?? null
      : null,
  );
  const [episodeStory, setEpisodeStory] = useState<EpisodeStoryResponse | null>(
    isFixture && initialFixtureSelection.episodeId
      ? FIXTURE_EPISODE_STORIES[initialFixtureSelection.episodeId] ?? null
      : null,
  );
  const [episodeReferences, setEpisodeReferences] = useState<EpisodeReference[]>(
    isFixture && initialFixtureSelection.episodeId
      ? FIXTURE_EPISODE_REFERENCES[initialFixtureSelection.episodeId] ?? []
      : [],
  );
  const [episodeInspirations, setEpisodeInspirations] = useState<InspirationImageItem[]>(
    isFixture && initialFixtureSelection.episodeId
      ? FIXTURE_EPISODE_INSPIRATIONS[initialFixtureSelection.episodeId] ?? []
      : [],
  );
  const [episodeReferenceVariants, setEpisodeReferenceVariants] = useState<
    EpisodeReferenceVariant[]
  >(
    isFixture && initialFixtureSelection.episodeId
      ? FIXTURE_EPISODE_VARIANTS[initialFixtureSelection.episodeId] ?? []
      : [],
  );
  const [lastVoiceTest, setLastVoiceTest] = useState<VoiceTestResponse | null>(null);
  const [validatedDraftBanner, setValidatedDraftBanner] =
    useState<ValidateDraftUniverseResponse | null>(null);
  const [lastSnapshotExport, setLastSnapshotExport] = useState<SnapshotExportNotice | null>(
    null,
  );

  // In-memory fixture stores so ?fixture=1 acts as a full interactive sandbox
  const [fixtureDraftsMap, setFixtureDraftsMap] = useState<Record<string, DraftUniverse>>(() => ({
    ...FIXTURE_DRAFT_UNIVERSES,
  }));
  const [fixtureEpisodesMap, setFixtureEpisodesMap] = useState<Record<string, EpisodesResponse>>(
    () => ({ ...FIXTURE_EPISODES_BY_PROJECT }),
  );
  const [fixtureDetailsMap, setFixtureDetailsMap] = useState<
    Record<string, EpisodeDetailResponse>
  >(() => ({ ...FIXTURE_EPISODE_DETAILS }));
  const [fixtureBiblesMap, setFixtureBiblesMap] = useState<Record<string, BibleSummaryResponse>>(
    () => ({ ...FIXTURE_BIBLES }),
  );
  const [fixtureStoriesMap, setFixtureStoriesMap] = useState<
    Record<string, EpisodeStoryResponse>
  >(() => ({ ...FIXTURE_EPISODE_STORIES }));
  const [fixtureRefsMap, setFixtureRefsMap] = useState<Record<string, EpisodeReference[]>>(
    () => ({ ...FIXTURE_EPISODE_REFERENCES }),
  );
  const [fixtureInspirationsMap, setFixtureInspirationsMap] = useState<
    Record<string, InspirationImageItem[]>
  >(() => ({ ...FIXTURE_EPISODE_INSPIRATIONS }));
  const [fixtureVariantsMap, setFixtureVariantsMap] = useState<
    Record<string, EpisodeReferenceVariant[]>
  >(() => ({ ...FIXTURE_EPISODE_VARIANTS }));
  const fixtureMontagePlanUndoRef = useRef<Record<string, EpisodeDetailResponse[]>>({});

  const [preflight, setPreflight] = useState<PreflightResponse | null>(
    isFixture ? FIXTURE_PREFLIGHT : null,
  );
  const [jobsData, setJobsData] = useState<JobsListResponse>(
    isFixture ? FIXTURE_JOBS : { jobs: [] },
  );
  const [lastFailedJobAlert, setLastFailedJobAlert] = useState<FailedJobAlert | null>(null);
  const sessionOpenedAtMsRef = useRef<number>(Date.now());
  const trackedSessionJobIdsRef = useRef<Set<string>>(
    new Set(
      (isFixture ? FIXTURE_JOBS.jobs : [])
        .filter((j) => j.status === "RUNNING" || j.status === "QUEUED")
        .map((j) => j.job_id),
    ),
  );
  const prevJobStatusesRef = useRef<Map<string, Job["status"]>>(
    new Map(
      (isFixture ? FIXTURE_JOBS.jobs : []).map((j) => [j.job_id, j.status]),
    ),
  );
  const seenFailedJobIdsRef = useRef<Set<string>>(
    new Set(
      (isFixture ? FIXTURE_JOBS.jobs : [])
        .filter((j) => j.status === "FAILED")
        .map((j) => j.job_id),
    ),
  );
  const [sfxLibrary, setSfxLibrary] = useState<SfxLibraryResponse | null>(
    isFixture ? FIXTURE_SFX_LIBRARY : null,
  );
  const [cameraMovements, setCameraMovements] = useState<CameraMovement[]>(
    isFixture ? FIXTURE_CAMERA_MOVEMENTS : [],
  );
  const [flowInbox, setFlowInbox] = useState<FlowInboxResponse | null>(
    isFixture ? FIXTURE_FLOW_INBOX : null,
  );
  const [filmState, setFilmState] = useState<FilmStateResponse | null>(
    isFixture ? FIXTURE_FILM_STATES[EP01_ID] ?? null : null,
  );
  const [closureState, setClosureState] = useState<ClosureStateResponse | null>(
    isFixture ? FIXTURE_CLOSURE_STATES[EP01_ID] ?? null : null,
  );
  const [lastBibleClosureResult, setLastBibleClosureResult] =
    useState<CloseWithBibleResponse | null>(null);
  const [lastRenderBlockedError, setLastRenderBlockedError] =
    useState<RenderFinal409Error | null>(null);
  const [fixtureFilmStatesMap, setFixtureFilmStatesMap] = useState<
    Record<string, FilmStateResponse>
  >(() => ({ ...FIXTURE_FILM_STATES }));
  const [fixtureClosureStatesMap, setFixtureClosureStatesMap] = useState<
    Record<string, ClosureStateResponse>
  >(() => ({ ...FIXTURE_CLOSURE_STATES }));
  const waveformCacheRef = useRef<Map<string, WaveformResponse>>(new Map());
  const fixtureDiscardedIndexRef = useRef<Map<string, number>>(new Map());
  const fixtureJobTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const [driveFolderId, setDriveFolderId] = useState<string>(() =>
    resolveDriveFolderId(envDriveFolderId),
  );
  const [driveSession, setDriveSession] = useState<DriveSession | null>(() =>
    loadValidDriveSession(),
  );
  const [driveSnapshot, setDriveSnapshot] = useState<VideoSnapshot | null>(null);
  const [driveSnapshotAt, setDriveSnapshotAt] = useState<string | null>(
    isFixture ? "2026-12-08T10:00:00+00:00" : null,
  );
  const [driveError, setDriveError] = useState<string | null>(null);
  const [isSettingsOpen, setSettingsOpen] = useState(false);

  const loadEpisodeJ2BundleFromPc = useCallback(
    async (projectId: string, episodeId: string) => {
      const [detail, story, refs, inspirationsRes, variantsRes, film, closure] = await Promise.all([
        fetchEpisodeDetail(projectId, episodeId),
        apiGetEpisodeStory(projectId, episodeId).catch(() => null),
        apiListEpisodeReferences(projectId, episodeId).catch(() => ({
          project_id: projectId,
          episode_id: episodeId,
          references: [],
        })),
        apiListEpisodeInspirations(projectId, episodeId).catch(() => ({
          project_id: projectId,
          episode_id: episodeId,
          items: [],
        })),
        apiListEpisodeReferenceVariants(projectId, episodeId).catch(() => ({
          project_id: projectId,
          episode_id: episodeId,
          variants_dir_rel_path: "02_ASSETS_VISUELS/02a_REFERENCES",
          variants: [],
        })),
        apiFetchEpisodeFilmState(projectId, episodeId).catch(() => null),
        apiFetchEpisodeClosureState(projectId, episodeId).catch(() => null),
      ]);
      setEpisodeDetail(detail);
      setEpisodeStory(story);
      setEpisodeReferences(refs.references);
      setEpisodeInspirations(inspirationsRes.items);
      setEpisodeReferenceVariants(variantsRes.variants);
      setFilmState(film);
      setClosureState(closure);
      setLastBibleClosureResult(null);
      setLastRenderBlockedError(null);
      setLastVoiceTest(null);
    },
    [],
  );

  const loadProjectBundleFromPc = useCallback(
    async (
      projectId: string,
      preferredEpisodeId?: string,
      knownProjects?: CompanionProject[],
    ) => {
      const targetProject = (knownProjects ?? []).find((p) => p.project_id === projectId);
      const [eps, bibleRes] = await Promise.all([
        fetchEpisodes(projectId),
        fetchBibleSummary(projectId),
      ]);
      setEpisodesData(eps);
      setBible(bibleRes);

      if (eps.is_draft || targetProject?.is_draft) {
        const slug =
          targetProject?.is_draft
            ? targetProject.slug
            : projectId.replace(/^draft-/, "");
        const draft = await apiGetDraftUniverse(slug).catch(() => null);
        setDraftUniverse(draft);
        setSelectedEpisodeId("");
        setEpisodeDetail(null);
        setEpisodeStory(null);
        setEpisodeReferences([]);
        setEpisodeInspirations([]);
        setEpisodeReferenceVariants([]);
        setFilmState(null);
        setClosureState(null);
        setLastBibleClosureResult(null);
        setLastRenderBlockedError(null);
        setLastVoiceTest(null);
        return;
      }

      setDraftUniverse(null);

      const chosenEp =
        (preferredEpisodeId &&
          eps.episodes.find((e) => e.episode_id === preferredEpisodeId)?.episode_id) ||
        pickMostRecentEpisodeId(eps.episodes, targetProject?.lock?.episode_id);
      setSelectedEpisodeId(chosenEp);
      if (chosenEp) {
        await loadEpisodeJ2BundleFromPc(projectId, chosenEp);
      } else {
        setEpisodeDetail(null);
        setEpisodeStory(null);
        setEpisodeReferences([]);
        setEpisodeInspirations([]);
        setEpisodeReferenceVariants([]);
        setFilmState(null);
        setClosureState(null);
        setLastBibleClosureResult(null);
        setLastRenderBlockedError(null);
        setLastVoiceTest(null);
      }
    },
    [loadEpisodeJ2BundleFromPc],
  );

  const loadFromDrive = useCallback(
    async (
      folderId: string,
      session: DriveSession | null,
      preferredSelection?: { projectId?: string; episodeId?: string },
    ) => {
      if (!folderId) {
        setAsyncState("empty");
        setErrorMessage(null);
        setDriveError("Indiquez l'identifiant du dossier Google Drive dans Paramètres.");
        return;
      }
      if (!session) {
        setAsyncState("empty");
        setErrorMessage(null);
        setDriveError(null);
        return;
      }

      setAsyncState("loading");
      setDriveError(null);
      setErrorMessage(null);
      try {
        const { snapshot } = await fetchDriveSnapshot(folderId, session.accessToken);
        setDriveSnapshot(snapshot);
        setDriveSnapshotAt(snapshot.generated_at);

        const projRes = snapshotToProjectsResponse(snapshot);
        setProjectsData(projRes);
        const saved = loadActiveSelection();
        const preferredProjId = preferredSelection?.projectId || saved?.projectId || "";
        const preferredEpId = preferredSelection?.projectId
          ? preferredSelection.episodeId || undefined
          : saved?.episodeId || undefined;
        const matchedProj = preferredProjId
          ? projRes.projects.find((p) => p.project_id === preferredProjId)
          : undefined;
        const firstProj = matchedProj?.project_id ?? pickFallbackProjectId(projRes.projects);
        const activeProj = projRes.projects.find((p) => p.project_id === firstProj) ?? null;
        setSelectedProjectId(firstProj);
        setDraftUniverse(null);
        setEpisodeInspirations([]);
        setEpisodeReferenceVariants([]);
        setLastVoiceTest(null);
        if (!firstProj) {
          setEpisodesData(null);
          setEpisodeDetail(null);
          setEpisodeStory(null);
          setEpisodeReferences([]);
          setFilmState(null);
          setBible(null);
          setAsyncState("empty");
          return;
        }
        const eps = snapshotToEpisodesResponse(snapshot, firstProj);
        setEpisodesData(eps);
        const lockedEpId = activeProj?.lock?.episode_id;
        const firstEp =
          (matchedProj &&
            preferredEpId &&
            eps?.episodes.find((ep) => ep.episode_id === preferredEpId)?.episode_id) ||
          pickMostRecentEpisodeId(eps?.episodes ?? [], lockedEpId);
        setSelectedEpisodeId(firstEp);
        setEpisodeDetail(
          firstEp ? snapshotToEpisodeDetailResponse(snapshot, firstProj, firstEp) : null,
        );
        setEpisodeStory(
          firstEp ? snapshotToEpisodeStoryResponse(snapshot, firstProj, firstEp) : null,
        );
        setEpisodeReferences(
          firstEp ? snapshotToEpisodeReferences(snapshot, firstProj, firstEp) : [],
        );
        setFilmState(
          firstEp ? snapshotToFilmStateResponse(snapshot, firstProj, firstEp) : null,
        );
        setClosureState(null);
        setLastBibleClosureResult(null);
        setLastRenderBlockedError(null);
        setBible(snapshotToBibleResponse(snapshot, firstProj));
        setAsyncState("ready");
      } catch (err) {
        if (err instanceof DriveAuthExpiredError) {
          setDriveSession(null);
        }
        const message =
          err instanceof Error
            ? err.message
            : "Impossible de charger les données depuis Google Drive.";
        setDriveError(message);
        setErrorMessage(message);
        setAsyncState("error");
      }
    },
    [],
  );

  const bootstrapLive = useCallback(
    async (preferredSelection?: { projectId?: string; episodeId?: string }) => {
      setAsyncState("loading");
      setErrorMessage(null);
      setConnectionMessage(null);

      const probe = await probeCompanionHealth();
      setConnectionState(probe.state);
      setConnectionMessage(probe.reason ?? null);

      if (probe.state === "connected_pc") {
        try {
          const [projRes, preflightRes, jobsRes, sfxRes, inboxRes, camMovRes] = await Promise.all([
            fetchProjects(),
            fetchPreflight(false),
            fetchJobs(),
            apiGetSfxLibrary().catch(() => null),
            apiGetFlowInbox(20).catch(() => null),
            apiListCameraMovements().catch(() => null),
          ]);
          setProjectsData(projRes);
          setPreflight(preflightRes);
          sessionOpenedAtMsRef.current = Date.now();
          prevJobStatusesRef.current = new Map(
            jobsRes.jobs.map((j) => [j.job_id, j.status]),
          );
          for (const j of jobsRes.jobs) {
            if (j.status === "FAILED") {
              seenFailedJobIdsRef.current.add(j.job_id);
            }
            if (j.status === "RUNNING" || j.status === "QUEUED") {
              trackedSessionJobIdsRef.current.add(j.job_id);
            }
          }
          setJobsData(jobsRes);
          if (sfxRes) {
            setSfxLibrary(sfxRes);
          }
          if (camMovRes) {
            setCameraMovements(camMovRes.movements);
          }
          if (inboxRes) {
            setFlowInbox(inboxRes);
          }

          const saved = loadActiveSelection();
          const preferredProjId = preferredSelection?.projectId || saved?.projectId || "";
          const preferredEpId = preferredSelection?.projectId
            ? preferredSelection.episodeId || undefined
            : saved?.episodeId || undefined;
          const matchedProj = preferredProjId
            ? projRes.projects.find((p) => p.project_id === preferredProjId)
            : undefined;
          const activeProject =
            matchedProj?.project_id ?? pickFallbackProjectId(projRes.projects);
          const preferredEpisode = matchedProj ? preferredEpId : undefined;
          setSelectedProjectId(activeProject);
          if (!activeProject) {
            setAsyncState("empty");
            return;
          }
          await loadProjectBundleFromPc(activeProject, preferredEpisode, projRes.projects);
          setAsyncState("ready");
        } catch (err) {
          setErrorMessage(
            err instanceof Error
              ? err.message
              : "Erreur de lecture depuis votre poste local.",
          );
          setAsyncState("error");
        }
        return;
      }

      const validSession = loadValidDriveSession();
      setDriveSession(validSession);
      if (probe.state === "consultation_drive") {
        await loadFromDrive(driveFolderId, validSession, preferredSelection);
      } else if (validSession && driveFolderId) {
        await loadFromDrive(driveFolderId, validSession, preferredSelection);
      } else {
        setAsyncState("empty");
      }
    },
    [driveFolderId, loadFromDrive, loadProjectBundleFromPc],
  );

  useEffect(() => {
    if (asyncState === "ready" && selectedProjectId) {
      saveActiveSelection(selectedProjectId, selectedEpisodeId);
    }
  }, [asyncState, selectedEpisodeId, selectedProjectId]);

  useEffect(() => {
    if (isFixture) {
      return;
    }
    void loadGoogleIdentityScript().catch(() => {});
  }, [isFixture]);

  useEffect(() => {
    if (isFixture) {
      return;
    }
    void bootstrapLive();
  }, [bootstrapLive, isFixture]);

  const applyFixtureProjectSelection = useCallback(
    (
      projectId: string,
      projectsList: CompanionProject[],
      draftsMap: Record<string, DraftUniverse>,
      episodesMap: Record<string, EpisodesResponse>,
      detailsMap: Record<string, EpisodeDetailResponse>,
      biblesMap: Record<string, BibleSummaryResponse>,
      storiesMap: Record<string, EpisodeStoryResponse>,
      refsMap: Record<string, EpisodeReference[]>,
      variantsMap: Record<string, EpisodeReferenceVariant[]>,
      filmMap: Record<string, FilmStateResponse>,
      closureMap: Record<string, ClosureStateResponse>,
    ) => {
      setSelectedProjectId(projectId);
      const proj = projectsList.find((p) => p.project_id === projectId);
      if (proj?.is_draft) {
        setDraftUniverse(draftsMap[proj.slug] ?? null);
        setEpisodesData(episodesMap[projectId] ?? null);
        setBible(biblesMap[projectId] ?? null);
        setSelectedEpisodeId("");
        setEpisodeDetail(null);
        setEpisodeStory(null);
        setEpisodeReferences([]);
        setEpisodeInspirations([]);
        setEpisodeReferenceVariants([]);
        setFilmState(null);
        setClosureState(null);
        setLastBibleClosureResult(null);
        setLastRenderBlockedError(null);
        setLastVoiceTest(null);
        return;
      }
      setDraftUniverse(null);
      const eps = episodesMap[projectId] ?? null;
      setEpisodesData(eps);
      setBible(biblesMap[projectId] ?? null);
      const firstEp = pickMostRecentEpisodeId(eps?.episodes ?? [], proj?.lock?.episode_id);
      setSelectedEpisodeId(firstEp);
      setEpisodeDetail(firstEp ? detailsMap[firstEp] ?? null : null);
      setEpisodeStory(firstEp ? storiesMap[firstEp] ?? null : null);
      setEpisodeReferences(firstEp ? refsMap[firstEp] ?? [] : []);
      setEpisodeInspirations(firstEp ? fixtureInspirationsMap[firstEp] ?? [] : []);
      setEpisodeReferenceVariants(firstEp ? variantsMap[firstEp] ?? [] : []);
      setFilmState(firstEp ? filmMap[firstEp] ?? null : null);
      setClosureState(firstEp ? closureMap[firstEp] ?? null : null);
      setLastBibleClosureResult(null);
      setLastRenderBlockedError(null);
      setLastVoiceTest(null);
    },
    [],
  );

  const selectProject = useCallback(
    (projectId: string) => {
      setSelectedProjectId(projectId);
      setValidatedDraftBanner(null);
      setLastFailedJobAlert(null);
      if (isFixture) {
        applyFixtureProjectSelection(
          projectId,
          projectsData?.projects ?? [],
          fixtureDraftsMap,
          fixtureEpisodesMap,
          fixtureDetailsMap,
          fixtureBiblesMap,
          fixtureStoriesMap,
          fixtureRefsMap,
          fixtureVariantsMap,
          fixtureFilmStatesMap,
          fixtureClosureStatesMap,
        );
        return;
      }

      if (connectionState === "connected_pc") {
        setAsyncState("loading");
        void loadProjectBundleFromPc(projectId, undefined, projectsData?.projects)
          .then(() => setAsyncState("ready"))
          .catch((err: unknown) => {
            setErrorMessage(
              err instanceof Error ? err.message : "Impossible de charger le projet.",
            );
            setAsyncState("error");
          });
        return;
      }

      if (driveSnapshot) {
        setDraftUniverse(null);
        setEpisodeReferenceVariants([]);
        setLastVoiceTest(null);
        const eps = snapshotToEpisodesResponse(driveSnapshot, projectId);
        setEpisodesData(eps);
        setBible(snapshotToBibleResponse(driveSnapshot, projectId));
        const targetProject = projectsData?.projects.find((p) => p.project_id === projectId);
        const lockedEpId = targetProject?.lock?.episode_id;
        const firstEp =
          (lockedEpId &&
            eps?.episodes.find((ep) => ep.episode_id === lockedEpId)?.episode_id) ||
          eps?.episodes[0]?.episode_id ||
          "";
        setSelectedEpisodeId(firstEp);
        setEpisodeDetail(
          firstEp ? snapshotToEpisodeDetailResponse(driveSnapshot, projectId, firstEp) : null,
        );
        setEpisodeStory(
          firstEp ? snapshotToEpisodeStoryResponse(driveSnapshot, projectId, firstEp) : null,
        );
        setEpisodeReferences(
          firstEp ? snapshotToEpisodeReferences(driveSnapshot, projectId, firstEp) : [],
        );
        setFilmState(
          firstEp ? snapshotToFilmStateResponse(driveSnapshot, projectId, firstEp) : null,
        );
        setClosureState(null);
        setLastBibleClosureResult(null);
        setLastRenderBlockedError(null);
      }
    },
    [
      applyFixtureProjectSelection,
      connectionState,
      driveSnapshot,
      fixtureBiblesMap,
      fixtureClosureStatesMap,
      fixtureDetailsMap,
      fixtureDraftsMap,
      fixtureEpisodesMap,
      fixtureFilmStatesMap,
      fixtureRefsMap,
      fixtureStoriesMap,
      fixtureVariantsMap,
      isFixture,
      loadProjectBundleFromPc,
      projectsData?.projects,
    ],
  );

  const selectEpisode = useCallback(
    (episodeId: string) => {
      setSelectedEpisodeId(episodeId);
      setLastVoiceTest(null);
      setLastBibleClosureResult(null);
      setLastRenderBlockedError(null);
      setLastFailedJobAlert(null);
      if (isFixture) {
        setEpisodeDetail(fixtureDetailsMap[episodeId] ?? null);
        setEpisodeStory(fixtureStoriesMap[episodeId] ?? null);
        setEpisodeReferences(fixtureRefsMap[episodeId] ?? []);
        setEpisodeInspirations(fixtureInspirationsMap[episodeId] ?? []);
        setEpisodeReferenceVariants(fixtureVariantsMap[episodeId] ?? []);
        setFilmState(fixtureFilmStatesMap[episodeId] ?? null);
        setClosureState(fixtureClosureStatesMap[episodeId] ?? null);
        return;
      }

      if (connectionState === "connected_pc" && selectedProjectId) {
        setAsyncState("loading");
        void loadEpisodeJ2BundleFromPc(selectedProjectId, episodeId)
          .then(() => setAsyncState("ready"))
          .catch((err: unknown) => {
            setErrorMessage(
              err instanceof Error ? err.message : "Impossible de charger l'épisode.",
            );
            setAsyncState("error");
          });
        return;
      }

      if (driveSnapshot && selectedProjectId) {
        setEpisodeDetail(
          snapshotToEpisodeDetailResponse(driveSnapshot, selectedProjectId, episodeId),
        );
        setEpisodeStory(
          snapshotToEpisodeStoryResponse(driveSnapshot, selectedProjectId, episodeId),
        );
        setEpisodeReferences(
          snapshotToEpisodeReferences(driveSnapshot, selectedProjectId, episodeId),
        );
        setFilmState(
          snapshotToFilmStateResponse(driveSnapshot, selectedProjectId, episodeId),
        );
        setClosureState(null);
        setEpisodeReferenceVariants([]);
      }
    },
    [
      connectionState,
      driveSnapshot,
      fixtureClosureStatesMap,
      fixtureDetailsMap,
      fixtureFilmStatesMap,
      fixtureRefsMap,
      fixtureStoriesMap,
      fixtureVariantsMap,
      isFixture,
      loadEpisodeJ2BundleFromPc,
      selectedProjectId,
    ],
  );

  const retryLoad = useCallback(async () => {
    if (isFixture) {
      setAsyncState("ready");
      setErrorMessage(null);
      return;
    }
    const preferredSelection = selectedProjectId
      ? { projectId: selectedProjectId, episodeId: selectedEpisodeId || undefined }
      : undefined;
    await bootstrapLive(preferredSelection);
  }, [bootstrapLive, isFixture, selectedEpisodeId, selectedProjectId]);

  const retryLocalConnection = useCallback(async () => {
    if (isFixture) {
      setConnectionState("connected_pc");
      setConnectionMessage(null);
      return;
    }
    const preferredSelection = selectedProjectId
      ? { projectId: selectedProjectId, episodeId: selectedEpisodeId || undefined }
      : undefined;
    await bootstrapLive(preferredSelection);
  }, [bootstrapLive, isFixture, selectedEpisodeId, selectedProjectId]);

  const refreshPreflight = useCallback(async () => {
    if (isFixture) {
      setPreflight({ ...FIXTURE_PREFLIGHT, checked_at: new Date().toISOString() });
      return;
    }
    if (connectionState !== "connected_pc") {
      return;
    }
    try {
      await startPreflightJob();
      const [freshPreflight, freshJobs] = await Promise.all([
        fetchPreflight(true),
        fetchJobs(),
      ]);
      setPreflight(freshPreflight);
      setJobsData(freshJobs);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Impossible d'actualiser le contrôle matériel.",
      );
    }
  }, [connectionState, isFixture]);

  useEffect(() => {
    const timers = fixtureJobTimersRef.current;
    return () => {
      for (const timer of timers.values()) {
        clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  const saveDriveFolder = useCallback((rawInput: string) => {
    const parsed = parseDriveFolderInput(rawInput);
    if (!parsed.ok) {
      return { ok: false, error: parsed.error };
    }
    const saved = saveDriveFolderId(rawInput);
    if (!saved.ok) {
      return { ok: false, error: saved.error };
    }
    setDriveFolderId(saved.folderId);
    setDriveError(null);
    return { ok: true };
  }, []);

  const connectDrive = useCallback(async () => {
    if (isFixture) {
      const fakeSession: DriveSession = {
        accessToken: "fixture-token",
        expiresAt: Date.now() + 3600_000,
      };
      setDriveSession(fakeSession);
      setDriveError(null);
      return;
    }

    setDriveError(null);
    try {
      const session = await requestDriveAccessToken(googleClientId);
      setDriveSession(session);
      if (connectionState !== "connected_pc" && driveFolderId) {
        await loadFromDrive(driveFolderId, session);
      }
    } catch (err) {
      setDriveError(
        err instanceof Error ? err.message : "Échec de la connexion à Google Drive.",
      );
    }
  }, [connectionState, driveFolderId, googleClientId, isFixture, loadFromDrive]);

  const disconnectDrive = useCallback(() => {
    clearDriveSession();
    setDriveSession(null);
    setDriveSnapshot(null);
    setDriveError(null);
    if (!isFixture && connectionState !== "connected_pc") {
      setProjectsData(null);
      setEpisodesData(null);
      setEpisodeDetail(null);
      setBible(null);
      setDraftUniverse(null);
      setEpisodeStory(null);
      setEpisodeReferences([]);
      setFilmState(null);
      setClosureState(null);
      setLastBibleClosureResult(null);
      setLastRenderBlockedError(null);
      setAsyncState("empty");
    }
  }, [connectionState, isFixture]);

  const setFixtureAsyncState = useCallback(
    (next: AsyncViewState) => {
      if (!isFixture) {
        return;
      }
      setAsyncState(next);
      setErrorMessage(
        next === "error"
          ? "Connexion interrompue avec le poste local (simulation recette)."
          : null,
      );
    },
    [isFixture],
  );

  const setFixtureConnectionState = useCallback(
    (next: ConnectionState) => {
      if (!isFixture) {
        return;
      }
      setConnectionState(next);
      setConnectionMessage(
        next === "lna_permission_required"
          ? "Autorisation navigateur requise pour joindre votre PC."
          : next === "consultation_drive"
            ? "Mode consultation lecture seule."
            : null,
      );
    },
    [isFixture],
  );

  // --- J2b Actions ---

  const createDraftProject = useCallback(
    async (input: {
      display_name: string;
      mode: "serie" | "unitaire";
      default_ratio: "9:16" | "16:9";
      synopsis?: string;
    }): Promise<DraftUniverse> => {
      const displayName = input.display_name.trim();
      const baseSlug = slugifyUniverseName(displayName);
      if (isFixture) {
        let slug = baseSlug;
        let idx = 2;
        while (fixtureDraftsMap[slug]) {
          slug = `${baseSlug}_${idx}`;
          idx += 1;
        }
        const now = new Date().toISOString();
        const draft: DraftUniverse = {
          project_id: `draft-${slug}`,
          slug,
          display_name: displayName,
          synopsis: (input.synopsis ?? "").trim(),
          rules: [],
          visual_style: "Aquarelle 2D poétique",
          default_ratio: input.default_ratio,
          mode: input.mode,
          mode_univers: "simplifie",
          universe_mode: "express",
          status: "En préparation",
          validated: false,
          validated_project_id: null,
          created_at: now,
          updated_at: now,
          draft_dir: `<FIXTURE>/Videos/_BROUILLONS_UNIVERS/${slug}`,
          moodboard: {
            active_version: 0,
            active_index: 0,
            total_versions: 0,
            active_media_url: null,
            versions: [],
          },
          concrete_impact: {
            tone_and_ambiance: "Aquarelle 2D poétique",
            imperative_rules_count: 0,
            imperative_rules: [],
            synopsis_summary: (input.synopsis ?? "").trim(),
          },
        };
        const projectEntry: CompanionProject = {
          project_id: draft.project_id,
          slug: draft.slug,
          display_name: draft.display_name,
          status: "En préparation",
          mode: draft.mode,
          mode_univers: "simplifie",
          universe_mode: "express",
          default_ratio: draft.default_ratio,
          archived: false,
          is_draft: true,
          draft_dir: draft.draft_dir,
          moodboard_count: 0,
          bible_exists: false,
          bible_mirror_sync_ok: true,
          mirror_sync_status: "UNKNOWN",
          work_media_exists: false,
          orphan_lock: false,
          orphan_lock_episode_dir: null,
          lock: null,
        };
        const emptyEps: EpisodesResponse = {
          project_id: draft.project_id,
          is_draft: true,
          work_media_exists: false,
          orphan_lock: false,
          orphan_lock_episode_dir: null,
          episodes: [],
        };
        const nextDrafts = { ...fixtureDraftsMap, [slug]: draft };
        const nextEpisodes = { ...fixtureEpisodesMap, [draft.project_id]: emptyEps };
        const nextProjects = [...(projectsData?.projects ?? []), projectEntry];
        setFixtureDraftsMap(nextDrafts);
        setFixtureEpisodesMap(nextEpisodes);
        setProjectsData((prev) =>
          prev ? { ...prev, projects: nextProjects } : prev,
        );
        setValidatedDraftBanner(null);
        applyFixtureProjectSelection(
          draft.project_id,
          nextProjects,
          nextDrafts,
          nextEpisodes,
          fixtureDetailsMap,
          fixtureBiblesMap,
          fixtureStoriesMap,
          fixtureRefsMap,
          fixtureVariantsMap,
          fixtureFilmStatesMap,
          fixtureClosureStatesMap,
        );
        return draft;
      }

      const payload: CreateDraftUniversePayload = {
        slug: baseSlug,
        display_name: displayName,
        mode: input.mode,
        default_ratio: input.default_ratio,
        synopsis: (input.synopsis ?? "").trim(),
        visual_style: "Aquarelle 2D poétique",
      };
      const created = await apiCreateDraftUniverse(payload);
      const freshProjects = await fetchProjects();
      setProjectsData(freshProjects);
      setValidatedDraftBanner(null);
      setSelectedProjectId(created.project_id);
      await loadProjectBundleFromPc(
        created.project_id,
        undefined,
        freshProjects.projects,
      );
      return created;
    },
    [
      applyFixtureProjectSelection,
      fixtureBiblesMap,
      fixtureClosureStatesMap,
      fixtureDetailsMap,
      fixtureDraftsMap,
      fixtureEpisodesMap,
      fixtureFilmStatesMap,
      fixtureRefsMap,
      fixtureStoriesMap,
      fixtureVariantsMap,
      isFixture,
      loadProjectBundleFromPc,
      projectsData?.projects,
    ],
  );

  const saveDraftProject = useCallback(
    async (slug: string, patch: UpdateDraftUniversePayload): Promise<DraftUniverse> => {
      if (isFixture) {
        const current = fixtureDraftsMap[slug];
        if (!current) {
          throw new Error(`Brouillon introuvable : ${slug}`);
        }
        const nextRules = patch.rules ?? current.rules;
        const nextSynopsis = patch.synopsis ?? current.synopsis;
        const nextStyle = patch.visual_style ?? current.visual_style;
        const updated: DraftUniverse = {
          ...current,
          display_name: patch.display_name ?? current.display_name,
          synopsis: nextSynopsis,
          rules: nextRules,
          visual_style: nextStyle,
          default_ratio: patch.default_ratio ?? current.default_ratio,
          mode: patch.mode ?? current.mode,
          updated_at: new Date().toISOString(),
          concrete_impact: {
            tone_and_ambiance: nextStyle || "Style cinématographique neutre",
            imperative_rules_count: nextRules.length,
            imperative_rules: nextRules,
            synopsis_summary: nextSynopsis.slice(0, 220),
          },
        };
        setFixtureDraftsMap((prev) => ({ ...prev, [slug]: updated }));
        setDraftUniverse(updated);
        setProjectsData((prev) =>
          prev
            ? {
                ...prev,
                projects: prev.projects.map((p) =>
                  p.is_draft && p.slug === slug
                    ? {
                        ...p,
                        display_name: updated.display_name,
                        default_ratio: updated.default_ratio,
                        mode: updated.mode,
                      }
                    : p,
                ),
              }
            : prev,
        );
        return updated;
      }

      const updated = await apiUpdateDraftUniverse(slug, patch);
      setDraftUniverse(updated);
      const freshProjects = await fetchProjects();
      setProjectsData(freshProjects);
      return updated;
    },
    [fixtureDraftsMap, isFixture],
  );

  const removeDraftProject = useCallback(
    async (slug: string): Promise<void> => {
      if (isFixture) {
        const nextDrafts = { ...fixtureDraftsMap };
        delete nextDrafts[slug];
        const nextProjects = (projectsData?.projects ?? []).filter(
          (p) => !(p.is_draft && p.slug === slug),
        );
        setFixtureDraftsMap(nextDrafts);
        setProjectsData((prev) => (prev ? { ...prev, projects: nextProjects } : prev));
        const fallbackId = nextProjects[0]?.project_id ?? "";
        if (fallbackId) {
          applyFixtureProjectSelection(
            fallbackId,
            nextProjects,
            nextDrafts,
            fixtureEpisodesMap,
            fixtureDetailsMap,
            fixtureBiblesMap,
            fixtureStoriesMap,
            fixtureRefsMap,
            fixtureVariantsMap,
            fixtureFilmStatesMap,
            fixtureClosureStatesMap,
          );
        } else {
          setSelectedProjectId("");
          setDraftUniverse(null);
          setFilmState(null);
          setClosureState(null);
        }
        return;
      }

      await apiDeleteDraftUniverse(slug);
      const freshProjects = await fetchProjects();
      setProjectsData(freshProjects);
      const nextId =
        freshProjects.projects.find((p) => !p.archived)?.project_id ??
        freshProjects.projects[0]?.project_id ??
        "";
      setSelectedProjectId(nextId);
      if (nextId) {
        await loadProjectBundleFromPc(nextId, undefined, freshProjects.projects);
      } else {
        setDraftUniverse(null);
        setEpisodesData(null);
        setEpisodeDetail(null);
        setBible(null);
        setFilmState(null);
        setClosureState(null);
      }
    },
    [
      applyFixtureProjectSelection,
      fixtureBiblesMap,
      fixtureClosureStatesMap,
      fixtureDetailsMap,
      fixtureDraftsMap,
      fixtureEpisodesMap,
      fixtureFilmStatesMap,
      fixtureRefsMap,
      fixtureStoriesMap,
      isFixture,
      loadProjectBundleFromPc,
      projectsData?.projects,
    ],
  );

  const generateMoodboardForDraft = useCallback(
    async (slug: string): Promise<DraftUniverse> => {
      if (isFixture) {
        const current = fixtureDraftsMap[slug];
        if (!current) {
          throw new Error(`Brouillon introuvable : ${slug}`);
        }
        const nextVersion = current.moodboard.total_versions + 1;
        const isLandscape = current.default_ratio === "16:9";
        const svgUrl = isLandscape
          ? createLandscapePlaceholderSvg(
              `${current.display_name} · Essai ${nextVersion}`,
              current.visual_style || "Ambiance personnalisée",
              "#F59E0B",
            )
          : createCinemaPlaceholderSvg(
              `${current.display_name} · Essai ${nextVersion}`,
              current.visual_style || "Ambiance personnalisée",
              "#F59E0B",
            );
        const newEntry = {
          version: nextVersion,
          label: `Essai ${nextVersion}`,
          filename: `v00${nextVersion}_moodboard.png`,
          rel_path: `_versions/moodboard/primary/v00${nextVersion}_moodboard.png`,
          sha256: `fixture-sha-${nextVersion}`,
          size_bytes: 2800,
          created_at: new Date().toISOString(),
          metadata: { aspect_ratio: current.default_ratio, mock_ai: true },
          media_url: svgUrl,
        };
        const nextVersions = [...current.moodboard.versions, newEntry];
        const updated: DraftUniverse = {
          ...current,
          updated_at: new Date().toISOString(),
          moodboard: {
            active_version: nextVersion,
            active_index: nextVersions.length - 1,
            total_versions: nextVersions.length,
            active_media_url: svgUrl,
            versions: nextVersions,
          },
        };
        setFixtureDraftsMap((prev) => ({ ...prev, [slug]: updated }));
        setDraftUniverse(updated);
        setProjectsData((prev) =>
          prev
            ? {
                ...prev,
                projects: prev.projects.map((p) =>
                  p.is_draft && p.slug === slug
                    ? { ...p, moodboard_count: nextVersions.length }
                    : p,
                ),
              }
            : prev,
        );
        return updated;
      }

      const res = await apiGenerateDraftMoodboard(slug, {});
      setDraftUniverse(res.draft);
      const freshProjects = await fetchProjects();
      setProjectsData(freshProjects);
      return res.draft;
    },
    [fixtureDraftsMap, isFixture],
  );

  const selectDraftMoodboardIndex = useCallback(
    async (slug: string, index: number): Promise<DraftUniverse> => {
      if (isFixture) {
        const current = fixtureDraftsMap[slug];
        if (!current || current.moodboard.versions.length === 0) {
          throw new Error("Aucun essai visuel disponible.");
        }
        const safeIdx = Math.max(0, Math.min(index, current.moodboard.versions.length - 1));
        const chosen = current.moodboard.versions[safeIdx];
        const updated: DraftUniverse = {
          ...current,
          moodboard: {
            ...current.moodboard,
            active_index: safeIdx,
            active_version: chosen?.version ?? 0,
            active_media_url: chosen?.media_url ?? null,
          },
        };
        setFixtureDraftsMap((prev) => ({ ...prev, [slug]: updated }));
        setDraftUniverse(updated);
        return updated;
      }

      const updated = await apiUpdateDraftUniverse(slug, { active_moodboard_index: index });
      setDraftUniverse(updated);
      return updated;
    },
    [fixtureDraftsMap, isFixture],
  );

  const validateDraftForProduction = useCallback(
    async (slug: string): Promise<ValidateDraftUniverseResponse> => {
      if (isFixture) {
        const current = fixtureDraftsMap[slug];
        if (!current) {
          throw new Error(`Brouillon introuvable : ${slug}`);
        }
        const officialId = slug.replace(/_/g, "-");
        const officialProject: CompanionProject = {
          project_id: officialId,
          display_name: current.display_name,
          status: "Prêt pour la production",
          mode: current.mode,
          mode_univers: "simplifie",
          universe_mode: "express",
          default_ratio: current.default_ratio,
          archived: false,
          is_draft: false,
          work_media_root: `<FIXTURE>/Videos/${current.display_name}`,
          bible_root: `<FIXTURE>/${officialId}/Bible`,
          drive_mirror_root: `<FIXTURE>/Drive/${current.display_name}/Bible`,
          bible_exists: true,
          bible_mirror_sync_ok: true,
          mirror_sync_status: "SYNCED",
          work_media_exists: true,
          orphan_lock: false,
          orphan_lock_episode_dir: null,
          lock: {
            project_id: officialId,
            status: "IDLE",
            bible_root: `<FIXTURE>/${officialId}/Bible`,
            episode_id: null,
            episode_dir: null,
            current_phase: null,
          },
        };
        const lotPath = `<FIXTURE>/${officialId}/_STAGING_BIBLE/pending/2026-12-08_init_${slug}`;
        const result: ValidateDraftUniverseResponse = {
          validated: true,
          project: {
            project_id: officialId,
            display_name: current.display_name,
            mode: current.mode,
            universe_mode: "express",
            mode_univers: "simplifie",
            archived: false,
            bible_root: `<FIXTURE>/${officialId}/Bible`,
            staging_bible_root: `<FIXTURE>/${officialId}/_STAGING_BIBLE`,
            episode_imports_dir: null,
            work_media_root: `<FIXTURE>/Videos/${current.display_name}`,
            drive_mirror_root: `<FIXTURE>/Drive/${current.display_name}/Bible`,
            default_ratio: current.default_ratio,
          },
          staging_lot_path: lotPath,
          bible_payload_dir: `${lotPath}/Bible`,
          work_media_root: `<FIXTURE>/Videos/${current.display_name}`,
          drive_mirror_root: `<FIXTURE>/Drive/${current.display_name}/Bible`,
          relay_prompt: `Invoquer @ag-bible-keeper en mode init pour initialiser la Bible officielle de « ${current.display_name} » (${officialId}) dans <FIXTURE>/${officialId}/Bible à partir du lot ${lotPath}, vérifier le bilan d'audit puis synchroniser le miroir Drive.`,
        };
        const nextDrafts = { ...fixtureDraftsMap };
        delete nextDrafts[slug];
        const nextProjects = (projectsData?.projects ?? [])
          .filter((p) => !(p.is_draft && p.slug === slug))
          .concat(officialProject);
        const nextBibles = {
          ...fixtureBiblesMap,
          [officialId]: makeEmptyBible(officialId, current.display_name, current.mode),
        };
        const nextEpisodes = {
          ...fixtureEpisodesMap,
          [officialId]: {
            project_id: officialId,
            is_draft: false,
            work_media_exists: true,
            active_locks_accessible: true,
            orphan_lock: false,
            orphan_lock_episode_dir: null,
            episodes: [],
          },
        };
        setFixtureDraftsMap(nextDrafts);
        setFixtureBiblesMap(nextBibles);
        setFixtureEpisodesMap(nextEpisodes);
        setProjectsData((prev) => (prev ? { ...prev, projects: nextProjects } : prev));
        setValidatedDraftBanner(result);
        applyFixtureProjectSelection(
          officialId,
          nextProjects,
          nextDrafts,
          nextEpisodes,
          fixtureDetailsMap,
          nextBibles,
          fixtureStoriesMap,
          fixtureRefsMap,
          fixtureVariantsMap,
          fixtureFilmStatesMap,
          fixtureClosureStatesMap,
        );
        return result;
      }

      const result = await apiValidateDraftUniverse(slug);
      const freshProjects = await fetchProjects();
      setProjectsData(freshProjects);
      setValidatedDraftBanner(result);
      setSelectedProjectId(result.project.project_id);
      await loadProjectBundleFromPc(
        result.project.project_id,
        undefined,
        freshProjects.projects,
      );
      return result;
    },
    [
      applyFixtureProjectSelection,
      fixtureBiblesMap,
      fixtureClosureStatesMap,
      fixtureDetailsMap,
      fixtureDraftsMap,
      fixtureEpisodesMap,
      fixtureFilmStatesMap,
      fixtureRefsMap,
      fixtureStoriesMap,
      isFixture,
      loadProjectBundleFromPc,
      projectsData?.projects,
    ],
  );

  const createNewEpisode = useCallback(
    async (input: CreateEpisodePayload): Promise<CreateEpisodeResponse | void> => {
      if (!selectedProjectId) {
        throw new Error("Aucun projet actif sélectionné.");
      }
      if (isFixture) {
        const proj = projectsData?.projects.find((p) => p.project_id === selectedProjectId);
        if (!proj || proj.is_draft) {
          throw new Error("Validez d'abord l'univers avant de créer un épisode.");
        }
        if (proj.lock && proj.lock.status !== "IDLE") {
          throw new CompanionHttpError(
            409,
            `Un épisode est déjà actif sur « ${proj.display_name} » (${proj.lock.episode_id ?? "en cours"}). Terminez ou libérez ce verrou avant d'en démarrer un autre.`,
            "conflict",
          );
        }
        const safeSlug = slugifyUniverseName(input.title);
        const episodeId = (input.episode_id ?? "").trim() || `2026-12-08_${proj.project_id}_${safeSlug}`;
        const newSummary: EpisodeSummary = {
          episode_id: episodeId,
          episode_dir: episodeId,
          episode_code: null,
          title: input.title.trim(),
          created_date: "2026-12-08",
          episode_status: "En cours",
          local_media_missing: false,
          has_bible_draft_dir: true,
          is_legacy_without_bible_draft: false,
          plan_count: 1,
          final_video_count: 0,
          latest_final_rel_path: null,
          trial_of: null,
        };
        const newDetail: EpisodeDetailResponse = {
          project_id: proj.project_id,
          episode_id: episodeId,
          episode_dir: episodeId,
          title: input.title.trim(),
          episode_status: "En cours",
          local_media_missing: false,
          has_bible_draft_dir: true,
          is_legacy_without_bible_draft: false,
          parent_episode_id: null,
          trial_label: null,
          ratio_image: proj.default_ratio,
          mode_generation_video: "MODE_ECONOMIE_PRO",
          default_fabrication_mode: input.default_fabrication_mode ?? null,
          project_default_fabrication_mode: proj.default_fabrication_mode ?? null,
          can_assemble_final: false,
          missing_lipsync_plan_ids: [],
          stale_lipsync_plan_ids: [],
          video_readiness: computeVideoReadiness([]),
          final_video_rel_path: null,
          final_video_versions: [],
          preview_video_rel_path: null,
          qc_lipsync_diagnostics: [],
          qc_lipsync_is_blocking: false,
          docs_present: {
            brief_technique: true,
            lore_extrait: true,
            script_narratif: true,
            prompts_flow_music: true,
            charte_graphique: false,
            batch_generation_flow: false,
            qc_report: false,
            adr_plan_de_revue: false,
          },
          reference_images: [],
          music_takes: [],
          music_segments: [],
          sfx_items: [],
          scenes: [],
          discarded_clips: [],
          contact_sheets: [],
          plans: [],
        };
        const newStory: EpisodeStoryResponse = {
          project_id: proj.project_id,
          episode_id: episodeId,
          documents: {
            brief_technique: {
              filename: "brief_technique.md",
              rel_path: "00_BRIEF_ET_LORE/brief_technique.md",
              readonly: false,
              exists: true,
              total_versions: 1,
              content: `# Brief technique — ${input.title.trim()}\n\n- Format verrouillé : ${proj.default_ratio}`,
            },
            lore_extrait: {
              filename: "lore_extrait.md",
              rel_path: "00_BRIEF_ET_LORE/lore_extrait.md",
              readonly: false,
              exists: true,
              total_versions: 1,
              content: `# Repères d'univers — ${input.title.trim()}\n`,
            },
            script_narratif: {
              filename: "script_narratif.md",
              rel_path: "00_BRIEF_ET_LORE/script_narratif.md",
              readonly: false,
              exists: true,
              total_versions: 1,
              content:
                (input.initial_text ?? "").trim() ||
                `# ${input.title.trim()}\n\nRédigez ou importez le récit de cet épisode.`,
            },
            prompts_flow_music: {
              filename: "prompts_flow_music.md",
              rel_path: "00_BRIEF_ET_LORE/prompts_flow_music.md",
              readonly: false,
              exists: true,
              total_versions: 1,
              content: `# Intentions visuelles & musique — ${input.title.trim()}\n`,
            },
          },
          readonly_artefacts: [
            "BATCH_GENERATION_FLOW.md",
            "QC_REPORT.md",
            "ADR_PLAN_DE_REVUE.md",
            "charte_graphique.md",
          ],
        };

        const currentEps = fixtureEpisodesMap[proj.project_id] ?? {
          project_id: proj.project_id,
          is_draft: false,
          work_media_exists: true,
          active_locks_accessible: true,
          orphan_lock: false,
          orphan_lock_episode_dir: null,
          episodes: [],
        };
        const nextEpsResp: EpisodesResponse = {
          ...currentEps,
          episodes: [newSummary, ...currentEps.episodes],
        };
        setFixtureEpisodesMap((prev) => ({ ...prev, [proj.project_id]: nextEpsResp }));
        setFixtureDetailsMap((prev) => ({ ...prev, [episodeId]: newDetail }));
        setFixtureStoriesMap((prev) => ({ ...prev, [episodeId]: newStory }));
        setFixtureRefsMap((prev) => ({ ...prev, [episodeId]: [] }));
        setProjectsData((prev) =>
          prev
            ? {
                ...prev,
                projects: prev.projects.map((p) =>
                  p.project_id === proj.project_id && !p.is_draft
                    ? {
                        ...p,
                        lock: {
                          project_id: proj.project_id,
                          status: "IN_PROGRESS",
                          bible_root: p.bible_root,
                          episode_id: episodeId,
                          episode_dir: episodeId,
                          current_phase: "00",
                        },
                      }
                    : p,
                ),
              }
            : prev,
        );
        setEpisodesData(nextEpsResp);
        setSelectedEpisodeId(episodeId);
        setEpisodeDetail(newDetail);
        setEpisodeStory(newStory);
        setEpisodeReferences([]);
        setLastVoiceTest(null);
        return;
      }

      const created = await apiCreateEpisode(selectedProjectId, input);
      const freshProjects = await fetchProjects();
      setProjectsData(freshProjects);
      await loadProjectBundleFromPc(
        selectedProjectId,
        created.episode_id,
        freshProjects.projects,
      );
      return created;
    },
    [
      fixtureEpisodesMap,
      isFixture,
      loadProjectBundleFromPc,
      projectsData?.projects,
      selectedProjectId,
    ],
  );

  const listEpisodeImports = useCallback(
    async (projectId?: string): Promise<EpisodeImportsListResponse> => {
      const pid = projectId ?? selectedProjectId;
      if (!pid) {
        return {
          project_id: "",
          configured: false,
          available: false,
          files: [],
          imports: [],
        };
      }
      if (isFixture) {
        return (
          FIXTURE_EPISODE_IMPORTS[pid] ?? {
            project_id: pid,
            configured: false,
            available: false,
            files: [],
            imports: [],
          }
        );
      }
      return apiListEpisodeImports(pid);
    },
    [isFixture, selectedProjectId],
  );

  const importEpisode = useCallback(
    async (
      request: ImportEpisodeRequest,
      projectId?: string,
    ): Promise<EpisodeImportPreviewResponse | EpisodeImportExecutedResponse> => {
      const pid = projectId ?? selectedProjectId;
      if (!pid) {
        throw new CompanionHttpError(400, "Aucun projet sélectionné.");
      }

      if (isFixture) {
        const proj = projectsData?.projects.find((p) => p.project_id === pid);
        const projectRatio = proj?.default_ratio ?? "9:16";
        const isDryRun = Boolean(request.dry_run || request.preview);

        let externalId = "";
        let numero = 1;
        let titre = "";
        let ratioIndicatif = projectRatio;
        let filename: string | null = null;
        let scenesCount = 1;
        let plansCount = 1;
        let musicSegmentsCount = 1;
        let personnagesCount = 1;
        let lieuxCount = 1;
        let elementsCount = 0;
        let inspirationsCount = 0;
        let manualTargets: EpisodeImportDraftTarget[] = [];
        const extraWarnings: string[] = [];

        if (request.mode === "auto") {
          const targetName = request.rel_path || request.filename || "";
          const listRes = FIXTURE_EPISODE_IMPORTS[pid];
          const match = listRes?.files.find(
            (f) => f.filename === targetName || f.rel_path === targetName,
          );
          if (!match) {
            throw new CompanionHttpError(
              404,
              `Fichier d'import introuvable : ${targetName}`,
              "not_found",
            );
          }
          filename = match.filename;
          externalId = match.external_id ?? match.filename;
          numero = match.numero ?? 1;
          titre = match.titre;
          ratioIndicatif = match.ratio_indicatif ?? projectRatio;
          scenesCount = match.scenes_count;
          plansCount = match.plans_count;
          manualTargets = match.manual_draft_targets;
          for (const w of match.warnings ?? []) {
            if (!extraWarnings.includes(w)) {
              extraWarnings.push(w);
            }
          }
        } else {
          const raw = request.payload;
          if (!raw || raw.format !== "studio-video-episode-import") {
            throw new CompanionHttpError(
              400,
              "Le fichier sélectionné n'est pas un export d'épisode valide (format studio-video-episode-import v1.1 attendu).",
              "validation_error",
            );
          }
          if (raw.schema_version !== "1.1") {
            throw new CompanionHttpError(
              400,
              `Version de schéma non prise en charge (${String(raw.schema_version ?? "inconnue")}) : le format studio-video-episode-import v1.1 est requis (les exports v1.0 ne sont plus acceptés).`,
              "validation_error",
            );
          }
          const epObj = raw.episode as Record<string, unknown> | undefined;
          const scenesArr = Array.isArray(raw.scenes) ? raw.scenes : [];
          const plansArr = Array.isArray(raw.plans) ? raw.plans : [];
          if (
            !epObj ||
            typeof epObj.titre !== "string" ||
            !epObj.titre.trim() ||
            typeof epObj.external_id !== "string" ||
            !epObj.external_id.trim() ||
            typeof epObj.numero !== "number" ||
            epObj.numero < 1 ||
            scenesArr.length === 0 ||
            plansArr.length === 0
          ) {
            throw new CompanionHttpError(
              400,
              "Contenu de l'épisode incomplet : titre, numéro, scènes et plans requis.",
              "validation_error",
            );
          }
          externalId = epObj.external_id.trim();
          numero = epObj.numero;
          titre = epObj.titre.trim();
          ratioIndicatif =
            typeof epObj.ratio_indicatif === "string" && epObj.ratio_indicatif.trim()
              ? epObj.ratio_indicatif.trim()
              : projectRatio;
          scenesCount = scenesArr.length;
          plansCount = plansArr.length;
          const entites = (raw.entites ?? {}) as Record<string, unknown>;
          const chars = Array.isArray(entites.personnages) ? entites.personnages : [];
          const locs = Array.isArray(entites.lieux) ? entites.lieux : [];
          const elems = Array.isArray(entites.elements) ? entites.elements : [];
          personnagesCount = chars.length;
          lieuxCount = locs.length;
          elementsCount = elems.length;
          const rawInspirations = Array.isArray(raw.images_inspiration)
            ? raw.images_inspiration
            : [];
          inspirationsCount = rawInspirations.length;
          if (inspirationsCount > 0) {
            extraWarnings.push(
              `${inspirationsCount} image(s) d'inspiration déclarée(s) dans le fichier : importez-les manuellement dans la bibliothèque d'inspiration de l'épisode si souhaité.`,
            );
          }

          const collectTargets = (
            arr: unknown[],
            category: "personnage" | "decor" | "element",
            prefix: string,
            targetDir: string,
          ) => {
            for (const item of arr) {
              if (!item || typeof item !== "object") {
                continue;
              }
              const obj = item as Record<string, unknown>;
              const relSrc =
                typeof obj.image_reference_locale === "string"
                  ? obj.image_reference_locale.trim()
                  : "";
              if (!relSrc) {
                continue;
              }
              const nom = typeof obj.nom === "string" ? obj.nom : String(obj.id ?? "Item");
              const refId =
                typeof obj.bible_ref_id === "string" && obj.bible_ref_id.trim()
                  ? obj.bible_ref_id.trim()
                  : `${prefix}${nom.replace(/[^A-Za-z0-9]/g, "") || "Nouveau"}`;
              const extMatch = relSrc.match(/\.[A-Za-z0-9]+$/);
              const ext = extMatch ? extMatch[0].toLowerCase() : ".png";
              const targetFilename = `${refId}${ext}`;
              manualTargets.push({
                entity_id: String(obj.id ?? refId),
                nom,
                category,
                ref_id: refId,
                source_rel_path: relSrc,
                target_dir: targetDir,
                target_filename: targetFilename,
                target_rel_path: `${targetDir}/${targetFilename}`,
              });
            }
          };
          collectTargets(chars, "personnage", "REF_PERSO_", "00_BRIEF_ET_LORE/references");
          collectTargets(locs, "decor", "REF_DECOR_", "00_BRIEF_ET_LORE/references");
          collectTargets(elems, "element", "REF_AUTRE_", "02_ASSETS_VISUELS/02a_REFERENCES");
        }

        const existingEps = fixtureEpisodesMap[pid]?.episodes ?? [];
        const targetCode = `ep${String(numero).padStart(2, "0")}`;
        const dupEp = existingEps.find(
          (ep) =>
            ep.source_external_id === externalId ||
            ep.episode_number === numero ||
            ep.episode_code?.toLowerCase() === targetCode,
        );
        const lockBusy = proj?.lock && proj.lock.status !== "IDLE";
        const conflictReason = dupEp
          ? `Un épisode portant déjà le numéro ${numero} ou l'identifiant « ${externalId} » existe sur ce projet.`
          : lockBusy
            ? `Un épisode est déjà en cours sur ce projet (${proj.lock?.episode_id ?? ""}).`
            : null;
        const conflictKind = dupEp ? "duplicate_numero" : lockBusy ? "active_lock" : null;
        const ratioWarning =
          ratioIndicatif !== projectRatio
            ? `Format indicatif du fichier (${ratioIndicatif}) différent du format verrouillé du projet (${projectRatio}) : le format ${projectRatio} est conservé.`
            : null;
        const allWarnings = ratioWarning
          ? [ratioWarning, ...extraWarnings.filter((w) => w !== ratioWarning)]
          : extraWarnings;

        if (isDryRun) {
          return {
            dry_run: true,
            valid: true,
            mode: request.mode,
            project_id: pid,
            filename,
            source_external_id: externalId,
            numero,
            titre,
            ratio_image: projectRatio,
            ratio_indicatif: ratioIndicatif,
            ratio_warning: ratioWarning,
            warnings: allWarnings,
            already_imported: Boolean(dupEp),
            conflict_kind: conflictKind,
            conflict_reason: conflictReason,
            manual_draft_instructions: manualTargets,
            summary: {
              scenes_count: scenesCount,
              plans_count: plansCount,
              music_segments_count: musicSegmentsCount,
              personnages_count: personnagesCount,
              lieux_count: lieuxCount,
              elements_count: elementsCount,
              inspirations_count: inspirationsCount,
            },
          };
        }

        if (conflictReason) {
          throw new CompanionHttpError(409, conflictReason, "conflict");
        }

        const dayToken = new Date().toISOString().slice(0, 10);
        const episodeId = `${dayToken}_${pid}_Ep${String(numero).padStart(2, "0")}`;
        const nextSummary: EpisodeSummary = {
          episode_id: episodeId,
          episode_dir: episodeId,
          episode_code: `Ep${String(numero).padStart(2, "0")}`,
          source_external_id: externalId,
          episode_number: numero,
          title: titre,
          created_date: dayToken,
          episode_status: "En cours",
          local_media_missing: false,
          has_bible_draft_dir: true,
          is_legacy_without_bible_draft: false,
          plan_count: plansCount,
          final_video_count: 0,
          latest_final_rel_path: null,
          trial_of: null,
        };
        const currentEpsResp = fixtureEpisodesMap[pid] ?? {
          project_id: pid,
          is_draft: false,
          work_media_exists: true,
          active_locks_accessible: true,
          orphan_lock: false,
          orphan_lock_episode_dir: null,
          episodes: [],
        };
        const nextEpsResp: EpisodesResponse = {
          ...currentEpsResp,
          episodes: [nextSummary, ...currentEpsResp.episodes],
        };
        const newDetail: EpisodeDetailResponse = {
          project_id: pid,
          episode_id: episodeId,
          episode_dir: episodeId,
          source_external_id: externalId,
          episode_number: numero,
          title: titre,
          episode_status: "En cours",
          local_media_missing: false,
          has_bible_draft_dir: true,
          is_legacy_without_bible_draft: false,
          parent_episode_id: null,
          trial_label: null,
          ratio_image: projectRatio,
          mode_generation_video: "MODE_ECONOMIE_PRO",
          can_assemble_final: false,
          missing_lipsync_plan_ids: [],
          stale_lipsync_plan_ids: [],
          video_readiness: computeVideoReadiness([]),
          final_video_rel_path: null,
          final_video_versions: [],
          preview_video_rel_path: null,
          qc_lipsync_diagnostics: [],
          qc_lipsync_is_blocking: false,
          docs_present: {
            brief_technique: true,
            lore_extrait: true,
            script_narratif: true,
            prompts_flow_music: true,
            charte_graphique: false,
            batch_generation_flow: false,
            qc_report: false,
            adr_plan_de_revue: false,
          },
          reference_images: [],
          music_takes: [],
          music_segments: [],
          sfx_items: [],
          scenes: [],
          discarded_clips: [],
          contact_sheets: [],
          plans: [],
        };
        const newStory: EpisodeStoryResponse = {
          project_id: pid,
          episode_id: episodeId,
          documents: {
            brief_technique: {
              filename: "brief_technique.md",
              rel_path: "00_BRIEF_ET_LORE/brief_technique.md",
              readonly: false,
              exists: true,
              content: `# Brief technique — ${titre}\n`,
              total_versions: 1,
            },
            lore_extrait: {
              filename: "lore_extrait.md",
              rel_path: "00_BRIEF_ET_LORE/lore_extrait.md",
              readonly: false,
              exists: true,
              content: `# Extrait Lore — ${titre}\n`,
              total_versions: 1,
            },
            script_narratif: {
              filename: "script_narratif.md",
              rel_path: "00_BRIEF_ET_LORE/script_narratif.md",
              readonly: false,
              exists: true,
              content: `# Script narratif — ${titre}\n`,
              total_versions: 1,
            },
            prompts_flow_music: {
              filename: "prompts_flow_music.md",
              rel_path: "00_BRIEF_ET_LORE/prompts_flow_music.md",
              readonly: false,
              exists: true,
              content: `# Intentions Flow, Bruitages & Musique — ${titre}\n`,
              total_versions: 1,
            },
          },
          readonly_artefacts: [
            "BATCH_GENERATION_FLOW.md",
            "QC_REPORT.md",
            "ADR_PLAN_DE_REVUE.md",
            "charte_graphique.md",
          ],
        };
        setFixtureEpisodesMap((prev) => ({ ...prev, [pid]: nextEpsResp }));
        setFixtureDetailsMap((prev) => ({ ...prev, [episodeId]: newDetail }));
        setFixtureStoriesMap((prev) => ({ ...prev, [episodeId]: newStory }));
        setEpisodesData(nextEpsResp);
        setSelectedEpisodeId(episodeId);
        setEpisodeDetail(newDetail);
        setEpisodeStory(newStory);
        setEpisodeReferences([]);
        setLastVoiceTest(null);

        const lockObj = {
          project_id: pid,
          status: "IN_PROGRESS" as const,
          bible_root: proj && !proj.is_draft ? proj.bible_root : null,
          episode_id: episodeId,
          episode_dir: episodeId,
          current_phase: "00",
        };
        return {
          imported: true,
          mode: request.mode,
          project_id: pid,
          episode_id: episodeId,
          episode_dir: episodeId,
          source_external_id: externalId,
          numero,
          ratio_image: projectRatio,
          ratio_warning: ratioWarning,
          manual_draft_instructions: manualTargets,
          copied_draft_files:
            request.mode === "auto" ? manualTargets.map((t) => t.target_rel_path) : [],
          summary: {
            scenes_count: scenesCount,
            plans_count: plansCount,
            music_segments_count: musicSegmentsCount,
          },
          lock: lockObj,
        };
      }

      const res = await apiImportEpisode(pid, request);
      if ("imported" in res && res.imported) {
        const freshProjects = await fetchProjects();
        setProjectsData(freshProjects);
        await loadProjectBundleFromPc(pid, res.episode_id, freshProjects.projects);
      }
      return res;
    },
    [
      fixtureEpisodesMap,
      isFixture,
      loadProjectBundleFromPc,
      projectsData?.projects,
      selectedProjectId,
    ],
  );

  const saveStoryDocument = useCallback(
    async (docKey: string, content: string): Promise<void> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return;
      }
      if (isFixture) {
        const currentStory = fixtureStoriesMap[selectedEpisodeId];
        if (!currentStory) {
          return;
        }
        const existing = currentStory.documents[docKey];
        if (!existing) {
          throw new Error(`Document non éditable : ${docKey}`);
        }
        const updatedStory: EpisodeStoryResponse = {
          ...currentStory,
          documents: {
            ...currentStory.documents,
            [docKey]: {
              ...existing,
              exists: true,
              content,
              total_versions: existing.total_versions + 1,
            },
          },
        };
        setFixtureStoriesMap((prev) => ({ ...prev, [selectedEpisodeId]: updatedStory }));
        setEpisodeStory(updatedStory);
        setEpisodeDetail((prev) =>
          prev
            ? {
                ...prev,
                docs_present: { ...prev.docs_present, [docKey]: true },
              }
            : prev,
        );
        return;
      }

      const res = await apiSaveEpisodeStory(selectedProjectId, selectedEpisodeId, {
        doc_key: docKey,
        content,
      });
      setEpisodeStory((prev) => {
        if (!prev) {
          return prev;
        }
        const prevEntry = prev.documents[res.doc_key];
        return {
          ...prev,
          documents: {
            ...prev.documents,
            [res.doc_key]: {
              filename: res.filename,
              rel_path: res.rel_path,
              readonly: false,
              exists: true,
              content: res.content,
              total_versions: res.version || (prevEntry?.total_versions ?? 0) + 1,
            },
          },
        };
      });
      setEpisodeDetail((prev) =>
        prev
          ? {
              ...prev,
              docs_present: { ...prev.docs_present, [res.doc_key]: true },
            }
          : prev,
      );
    },
    [fixtureStoriesMap, isFixture, selectedEpisodeId, selectedProjectId],
  );

  const translateFrToEn = useCallback(
    async (
      textFr: string,
      styleContext = "",
      target = "image",
    ): Promise<CompileFrToEnResponse> => {
      if (isFixture) {
        return compileFixtureFrToEn(textFr, styleContext, target);
      }
      return apiCompileFrToEn({
        text_fr: textFr,
        style_context: styleContext,
        target,
      });
    },
    [isFixture],
  );

  const generateReference = useCallback(
    async (input: GenerateEpisodeReferencePayload): Promise<EpisodeReference> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        throw new Error("Aucun épisode sélectionné.");
      }
      if (isFixture) {
        if (input.ref_type === "DECOR" && input.sheet_mode === "turnaround_sheet") {
          throw new CompanionHttpError(
            400,
            "La planche de rotation (multi-vues) est réservée aux personnages et autres éléments.",
            "invalid_sheet_mode",
          );
        }
        if (input.ref_type !== "DECOR" && input.sheet_mode === "location_sheet") {
          throw new CompanionHttpError(
            400,
            "La planche multi-angles est réservée aux décors.",
            "invalid_sheet_mode",
          );
        }
        const cleanName = (input.name ?? "").trim();
        const ascii = slugifyUniverseName(cleanName || "Element")
          .split("_")
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join("_");
        const refId = input.ref_id ?? `REF_${input.ref_type}_${ascii}`;
        const existingList = fixtureRefsMap[selectedEpisodeId] ?? [];
        const existing = existingList.find((r) => r.ref_id === refId);
        const nextVer = (existing?.total_versions ?? 0) + 1;
        const imgUrl = createCinemaPlaceholderSvg(
          `${cleanName || refId} · Essai ${nextVer}`,
          input.description_fr ||
            (input.ref_type === "PERSO" ? "Personnage" : input.ref_type === "AUTRE" ? "Autre" : "Décor"),
          input.ref_type === "PERSO" ? "#F59E0B" : input.ref_type === "AUTRE" ? "#A78BFA" : "#38BDF8",
        );
        const resolvedDescription =
          input.description_fr !== undefined
            ? input.description_fr
            : existing?.description_fr ?? "";
        const resolvedInspirationIds = input.inspiration_ids ?? [];
        const resolvedExtraReferenceIds = input.extra_reference_ids ?? [];
        const resolvedSheetMode = input.sheet_mode ?? "single";
        const verEntry = {
          version: nextVer,
          label: `Essai ${nextVer}`,
          filename: `v00${nextVer}_${refId}.png`,
          rel_path: `_versions/references/${refId}/v00${nextVer}_${refId}.png`,
          sha256: `fixture-ref-${refId}-${nextVer}`,
          size_bytes: 14500,
          created_at: new Date().toISOString(),
          metadata: {
            ref_id: refId,
            description_fr: resolvedDescription,
            sheet_mode: resolvedSheetMode,
            inspiration_ids: resolvedInspirationIds,
            extra_reference_ids: resolvedExtraReferenceIds,
          },
          media_url: imgUrl,
          source: "episode" as const,
          is_bible_canonical: false,
        };
        const hasBibleCanonical = Boolean(
          existing?.has_bible_canonical ||
            existing?.source === "bible" ||
            existing?.versions.some((v) => v.is_bible_canonical || v.source === "bible"),
        );
        const category =
          input.ref_type === "PERSO"
            ? ("personnage" as const)
            : input.ref_type === "DECOR"
              ? ("decor" as const)
              : ("element" as const);
        const updatedRef: EpisodeReference = existing
          ? {
              ...existing,
              description_fr: resolvedDescription,
              sheet_mode: resolvedSheetMode,
              inspiration_ids: resolvedInspirationIds,
              extra_reference_ids: resolvedExtraReferenceIds,
              status: "ready",
              is_missing: false,
              rel_path: existing.rel_path ?? `00_BRIEF_ET_LORE/references/${refId}.png`,
              media_url: imgUrl,
              source: "episode",
              has_bible_canonical: hasBibleCanonical,
              active_is_bible_canonical: false,
              active_version: nextVer,
              active_index: existing.versions.length,
              total_versions: nextVer,
              versions: [...existing.versions, verEntry],
            }
          : {
              ref_id: refId,
              ref_type: input.ref_type,
              nom_lisible: cleanName || refId.replace(/^REF_(PERSO|DECOR|AUTRE)_/, "").replace(/_/g, " "),
              category,
              description_fr: resolvedDescription,
              sheet_mode: resolvedSheetMode,
              inspiration_ids: resolvedInspirationIds,
              extra_reference_ids: resolvedExtraReferenceIds,
              status: "ready",
              is_missing: false,
              rel_path: `00_BRIEF_ET_LORE/references/${refId}.png`,
              media_url: imgUrl,
              source: "episode",
              has_bible_canonical: false,
              active_is_bible_canonical: false,
              validated: false,
              active_version: 1,
              active_index: 0,
              total_versions: 1,
              sha256: verEntry.sha256,
              versions: [verEntry],
            };
        const nextRefs = existing
          ? existingList.map((r) => (r.ref_id === refId ? updatedRef : r))
          : [...existingList, updatedRef];
        setFixtureRefsMap((prev) => ({ ...prev, [selectedEpisodeId]: nextRefs }));
        setEpisodeReferences(nextRefs);
        return updatedRef;
      }

      const res = await apiGenerateEpisodeReference(
        selectedProjectId,
        selectedEpisodeId,
        input,
      );
      setEpisodeReferences((prev) => {
        const exists = prev.some((r) => r.ref_id === res.reference.ref_id);
        return exists
          ? prev.map((r) => (r.ref_id === res.reference.ref_id ? res.reference : r))
          : [...prev, res.reference];
      });
      return res.reference;
    },
    [fixtureRefsMap, isFixture, selectedEpisodeId, selectedProjectId],
  );

  const updateReference = useCallback(
    async (
      refId: string,
      patch: { active_version?: number; active_index?: number; validated?: boolean },
    ): Promise<EpisodeReference> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        throw new Error("Aucun épisode sélectionné.");
      }
      if (isFixture) {
        const existingList = fixtureRefsMap[selectedEpisodeId] ?? [];
        const target = existingList.find((r) => r.ref_id === refId);
        if (!target) {
          throw new Error(`Référence introuvable : ${refId}`);
        }
        let nextIndex = target.active_index;
        let nextVersion = target.active_version;
        let nextMediaUrl = target.media_url;
        let nextSource = target.source;
        let nextActiveIsBible = target.active_is_bible_canonical;
        if (typeof patch.active_index === "number" && target.versions.length > 0) {
          nextIndex = Math.max(0, Math.min(patch.active_index, target.versions.length - 1));
          const chosen = target.versions[nextIndex];
          nextVersion = chosen?.version ?? nextVersion;
          nextMediaUrl = chosen?.media_url ?? nextMediaUrl;
          if (chosen && (chosen.is_bible_canonical !== undefined || chosen.source !== undefined)) {
            const chosenIsBible =
              chosen.is_bible_canonical === true || chosen.source === "bible";
            nextActiveIsBible = chosenIsBible;
            nextSource = chosenIsBible ? "bible" : "episode";
          }
        }
        const updatedRef: EpisodeReference = {
          ...target,
          active_index: nextIndex,
          active_version: nextVersion,
          media_url: nextMediaUrl,
          source: nextSource,
          active_is_bible_canonical: nextActiveIsBible,
          validated: patch.validated ?? target.validated,
        };
        const nextRefs = existingList.map((r) => (r.ref_id === refId ? updatedRef : r));
        setFixtureRefsMap((prev) => ({ ...prev, [selectedEpisodeId]: nextRefs }));
        setEpisodeReferences(nextRefs);
        return updatedRef;
      }

      const res = await apiUpdateEpisodeReference(
        selectedProjectId,
        selectedEpisodeId,
        refId,
        patch,
      );
      setEpisodeReferences((prev) =>
        prev.map((r) => (r.ref_id === refId ? res.reference : r)),
      );
      return res.reference;
    },
    [fixtureRefsMap, isFixture, selectedEpisodeId, selectedProjectId],
  );

  const deleteReference = useCallback(
    async (
      refId: string,
      versionIndex?: number,
    ): Promise<DeleteEpisodeReferenceResponse> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        throw new Error("Aucun épisode sélectionné.");
      }
      if (isFixture) {
        const existingList = fixtureRefsMap[selectedEpisodeId] ?? [];
        const target = existingList.find((r) => r.ref_id === refId);
        if (!target) {
          throw new Error(`Référence introuvable : ${refId}`);
        }
        const targetEntry =
          versionIndex !== undefined &&
          versionIndex >= 0 &&
          versionIndex < target.versions.length
            ? target.versions[versionIndex]
            : undefined;
        const isDeletingBibleCanonical =
          versionIndex === undefined
            ? Boolean(target.has_bible_canonical || target.source === "bible")
            : Boolean(
                targetEntry?.is_bible_canonical === true ||
                  targetEntry?.source === "bible" ||
                  (targetEntry?.is_bible_canonical === undefined &&
                    targetEntry?.source === undefined &&
                    target.source === "bible"),
              );
        if (isDeletingBibleCanonical) {
          throw new Error("Les références de la Bible officielle sont en lecture seule.");
        }
        if (
          versionIndex !== undefined &&
          target.versions.length > 1 &&
          versionIndex >= 0 &&
          versionIndex < target.versions.length
        ) {
          const removedEntry = target.versions[versionIndex];
          const remaining = target.versions.filter((_, idx) => idx !== versionIndex);
          const nextIndex = Math.max(0, Math.min(target.active_index, remaining.length - 1));
          const activeEntry = remaining[nextIndex];
          const updatedRef: EpisodeReference = {
            ...target,
            active_index: nextIndex,
            active_version: activeEntry?.version ?? 0,
            total_versions: remaining.length,
            media_url: activeEntry?.media_url ?? target.media_url,
            sha256: activeEntry?.sha256 ?? target.sha256,
            versions: remaining,
          };
          const nextRefs = existingList.map((r) => (r.ref_id === refId ? updatedRef : r));
          setFixtureRefsMap((prev) => ({ ...prev, [selectedEpisodeId]: nextRefs }));
          setEpisodeReferences(nextRefs);
          return {
            deleted: true,
            ref_id: refId,
            version_index: versionIndex,
            recycled_paths: removedEntry ? [removedEntry.rel_path] : [],
            remaining_variants: remaining.map((v) => v.rel_path),
            reference: updatedRef,
          };
        }
        const nextRefs = existingList.filter((r) => r.ref_id !== refId);
        setFixtureRefsMap((prev) => ({ ...prev, [selectedEpisodeId]: nextRefs }));
        setEpisodeReferences(nextRefs);
        return {
          deleted: true,
          ref_id: refId,
          recycled_paths: target.rel_path ? [target.rel_path] : [],
          remaining_variants: [],
          reference: null,
        };
      }

      const res = await apiDeleteEpisodeReference(
        selectedProjectId,
        selectedEpisodeId,
        refId,
        versionIndex,
      );
      try {
        const refreshed = await apiListEpisodeReferences(selectedProjectId, selectedEpisodeId);
        setEpisodeReferences(refreshed.references);
      } catch {
        setEpisodeReferences((prev) => {
          if (res.reference) {
            return prev.map((r) => (r.ref_id === refId ? res.reference! : r));
          }
          return prev.filter((r) => r.ref_id !== refId);
        });
      }
      return res;
    },
    [fixtureRefsMap, isFixture, selectedEpisodeId, selectedProjectId],
  );

  const validateReferenceAction = useCallback(
    async (
      refId: string,
      payload: { version_id?: string | number; version_index?: number; validated: boolean },
    ): Promise<EpisodeReference> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        throw new Error("Aucun épisode sélectionné.");
      }
      if (isFixture) {
        const existingList = fixtureRefsMap[selectedEpisodeId] ?? [];
        const target = existingList.find((r) => r.ref_id === refId);
        if (!target) {
          throw new Error(`Référence introuvable : ${refId}`);
        }
        const versions = target.versions;
        let nextIndex = target.active_index;
        let chosen = versions[nextIndex];
        if (payload.validated) {
          if (payload.version_id !== undefined) {
            const vidToken = String(payload.version_id);
            const foundIdx = versions.findIndex(
              (v) =>
                v.version_id === vidToken ||
                `v${v.version}` === vidToken ||
                String(v.version) === vidToken,
            );
            if (foundIdx >= 0) {
              nextIndex = foundIdx;
              chosen = versions[foundIdx];
            }
          } else if (
            payload.version_index !== undefined &&
            payload.version_index >= 0 &&
            payload.version_index < versions.length
          ) {
            nextIndex = payload.version_index;
            chosen = versions[nextIndex];
          }
        }
        const isChosenBible = Boolean(
          chosen &&
            (chosen.is_bible_canonical === true || chosen.source === "bible"),
        );
        const valVid =
          payload.validated && chosen && !isChosenBible
            ? chosen.version_id ?? `v${chosen.version}`
            : null;
        const nextVersions = versions.map((v) => {
          const vid = v.version_id ?? `v${v.version}`;
          return {
            ...v,
            version_id: vid,
            is_validated: Boolean(payload.validated && valVid && vid === valVid),
          };
        });
        const updatedRef: EpisodeReference = {
          ...target,
          active_index: nextIndex,
          active_version: chosen?.version ?? target.active_version,
          active_version_id: chosen ? (chosen.version_id ?? `v${chosen.version}`) : target.active_version_id,
          media_url: payload.validated && chosen?.media_url ? chosen.media_url : target.media_url,
          source: chosen ? (isChosenBible ? "bible" : "episode") : target.source,
          active_is_bible_canonical: chosen ? isChosenBible : target.active_is_bible_canonical,
          validated: payload.validated && !isChosenBible,
          validated_version_id: valVid,
          versions: nextVersions,
        };
        const nextRefs = existingList.map((r) => (r.ref_id === refId ? updatedRef : r));
        setFixtureRefsMap((prev) => ({ ...prev, [selectedEpisodeId]: nextRefs }));
        setEpisodeReferences(nextRefs);
        return updatedRef;
      }

      const res = await apiValidateEpisodeReference(
        selectedProjectId,
        selectedEpisodeId,
        refId,
        payload,
      );
      try {
        const refreshed = await apiListEpisodeReferences(selectedProjectId, selectedEpisodeId);
        setEpisodeReferences(refreshed.references);
      } catch {
        setEpisodeReferences((prev) =>
          prev.map((r) => (r.ref_id === refId ? res.reference : r)),
        );
      }
      return res.reference;
    },
    [fixtureRefsMap, isFixture, selectedEpisodeId, selectedProjectId],
  );

  const deleteReferenceVersionAction = useCallback(
    async (
      refId: string,
      versionId: string | number,
    ): Promise<DeleteEpisodeReferenceVersionResponse> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        throw new Error("Aucun épisode sélectionné.");
      }
      if (isFixture) {
        const existingList = fixtureRefsMap[selectedEpisodeId] ?? [];
        const target = existingList.find((r) => r.ref_id === refId);
        if (!target) {
          throw new Error(`Référence introuvable : ${refId}`);
        }
        const vidToken = String(versionId);
        const targetIdx = target.versions.findIndex(
          (v) =>
            v.version_id === vidToken ||
            `v${v.version}` === vidToken ||
            String(v.version) === vidToken,
        );
        if (targetIdx < 0) {
          throw new Error(`Version introuvable pour ${refId} : ${vidToken}`);
        }
        const res = await deleteReference(refId, targetIdx);
        return { ...res, deleted_version_id: vidToken };
      }

      const res = await apiDeleteEpisodeReferenceVersion(
        selectedProjectId,
        selectedEpisodeId,
        refId,
        versionId,
      );
      try {
        const refreshed = await apiListEpisodeReferences(selectedProjectId, selectedEpisodeId);
        setEpisodeReferences(refreshed.references);
      } catch {
        setEpisodeReferences((prev) => {
          if (res.reference) {
            return prev.map((r) => (r.ref_id === refId ? res.reference! : r));
          }
          return prev.filter((r) => r.ref_id !== refId);
        });
      }
      return res;
    },
    [deleteReference, fixtureRefsMap, isFixture, selectedEpisodeId, selectedProjectId],
  );

  const uploadReferenceImage = useCallback(
    async (
      refId: string,
      payload: UploadImagePayload,
      createMeta?: { ref_type?: "PERSO" | "DECOR" | "AUTRE"; name?: string; description_fr?: string },
    ): Promise<EpisodeReference> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        throw new Error("Aucun épisode sélectionné.");
      }
      if (isFixture) {
        const existingList = fixtureRefsMap[selectedEpisodeId] ?? [];
        const existing = existingList.find((r) => r.ref_id === refId);
        if (!existing) {
          const refType: "PERSO" | "DECOR" | "AUTRE" =
            createMeta?.ref_type ??
            (refId.startsWith("REF_DECOR_")
              ? "DECOR"
              : refId.startsWith("REF_AUTRE_")
                ? "AUTRE"
                : "PERSO");
          const category =
            refType === "PERSO"
              ? ("personnage" as const)
              : refType === "DECOR"
                ? ("decor" as const)
                : ("element" as const);
          const nomLisible =
            createMeta?.name?.trim() ||
            refId.replace(/^REF_(?:PERSO|DECOR|AUTRE)_/i, "").replace(/_/g, " ");
          const descriptionFr = createMeta?.description_fr ?? "";
          const safeName = payload.filename.trim() || `v001_${refId}.png`;
          const imgUrl =
            payload.data_url && payload.data_url.startsWith("data:image/")
              ? payload.data_url
              : createCinemaPlaceholderSvg(
                  `${nomLisible} · Import 1`,
                  payload.filename,
                  refType === "PERSO" ? "#F59E0B" : refType === "AUTRE" ? "#A78BFA" : "#38BDF8",
                );
          const verEntry = {
            version: 1,
            version_id: "v1",
            label: "Import · Essai 1",
            filename: safeName,
            rel_path: `_versions/references/${refId}/v001_${safeName}`,
            sha256: `fixture-ref-upload-${refId}-1-${Date.now()}`,
            size_bytes: Math.max(256, Math.floor((payload.content_base64.length * 3) / 4)),
            created_at: new Date().toISOString(),
            metadata: {
              ref_id: refId,
              description_fr: descriptionFr,
              imported_filename: safeName,
            },
            media_url: imgUrl,
            source: "episode" as const,
            is_bible_canonical: false,
          };
          const createdRef: EpisodeReference = {
            ref_id: refId,
            ref_type: refType,
            nom_lisible: nomLisible,
            category,
            description_fr: descriptionFr,
            inspiration_ids: [],
            status: "ready",
            is_missing: false,
            rel_path: `00_BRIEF_ET_LORE/references/${refId}.png`,
            media_url: imgUrl,
            source: "episode",
            has_bible_canonical: false,
            active_is_bible_canonical: false,
            validated: false,
            active_version: 1,
            active_index: 0,
            total_versions: 1,
            sha256: verEntry.sha256,
            versions: [verEntry],
          };
          const nextList = [...existingList, createdRef];
          setFixtureRefsMap((prev) => ({ ...prev, [selectedEpisodeId]: nextList }));
          setEpisodeReferences(nextList);
          return createdRef;
        }
        const nextVer = Math.max(existing.total_versions, existing.versions.length) + 1;
        const imgUrl =
          payload.data_url && payload.data_url.startsWith("data:image/")
            ? payload.data_url
            : createCinemaPlaceholderSvg(
                `${existing.nom_lisible || refId} · Import ${nextVer}`,
                payload.filename,
                existing.ref_type === "PERSO"
                  ? "#F59E0B"
                  : existing.ref_type === "AUTRE"
                    ? "#A78BFA"
                    : "#38BDF8",
              );
        const safeName = payload.filename.trim() || `v00${nextVer}_${refId}.png`;
        const verEntry = {
          version: nextVer,
          version_id: `v${nextVer}`,
          label: `Import · Essai ${nextVer}`,
          filename: safeName,
          rel_path: `_versions/references/${refId}/v00${nextVer}_${safeName}`,
          sha256: `fixture-ref-upload-${refId}-${nextVer}-${Date.now()}`,
          size_bytes: Math.max(256, Math.floor((payload.content_base64.length * 3) / 4)),
          created_at: new Date().toISOString(),
          metadata: {
            ref_id: refId,
            description_fr: existing.description_fr ?? "",
            imported_filename: safeName,
          },
          media_url: imgUrl,
          source: "episode" as const,
          is_bible_canonical: false,
        };
        const hasBibleCanonical = Boolean(
          existing.has_bible_canonical ||
            existing.source === "bible" ||
            existing.versions.some((v) => v.is_bible_canonical || v.source === "bible"),
        );
        const updatedRef: EpisodeReference = {
          ...existing,
          status: "ready",
          is_missing: false,
          rel_path: existing.rel_path ?? `00_BRIEF_ET_LORE/references/${refId}.png`,
          media_url: imgUrl,
          source: "episode",
          has_bible_canonical: hasBibleCanonical,
          active_is_bible_canonical: false,
          active_version: nextVer,
          active_index: existing.versions.length,
          total_versions: nextVer,
          versions: [...existing.versions, verEntry],
        };
        const nextList = existingList.map((r) => (r.ref_id === refId ? updatedRef : r));
        setFixtureRefsMap((prev) => ({ ...prev, [selectedEpisodeId]: nextList }));
        setEpisodeReferences(nextList);
        return updatedRef;
      }

      const res = await apiUploadEpisodeReferenceImage(
        selectedProjectId,
        selectedEpisodeId,
        refId,
        {
          filename: payload.filename,
          content_base64: payload.content_base64,
        },
      );
      try {
        const refreshed = await apiListEpisodeReferences(selectedProjectId, selectedEpisodeId);
        setEpisodeReferences(refreshed.references);
      } catch {
        setEpisodeReferences((prev) =>
          prev.some((r) => r.ref_id === refId)
            ? prev.map((r) => (r.ref_id === refId ? res.reference : r))
            : [...prev, res.reference],
        );
      }
      return res.reference;
    },
    [fixtureRefsMap, isFixture, selectedEpisodeId, selectedProjectId],
  );

  const addInspiration = useCallback(
    async (payload: AddEpisodeInspirationPayload): Promise<InspirationImageItem> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        throw new Error("Aucun épisode sélectionné.");
      }
      if (isFixture) {
        const id = `insp_fixture_${Date.now()}`;
        const role = (payload.role ?? "ambiance").trim() || "ambiance";
        const noteFr = (payload.note_fr ?? "").trim();
        const item: InspirationImageItem = {
          id,
          filename: payload.filename,
          role,
          note_fr: noteFr,
          entity_refs: payload.entity_refs ?? [],
          source: "upload",
          rel_path: `00_BRIEF_ET_LORE/images_inspiration/${payload.filename}`,
          media_url: createFixtureImageBlobUrl(
            id,
            payload.filename,
            noteFr || role,
            "#38BDF8",
          ),
          exists: true,
        };
        const nextList = [...(fixtureInspirationsMap[selectedEpisodeId] ?? []), item];
        setFixtureInspirationsMap((prev) => ({ ...prev, [selectedEpisodeId]: nextList }));
        setEpisodeInspirations(nextList);
        return item;
      }

      const res = await apiAddEpisodeInspiration(selectedProjectId, selectedEpisodeId, payload);
      setEpisodeInspirations((prev) => [...prev, res.item]);
      return res.item;
    },
    [fixtureInspirationsMap, isFixture, selectedEpisodeId, selectedProjectId],
  );

  const deleteInspiration = useCallback(
    async (inspirationId: string): Promise<void> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        throw new Error("Aucun épisode sélectionné.");
      }
      if (isFixture) {
        const nextList = (fixtureInspirationsMap[selectedEpisodeId] ?? []).filter(
          (item) => item.id !== inspirationId,
        );
        setFixtureInspirationsMap((prev) => ({ ...prev, [selectedEpisodeId]: nextList }));
        setEpisodeInspirations(nextList);
        return;
      }
      await apiDeleteEpisodeInspiration(selectedProjectId, selectedEpisodeId, inspirationId);
      setEpisodeInspirations((prev) => prev.filter((item) => item.id !== inspirationId));
    },
    [fixtureInspirationsMap, isFixture, selectedEpisodeId, selectedProjectId],
  );

  const runVoiceTest = useCallback(
    async (input: GenerateVoiceTestPayload): Promise<VoiceTestResponse> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        throw new Error("Aucun épisode sélectionné.");
      }
      if (isFixture) {
        const res: VoiceTestResponse = {
          generated: true,
          project_id: selectedProjectId,
          episode_id: selectedEpisodeId,
          speaker: input.speaker,
          voice: input.voice || "Charon",
          model: "gemini-3.8-flash-tts",
          sample_rate_hz: 48000,
          duration_sec: 2.4,
          version: (lastVoiceTest?.version ?? 0) + 1,
          total_versions: (lastVoiceTest?.total_versions ?? 0) + 1,
          sha256: "fixture-voice-sha",
          rel_path: `03_ASSETS_AUDIO/voice_tests/TEST_tts_${input.speaker}.wav`,
          media_url: "",
          version_rel_path: `_versions/voice_tests/${input.speaker}/v001.wav`,
          mock_ai: true,
        };
        setLastVoiceTest(res);
        return res;
      }

      const res = await apiGenerateVoiceTest(selectedProjectId, selectedEpisodeId, input);
      setLastVoiceTest(res);
      return res;
    },
    [isFixture, lastVoiceTest?.total_versions, lastVoiceTest?.version, selectedEpisodeId, selectedProjectId],
  );

  const toggleProjectArchived = useCallback(
    async (projectId: string, archived: boolean): Promise<void> => {
      if (isFixture) {
        setProjectsData((prev) =>
          prev
            ? {
                ...prev,
                projects: prev.projects.map((p) =>
                  p.project_id === projectId
                    ? {
                        ...p,
                        archived,
                        status: archived ? "Archivé" : p.is_draft ? "En préparation" : "Prêt pour la production",
                      }
                    : p,
                ),
              }
            : prev,
        );
        return;
      }

      await apiSetProjectArchived(projectId, archived);
      const freshProjects = await fetchProjects();
      setProjectsData(freshProjects);
    },
    [isFixture],
  );

  const triggerSyncBibleMirror = useCallback(
    async (projectId: string): Promise<Job | null> => {
      if (isFixture) {
        const job: Job = {
          job_id: `job_mirror_${Date.now()}`,
          action: "sync_bible_mirror",
          status: "SUCCEEDED",
          resumable: false,
          cancellable: false,
          exit_code: 0,
          created_at: new Date().toISOString(),
          started_at: new Date().toISOString(),
          finished_at: new Date().toISOString(),
          lines: ["Miroir Drive de la Bible synchronisé avec succès."],
          next_line: 1,
          result: { project_id: projectId, mirror_sync_status: "SYNCED" },
          error: null,
          metadata: { project_id: projectId },
        };
        setJobsData((prev) => ({ jobs: [job, ...prev.jobs] }));
        setBible((prev) =>
          prev && prev.project_id === projectId
            ? {
                ...prev,
                mirror_sync: {
                  ...prev.mirror_sync,
                  status: "SYNCED",
                  missing_in_mirror: [],
                  extra_in_mirror: [],
                  modified_files: [],
                  checked_at: new Date().toISOString(),
                },
              }
            : prev,
        );
        setPreflight((prev) => (prev ? { ...prev, bible_mirror_sync_ok: true } : prev));
        return job;
      }

      if (connectionState !== "connected_pc") {
        return null;
      }
      const job = await apiSyncBibleMirror(projectId);
      const freshJobs = await fetchJobs();
      setJobsData(freshJobs);
      return job;
    },
    [connectionState, isFixture],
  );

  const triggerExportDriveSnapshot = useCallback(async (): Promise<SnapshotExportNotice | null> => {
    if (isFixture) {
      const notice: SnapshotExportNotice = {
        generated_at: new Date().toISOString(),
        project_count: (projectsData?.projects ?? []).filter((p) => !p.is_draft).length,
        episode_count: episodesData?.episodes.length ?? 0,
      };
      setLastSnapshotExport(notice);
      setDriveSnapshotAt(notice.generated_at);
      return notice;
    }

    if (connectionState !== "connected_pc") {
      return null;
    }
    const res = await apiExportDriveSnapshot();
    const notice: SnapshotExportNotice = {
      generated_at: res.generated_at,
      project_count: res.project_count,
      episode_count: res.episode_count,
    };
    setLastSnapshotExport(notice);
    setDriveSnapshotAt(res.generated_at);
    return notice;
  }, [connectionState, episodesData?.episodes.length, isFixture, projectsData?.projects]);

  const dismissValidatedDraftBanner = useCallback(() => {
    setValidatedDraftBanner(null);
  }, []);

  // --- J3b Actions (Montage, Formes d'onde, SFX & Musique) ---

  const syncFixtureSceneCounts = useCallback(
    (plans: EpisodePlan[], existingScenes: EpisodeScene[]): EpisodeScene[] => {
      const sceneMap = new Map<string, EpisodeScene>();
      for (const sc of existingScenes) {
        sceneMap.set(sc.scene_id, {
          ...sc,
          clip_count: 0,
          active_clip_count: 0,
          discarded_clip_count: 0,
          clip_ids: [],
        });
      }
      for (const plan of plans) {
        let sc = sceneMap.get(plan.scene_id);
        if (!sc) {
          sc = {
            scene_id: plan.scene_id,
            acte: plan.acte,
            titre: `Scène ${plan.acte}`,
            atmosphere: "",
            decor_id: null,
            clip_count: 0,
            active_clip_count: 0,
            discarded_clip_count: 0,
            clip_ids: [],
          };
          sceneMap.set(plan.scene_id, sc);
        }
        sc.clip_count = (sc.clip_count ?? 0) + 1;
        if (plan.is_cut) {
          sc.discarded_clip_count = (sc.discarded_clip_count ?? 0) + 1;
        } else {
          sc.active_clip_count = (sc.active_clip_count ?? 0) + 1;
        }
        sc.clip_ids = [...(sc.clip_ids ?? []), plan.plan_id];
      }
      return Array.from(sceneMap.values());
    },
    [],
  );

  const commitFixtureDetail = useCallback(
    (epId: string, nextDetail: EpisodeDetailResponse) => {
      const normalizedPlans = nextDetail.plans.map((p, idx) => ({
        ...p,
        index_1based: idx + 1,
      }));
      const syncedScenes = syncFixtureSceneCounts(normalizedPlans, nextDetail.scenes);
      const readiness = computeVideoReadiness(normalizedPlans);
      const missingLipsyncIds = normalizedPlans
        .filter((p) => !p.is_cut && p.lipsync_required && !p.has_lipsync)
        .map((p) => p.plan_id);
      const staleLipsyncIds = normalizedPlans
        .filter((p) => !p.is_cut && p.lipsync_required && p.has_lipsync && p.stale_lipsync)
        .map((p) => p.plan_id);
      const updated: EpisodeDetailResponse = {
        ...nextDetail,
        plans: normalizedPlans,
        discarded_clips: normalizedPlans.filter((p) => p.is_cut),
        scenes: syncedScenes,
        video_readiness: readiness,
        missing_lipsync_plan_ids: missingLipsyncIds,
        stale_lipsync_plan_ids: staleLipsyncIds,
        can_assemble_final: readiness.ready_for_assembly,
      };
      setFixtureDetailsMap((prev) => ({ ...prev, [epId]: updated }));
      if (epId === selectedEpisodeId) {
        setEpisodeDetail(updated);
      }
    },
    [selectedEpisodeId, syncFixtureSceneCounts],
  );

  const refreshDetailFromPc = useCallback(async () => {
    if (!selectedProjectId || !selectedEpisodeId) {
      return;
    }
    const [fresh, freshFilm, freshClosure, freshVariants] = await Promise.all([
      fetchEpisodeDetail(selectedProjectId, selectedEpisodeId),
      apiFetchEpisodeFilmState(selectedProjectId, selectedEpisodeId).catch(() => null),
      apiFetchEpisodeClosureState(selectedProjectId, selectedEpisodeId).catch(() => null),
      apiListEpisodeReferenceVariants(selectedProjectId, selectedEpisodeId).catch(() => null),
    ]);
    setEpisodeDetail(fresh);
    if (freshFilm) {
      setFilmState(freshFilm);
    }
    if (freshClosure) {
      setClosureState(freshClosure);
    }
    if (freshVariants) {
      setEpisodeReferenceVariants(freshVariants.variants);
    }
  }, [selectedEpisodeId, selectedProjectId]);

  const cancelActiveJob = useCallback(
    async (jobId: string) => {
      if (isFixture) {
        const pendingTimer = fixtureJobTimersRef.current.get(jobId);
        if (pendingTimer) {
          clearTimeout(pendingTimer);
          fixtureJobTimersRef.current.delete(jobId);
        }
        setJobsData((prev) => ({
          jobs: prev.jobs.map((job) =>
            job.job_id === jobId
              ? {
                  ...job,
                  status: "CANCELLED",
                  cancellable: false,
                  resumable: true,
                  finished_at: new Date().toISOString(),
                  lines: [...job.lines, "Annulation demandée par l'utilisateur."],
                }
              : job,
          ),
        }));
        return;
      }
      if (connectionState !== "connected_pc") {
        return;
      }
      await apiCancelJob(jobId);
      const fresh = await fetchJobs();
      setJobsData(fresh);
      void refreshDetailFromPc();
    },
    [connectionState, isFixture, refreshDetailFromPc],
  );

  const activeJobsKey = jobsData.jobs
    .filter((j) => j.status === "QUEUED" || j.status === "RUNNING")
    .map((j) => j.job_id)
    .join(",");

  useEffect(() => {
    if (isFixture || connectionState !== "connected_pc" || !activeJobsKey) {
      return;
    }
    const watchedActions = new Set([
      "ken_burns_2d",
      "lipsync_local",
      "render_preview",
      "render_final",
      "scene_keyframes_batch",
      "generate_missing_voices",
    ]);
    const interval = setInterval(() => {
      void fetchJobs()
        .then((fresh) => {
          setJobsData((prev) => {
            const freshById = new Map(fresh.jobs.map((j) => [j.job_id, j]));
            const finishedWatchedJob = prev.jobs.some((j) => {
              if (
                (j.status !== "QUEUED" && j.status !== "RUNNING") ||
                !watchedActions.has(j.action)
              ) {
                return false;
              }
              const next = freshById.get(j.job_id);
              return !next || (next.status !== "QUEUED" && next.status !== "RUNNING");
            });
            if (finishedWatchedJob) {
              void refreshDetailFromPc();
            }
            return fresh;
          });
        })
        .catch(() => {});
    }, 1000);
    return () => clearInterval(interval);
  }, [activeJobsKey, connectionState, isFixture, refreshDetailFromPc]);

  useEffect(() => {
    const prevStatuses = prevJobStatusesRef.current;
    const seenFailed = seenFailedJobIdsRef.current;
    const tracked = trackedSessionJobIdsRef.current;
    let newlyFailed: Job | null = null;

    for (const job of jobsData.jobs) {
      if (job.status === "RUNNING" || job.status === "QUEUED") {
        tracked.add(job.job_id);
      }
      const prevStatus = prevStatuses.get(job.job_id);
      if (job.status === "FAILED" && prevStatus !== "FAILED" && !seenFailed.has(job.job_id)) {
        seenFailed.add(job.job_id);
        const isCurrentSessionFailure = shouldSurfaceFailedJob(job, {
          prevStatus,
          wasTrackedInSession: tracked.has(job.job_id),
          sessionOpenedAtMs: sessionOpenedAtMsRef.current,
        });
        if (isCurrentSessionFailure && !newlyFailed) {
          newlyFailed = job;
        }
      }
    }

    const nextMap = new Map<string, Job["status"]>();
    for (const job of jobsData.jobs) {
      nextMap.set(job.job_id, job.status);
    }
    prevJobStatusesRef.current = nextMap;

    if (newlyFailed) {
      const rawPlanId = newlyFailed.metadata?.plan_id;
      const rawClipCode = newlyFailed.metadata?.clip_code;
      const rawErr =
        newlyFailed.error ??
        newlyFailed.lines[newlyFailed.lines.length - 1] ??
        null;
      setLastFailedJobAlert({
        jobId: newlyFailed.job_id,
        action: newlyFailed.action,
        planId: typeof rawPlanId === "string" && rawPlanId.trim() ? rawPlanId : null,
        clipCode: typeof rawClipCode === "string" && rawClipCode.trim() ? rawClipCode : null,
        message: sanitizeJobErrorForDisplay(rawErr, newlyFailed.action),
        finishedAtMs: getJobTimestampMs(newlyFailed),
      });
    } else {
      setLastFailedJobAlert((prev) =>
        shouldClearFailedJobAlert(prev, jobsData.jobs) ? null : prev,
      );
    }
  }, [jobsData.jobs]);

  useEffect(() => {
    const latestSuccessMs = getLatestRenderSuccessMs([], filmState);
    if (latestSuccessMs === null) {
      return;
    }
    setLastFailedJobAlert((prev) => {
      if (!prev || !isRenderJobAction(prev.action)) {
        return prev;
      }
      if (prev.finishedAtMs != null && latestSuccessMs >= prev.finishedAtMs) {
        return null;
      }
      return prev;
    });
  }, [filmState]);

  const dismissFailedJobAlert = useCallback(() => {
    setLastFailedJobAlert(null);
  }, []);

  const reportFixtureFailedJobAction = useCallback(
    (input: { action: string; error: string; plan_id?: string; clip_code?: string }) => {
      if (!isFixture) {
        return;
      }
      const now = new Date().toISOString();
      const jobId = `job_fixture_failed_${Date.now()}`;
      trackedSessionJobIdsRef.current.add(jobId);
      const failedJob: Job = {
        job_id: jobId,
        action: input.action,
        kind: input.action,
        status: "FAILED",
        resumable: false,
        cancellable: false,
        exit_code: 1,
        created_at: now,
        started_at: now,
        finished_at: now,
        lines: [input.error],
        next_line: 1,
        result: null,
        error: input.error,
        metadata: {
          project_id: selectedProjectId,
          episode_id: selectedEpisodeId,
          ...(input.plan_id ? { plan_id: input.plan_id } : {}),
          ...(input.clip_code ? { clip_code: input.clip_code } : {}),
        },
      };
      setJobsData((prev) => ({ jobs: [failedJob, ...prev.jobs] }));
    },
    [isFixture, selectedEpisodeId, selectedProjectId],
  );

  const createSceneAction = useCallback(
    async (payload: CreateScenePayload): Promise<void> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return;
        }
        const maxSceneNum = current.scenes.reduce((max, sc) => {
          const m = /^SC(\d+)$/i.exec(sc.scene_id);
          return m ? Math.max(max, Number(m[1])) : max;
        }, 0);
        const sceneId = (payload.scene_id || `SC${String(maxSceneNum + 1).padStart(2, "0")}`).toUpperCase();
        const acte = Number(sceneId.replace(/\D+/g, "")) || current.scenes.length + 1;
        const titre = (payload.titre || `Scène ${acte}`).trim();
        const atmosphere = (payload.atmosphere || "").trim();
        const newScene: EpisodeScene = {
          scene_id: sceneId,
          acte,
          titre,
          atmosphere,
          decor_id: payload.decor_id ?? null,
          clip_count: 0,
          active_clip_count: 0,
          discarded_clip_count: 0,
          clip_ids: [],
        };
        const nextPlans = [...current.plans];
        if (payload.create_initial_clip !== false) {
          const maxCodeNum = nextPlans.reduce((max, p) => {
            const m = /^C(\d+)/.exec(p.clip_code);
            return m ? Math.max(max, Number(m[1])) : max;
          }, 0);
          const clipCode = `C${String(maxCodeNum + 1).padStart(3, "0")}`;
          const planId = `${sceneId}_PL01`;
          const desc = (payload.initial_clip_description || `Plan d'ouverture — ${titre}`).trim();
          const kfUrl = createCinemaPlaceholderSvg(`${clipCode} · ${planId}`, sceneId, "#F59E0B");
          const initialPlan: EpisodePlan = {
            index_1based: nextPlans.length + 1,
            index_c: clipCode,
            clip_code: clipCode,
            plan_id: planId,
            scene_id: sceneId,
            acte,
            statut_sync: "CALIBRE_MOTS",
            is_cut: false,
            niveau_fabrication: "ANIMATION_FLOW",
            cadrage_lip_sync: "MUET",
            face_side: "center",
            audio_natif_volume: 0,
            has_audio: false,
            duree_estimee_sec: 4,
            duree_cible_sec: 4,
            duree_rush_reelle_sec: null,
            duree_audio_reelle_sec: 0,
            duree_audio_sec: 0,
            palier_flow_sec: 4,
            description_visuelle: desc,
            description_fr: desc,
            personnages_presents: [],
            variantes_personnages: [],
            variantes_etat_ids: [],
            entrees_en_cours_de_plan: [],
            personnage: null,
            decor_id: payload.decor_id ?? null,
            flow_extra_reference_ids: [],
            flow_extra_inspiration_ids: [],
            dialogue: "",
            emotion_vocale: null,
            voix_off: null,
            dialogues: [],
            voice_fit: computeFixtureVoiceFit({
              niveau_fabrication: "ANIMATION_FLOW",
              duree_cible_sec: 4,
              duree_audio_reelle_sec: 0,
            }),
            has_keyframe: true,
            keyframe_rel_path: `02_KEYFRAMES/${planId}_keyframe.png`,
            keyframe_media_url: kfUrl,
            has_flow_rush: false,
            flow_rush_rel_path: null,
            flow_rush_media_url: null,
            video_source_url: null,
            stale_rush: false,
            stale_lipsync: false,
            lipsync_required: false,
            has_lipsync: false,
            lipsync_rel_path: null,
            lipsync_media_url: null,
            lipsync_url: null,
            has_before_after: false,
            lipsync_qc_png_rel_path: null,
            lipsync_qc_verdict: null,
            audio_rel_paths: [],
            sfx_rel_path: null,
            versions: {
              keyframe: {
                active_version: 1,
                active_index: 0,
                total_versions: 1,
                sha256: `fixture-kf-${planId}`,
                versions: [
                  {
                    version: 1,
                    label: "Essai 1",
                    filename: `v001_${planId}.png`,
                    rel_path: `_versions/keyframes/${planId}/v001.png`,
                    sha256: `fixture-kf-${planId}`,
                    size_bytes: 3200,
                    created_at: new Date().toISOString(),
                    metadata: { mock_ai: true },
                    media_url: kfUrl,
                  },
                ],
              },
              voice: { active_version: 0, active_index: 0, total_versions: 0, versions: [] },
              rush: { active_version: 0, active_index: 0, total_versions: 0, versions: [] },
              lipsync: { active_version: 0, active_index: 0, total_versions: 0, versions: [] },
            },
          };
          nextPlans.push(initialPlan);
        }
        commitFixtureDetail(selectedEpisodeId, {
          ...current,
          scenes: [...current.scenes, newScene],
          plans: nextPlans,
        });
        return;
      }
      await apiCreateScene(selectedProjectId, selectedEpisodeId, payload);
      await refreshDetailFromPc();
    },
    [commitFixtureDetail, episodeDetail, fixtureDetailsMap, isFixture, refreshDetailFromPc, selectedEpisodeId, selectedProjectId],
  );

  const updateSceneAction = useCallback(
    async (sceneId: string, payload: UpdateScenePayload): Promise<void> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return;
        }
        const nextScenes = current.scenes.map((sc) =>
          sc.scene_id === sceneId
            ? {
                ...sc,
                titre: payload.titre !== undefined ? payload.titre : sc.titre,
                atmosphere: payload.atmosphere !== undefined ? payload.atmosphere : sc.atmosphere,
                decor_id: payload.decor_id !== undefined ? payload.decor_id : sc.decor_id,
              }
            : sc,
        );
        commitFixtureDetail(selectedEpisodeId, { ...current, scenes: nextScenes });
        return;
      }
      await apiUpdateScene(selectedProjectId, selectedEpisodeId, sceneId, payload);
      await refreshDetailFromPc();
    },
    [commitFixtureDetail, episodeDetail, fixtureDetailsMap, isFixture, refreshDetailFromPc, selectedEpisodeId, selectedProjectId],
  );

  const createClipAction = useCallback(
    async (payload: CreateClipPayload): Promise<string | null> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return null;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return null;
        }
        const plans = [...current.plans];
        const existingCodes = new Set(plans.map((p) => p.clip_code));
        const existingIds = new Set(plans.map((p) => p.plan_id));
        const afterRef = (payload.after_clip_code || payload.after_clip_id || "").trim();
        let insertIdx = plans.length;
        let clipCode = "";
        let sceneId = (payload.scene_id || "SC01").toUpperCase();
        let planId = "";

        if (afterRef) {
          const targetIdx = plans.findIndex(
            (p) => p.clip_code === afterRef || p.plan_id === afterRef,
          );
          if (targetIdx >= 0) {
            const targetPlan = plans[targetIdx]!;
            insertIdx = targetIdx + 1;
            sceneId = payload.scene_id?.toUpperCase() || targetPlan.scene_id;
            const matchCode = /^(C\d+)/.exec(targetPlan.clip_code);
            const baseCode = matchCode ? matchCode[1]! : targetPlan.clip_code;
            for (const ch of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") {
              const cand = `${baseCode}${ch}`;
              if (!existingCodes.has(cand)) {
                clipCode = cand;
                break;
              }
            }
            const matchPid = /^([A-Z0-9]+_PL\d+)/i.exec(targetPlan.plan_id);
            const basePid = matchPid ? matchPid[1]! : `${sceneId}_PL01`;
            for (const ch of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") {
              const cand = `${basePid}${ch}`;
              if (!existingIds.has(cand)) {
                planId = cand;
                break;
              }
            }
          }
        }
        if (!clipCode) {
          const maxNum = plans.reduce((max, p) => {
            const m = /^C(\d+)/.exec(p.clip_code);
            return m ? Math.max(max, Number(m[1])) : max;
          }, 0);
          clipCode = `C${String(maxNum + 1).padStart(3, "0")}`;
        }
        if (!planId) {
          let nextPl = plans.filter((p) => p.scene_id === sceneId).length + 1;
          while (existingIds.has(`${sceneId}_PL${String(nextPl).padStart(2, "0")}`)) {
            nextPl += 1;
          }
          planId = `${sceneId}_PL${String(nextPl).padStart(2, "0")}`;
        }

        const niveau = payload.niveau_fabrication ?? "ANIMATION_FLOW";
        const dur = payload.duree_cible_sec ?? 4;
        const desc = (payload.description_fr || `Nouveau clip ${clipCode}`).trim();
        const dialogue = (payload.dialogue || "").trim();
        const acte = Number(sceneId.replace(/\D+/g, "")) || 1;
        const kfUrl = createCinemaPlaceholderSvg(`${clipCode} · ${planId}`, sceneId, "#F59E0B");
        const voiceFit = computeFixtureVoiceFit({
          niveau_fabrication: niveau,
          duree_cible_sec: niveau === "KEN_BURNS_2D" ? null : dur,
          duree_estimee_sec: dur,
          dialogue,
        });

        const newPlan: EpisodePlan = {
          index_1based: insertIdx + 1,
          index_c: clipCode,
          clip_code: clipCode,
          plan_id: planId,
          scene_id: sceneId,
          acte,
          statut_sync: "CALIBRE_MOTS",
          is_cut: false,
          niveau_fabrication: niveau,
          cadrage_lip_sync: payload.cadrage_lip_sync ?? (dialogue ? "FACE_CAM_LIPSYNC" : "MUET"),
          face_side: "center",
          audio_natif_volume: 0,
          has_audio: false,
          duree_estimee_sec: dur,
          duree_cible_sec: niveau === "KEN_BURNS_2D" ? null : dur,
          duree_rush_reelle_sec: null,
          duree_audio_reelle_sec: dialogue ? voiceFit.voice_duration_sec : 0,
          duree_audio_sec: dialogue ? voiceFit.voice_duration_sec : 0,
          palier_flow_sec: niveau === "KEN_BURNS_2D" ? null : Math.round(dur),
          description_visuelle: desc,
          description_fr: desc,
          personnages_presents: payload.personnage ? [payload.personnage] : [],
          variantes_personnages: [],
          variantes_etat_ids: [],
          entrees_en_cours_de_plan: [],
          personnage: payload.personnage ?? null,
          decor_id: null,
          flow_extra_reference_ids: [],
          flow_extra_inspiration_ids: [],
          dialogue,
          emotion_vocale: null,
          voix_off: null,
          dialogues: dialogue
            ? [
                {
                  ordre: 1,
                  locuteur: payload.personnage || "Narrateur",
                  replique: dialogue,
                  duree_reelle_sec: voiceFit.voice_duration_sec,
                },
              ]
            : [],
          voice_fit: voiceFit,
          has_keyframe: true,
          keyframe_rel_path: `02_KEYFRAMES/${planId}_keyframe.png`,
          keyframe_media_url: kfUrl,
          has_flow_rush: false,
          flow_rush_rel_path: null,
          flow_rush_media_url: null,
          video_source_url: null,
          stale_rush: false,
          stale_lipsync: false,
          lipsync_required: niveau === "LIPSYNC_LOCAL" || Boolean(dialogue),
          has_lipsync: false,
          lipsync_rel_path: null,
          lipsync_media_url: null,
          lipsync_url: null,
          has_before_after: false,
          lipsync_qc_png_rel_path: null,
          lipsync_qc_verdict: null,
          audio_rel_paths: [],
          sfx_rel_path: null,
          versions: {
            keyframe: {
              active_version: 1,
              active_index: 0,
              total_versions: 1,
              sha256: `fixture-kf-${planId}`,
              versions: [
                {
                  version: 1,
                  label: "Essai 1",
                  filename: `v001_${planId}.png`,
                  rel_path: `_versions/keyframes/${planId}/v001.png`,
                  sha256: `fixture-kf-${planId}`,
                  size_bytes: 3200,
                  created_at: new Date().toISOString(),
                  metadata: { mock_ai: true },
                  media_url: kfUrl,
                },
              ],
            },
            voice: { active_version: 0, active_index: 0, total_versions: 0, versions: [] },
            rush: { active_version: 0, active_index: 0, total_versions: 0, versions: [] },
            lipsync: { active_version: 0, active_index: 0, total_versions: 0, versions: [] },
          },
        };
        plans.splice(insertIdx, 0, newPlan);
        commitFixtureDetail(selectedEpisodeId, { ...current, plans });
        return planId;
      }
      const res = await apiCreateClip(selectedProjectId, selectedEpisodeId, payload);
      await refreshDetailFromPc();
      return res.plan_id;
    },
    [commitFixtureDetail, episodeDetail, fixtureDetailsMap, isFixture, refreshDetailFromPc, selectedEpisodeId, selectedProjectId],
  );

  const updateClipAction = useCallback(
    async (clipId: string, payload: UpdateClipPayload): Promise<void> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return;
        }
        const nextPlans = current.plans.map((p) => {
          if (p.plan_id !== clipId && p.clip_code !== clipId) {
            return p;
          }
          const nextNiveau = payload.niveau_fabrication ?? p.niveau_fabrication;
          let nextDurCible: number | null = p.duree_cible_sec ?? p.duree_estimee_sec;
          let nextDurEst = p.duree_estimee_sec;
          let nextPalier = p.palier_flow_sec;
          if ("duree_cible_sec" in payload) {
            if (payload.duree_cible_sec === "auto" || payload.duree_cible_sec === null) {
              nextDurCible = null;
              nextPalier = null;
            } else if (typeof payload.duree_cible_sec === "number") {
              nextDurCible = payload.duree_cible_sec;
              nextDurEst = payload.duree_cible_sec;
              nextPalier = nextNiveau === "KEN_BURNS_2D" ? null : Math.round(payload.duree_cible_sec);
            }
          }
          const nextDesc =
            payload.description_fr !== undefined ? payload.description_fr : p.description_visuelle;
          const nextDialogue = payload.dialogue !== undefined ? payload.dialogue : p.dialogue;
          const nextPerso = payload.personnage !== undefined ? payload.personnage : p.personnage;
          const nextEmo = payload.emotion_vocale !== undefined ? payload.emotion_vocale : p.emotion_vocale;
          const nextDialogues =
            payload.dialogue !== undefined
              ? nextDialogue.trim()
                ? [
                    {
                      ordre: 1,
                      locuteur: nextPerso || p.dialogues[0]?.locuteur || "Narrateur",
                      replique: nextDialogue,
                      emotion: nextEmo ?? null,
                      duree_reelle_sec: p.duree_audio_reelle_sec,
                    },
                  ]
                : []
              : p.dialogues;
          const nextFaceSide = payload.face_side !== undefined ? payload.face_side : p.face_side;
          const nextVol =
            payload.audio_natif_volume !== undefined
              ? payload.audio_natif_volume
              : p.audio_natif_volume;
          const nextSpoken = isPlanSpoken({
            dialogue: nextDialogue,
            voix_off: payload.voix_off !== undefined ? payload.voix_off : p.voix_off,
            dialogues: nextDialogues,
          });
          if (payload.audio_natif_volume !== undefined && payload.audio_natif_volume > 0 && nextSpoken) {
            throw new CompanionHttpError(
              400,
              "Le son d'origine de la vidéo est désactivé sur les plans parlés pour préserver la netteté de la voix.",
              "validation_error",
            );
          }
          const nextTrimStart =
            "trim_start_sec" in payload ? (payload.trim_start_sec ?? null) : (p.trim_start_sec ?? null);
          const nextTrimEnd =
            "trim_end_sec" in payload ? (payload.trim_end_sec ?? null) : (p.trim_end_sec ?? null);
          const prevVoiceOffset = Math.round((p.voice_offset_sec ?? 0) * 100) / 100;
          const nextVoiceOffset =
            payload.voice_offset_sec !== undefined
              ? Math.round(Math.min(30, Math.max(0, payload.voice_offset_sec)) * 100) / 100
              : prevVoiceOffset;
          const voiceOffsetChanged =
            payload.voice_offset_sec !== undefined && Math.abs(nextVoiceOffset - prevVoiceOffset) > 1e-6;
          const nextStaleLipsync =
            voiceOffsetChanged && p.has_lipsync ? true : p.stale_lipsync;
          const nextVoiceFit = computeFixtureVoiceFit({
            niveau_fabrication: nextNiveau,
            duree_rush_reelle_sec: p.duree_rush_reelle_sec,
            duree_cible_sec: nextDurCible,
            palier_flow_sec: nextPalier,
            duree_estimee_sec: nextDurEst,
            duree_audio_reelle_sec: payload.dialogue !== undefined ? undefined : p.duree_audio_reelle_sec,
            dialogue: nextDialogue,
            voix_off: payload.voix_off !== undefined ? payload.voix_off : p.voix_off,
            dialogues: nextDialogues,
          });
          const nextLipsyncRequired = Boolean(
            !p.is_cut &&
              (nextNiveau === "LIPSYNC_LOCAL" ||
                (p.cadrage_lip_sync === "FACE_CAM_LIPSYNC" && nextDialogues.length > 0)),
          );
          const nextOverride =
            "fabrication_override" in payload
              ? (payload.fabrication_override ?? null)
              : (p.fabrication_override ?? null);
          const nextEffectiveMode: DefaultFabricationMode =
            nextOverride ??
            current.default_fabrication_mode ??
            current.project_default_fabrication_mode ??
            "ANIMATION_FLOW";
          return {
            ...p,
            niveau_fabrication: nextNiveau,
            fabrication_override: nextOverride,
            effective_fabrication_mode: nextEffectiveMode,
            lipsync_required: nextLipsyncRequired,
            duree_cible_sec: nextDurCible,
            duree_estimee_sec: nextDurEst,
            palier_flow_sec: nextPalier,
            description_visuelle: nextDesc,
            description_fr: nextDesc,
            prompt_image_en:
              payload.prompt_image_en !== undefined ? payload.prompt_image_en : p.prompt_image_en,
            prompt_video_en:
              payload.prompt_video_en !== undefined ? payload.prompt_video_en : p.prompt_video_en,
            personnage: nextPerso,
            variantes_personnages:
              payload.variantes_personnages !== undefined
                ? payload.variantes_personnages
                : (p.variantes_personnages ?? []),
            flow_extra_reference_ids:
              payload.flow_extra_reference_ids !== undefined
                ? payload.flow_extra_reference_ids
                : (p.flow_extra_reference_ids ?? []),
            flow_extra_inspiration_ids:
              payload.flow_extra_inspiration_ids !== undefined
                ? payload.flow_extra_inspiration_ids
                : (p.flow_extra_inspiration_ids ?? []),
            use_next_clip_end_frame:
              payload.use_next_clip_end_frame !== undefined
                ? payload.use_next_clip_end_frame
                : (p.use_next_clip_end_frame ?? false),
            dialogue: nextDialogue,
            emotion_vocale: nextEmo,
            dialogues: nextDialogues,
            face_side: nextFaceSide,
            audio_natif_volume: nextVol,
            trim_start_sec: nextTrimStart,
            trim_end_sec: nextTrimEnd,
            voice_offset_sec: nextVoiceOffset,
            camera_movement_id:
              "camera_movement_id" in payload
                ? (payload.camera_movement_id ?? null)
                : (p.camera_movement_id ?? null),
            raccord_scene_mode:
              "raccord_scene_mode" in payload
                ? (payload.raccord_scene_mode ?? null)
                : (p.raccord_scene_mode ?? null),
            include_keyframe_in_scene_prompt:
              "include_keyframe_in_scene_prompt" in payload
                ? Boolean(payload.include_keyframe_in_scene_prompt)
                : (p.include_keyframe_in_scene_prompt ?? false),
            stale_lipsync: nextStaleLipsync,
            voice_fit: nextVoiceFit,
          };
        });
        const nextStaleLipsyncIds = nextPlans
          .filter((p) => p.stale_lipsync)
          .map((p) => p.plan_id);
        commitFixtureDetail(selectedEpisodeId, {
          ...current,
          plans: nextPlans,
          stale_lipsync_plan_ids: nextStaleLipsyncIds,
        });
        return;
      }
      await apiUpdateClip(selectedProjectId, selectedEpisodeId, clipId, payload);
      await refreshDetailFromPc();
    },
    [commitFixtureDetail, episodeDetail, fixtureDetailsMap, isFixture, refreshDetailFromPc, selectedEpisodeId, selectedProjectId],
  );

  const discardClipAction = useCallback(
    async (clipId: string): Promise<void> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return;
        }
        const idx = current.plans.findIndex((p) => p.plan_id === clipId || p.clip_code === clipId);
        if (idx < 0) {
          return;
        }
        const targetPlan = current.plans[idx]!;
        fixtureDiscardedIndexRef.current.set(`${selectedEpisodeId}:${targetPlan.plan_id}`, idx);
        const nextPlans = current.plans.map((p, i) =>
          i === idx ? { ...p, is_cut: true, statut_sync: "COUPE" } : p,
        );
        commitFixtureDetail(selectedEpisodeId, { ...current, plans: nextPlans });
        return;
      }
      await apiDiscardClip(selectedProjectId, selectedEpisodeId, clipId);
      await refreshDetailFromPc();
    },
    [commitFixtureDetail, episodeDetail, fixtureDetailsMap, isFixture, refreshDetailFromPc, selectedEpisodeId, selectedProjectId],
  );

  const restoreClipAction = useCallback(
    async (clipId: string): Promise<void> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return;
        }
        const plans = [...current.plans];
        const idx = plans.findIndex((p) => p.plan_id === clipId || p.clip_code === clipId);
        if (idx < 0) {
          return;
        }
        const [restoredItem] = plans.splice(idx, 1);
        if (!restoredItem) {
          return;
        }
        const updatedItem: EpisodePlan = { ...restoredItem, is_cut: false, statut_sync: "OK" };
        const origIdx = fixtureDiscardedIndexRef.current.get(
          `${selectedEpisodeId}:${updatedItem.plan_id}`,
        );
        const targetIdx =
          typeof origIdx === "number" && origIdx >= 0 && origIdx <= plans.length ? origIdx : idx;
        plans.splice(targetIdx, 0, updatedItem);
        commitFixtureDetail(selectedEpisodeId, { ...current, plans });
        return;
      }
      await apiRestoreClip(selectedProjectId, selectedEpisodeId, clipId);
      await refreshDetailFromPc();
    },
    [commitFixtureDetail, episodeDetail, fixtureDetailsMap, isFixture, refreshDetailFromPc, selectedEpisodeId, selectedProjectId],
  );

  const regenerateKeyframeAction = useCallback(
    async (
      clipId: string,
      payload: {
        description_fr?: string;
        prompt_image_en?: string;
        compile_fr_en?: boolean;
        count?: 1 | 2 | 3;
      } = {},
    ): Promise<void> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return;
      }
      const requestedCount =
        typeof payload.count === "number" && payload.count >= 1 && payload.count <= 3
          ? Math.round(payload.count)
          : 1;
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return;
        }
        const nextPlans = current.plans.map((p) => {
          if (p.plan_id !== clipId && p.clip_code !== clipId) {
            return p;
          }
          const slot = p.versions?.keyframe ?? {
            active_version: 0,
            active_index: 0,
            total_versions: 0,
            versions: [],
          };
          const createdEntries = Array.from({ length: requestedCount }, (_, idx) => {
            const nextVer = slot.total_versions + idx + 1;
            const svgUrl = createCinemaPlaceholderSvg(
              `${p.clip_code} · Essai ${nextVer}`,
              payload.description_fr ?? p.scene_id,
              nextVer % 2 === 0 ? "#38BDF8" : "#F59E0B",
            );
            return {
              version: nextVer,
              label: `Essai ${nextVer}`,
              filename: `v00${nextVer}_${p.plan_id}.png`,
              rel_path: `_versions/keyframes/${p.plan_id}/v00${nextVer}.png`,
              sha256: `fixture-kf-${p.plan_id}-${nextVer}`,
              size_bytes: 3600,
              created_at: new Date().toISOString(),
              metadata:
                requestedCount > 1
                  ? { mock_ai: true, batch_index: idx + 1, batch_count: requestedCount }
                  : { mock_ai: true },
              media_url: svgUrl,
            };
          });
          const lastEntry = createdEntries[createdEntries.length - 1]!;
          const nextVersions = [...slot.versions, ...createdEntries];
          return {
            ...p,
            has_keyframe: true,
            keyframe_media_url: lastEntry.media_url,
            stale_rush: p.has_flow_rush ? true : p.stale_rush,
            versions: {
              ...p.versions,
              keyframe: {
                active_version: lastEntry.version,
                active_index: nextVersions.length - 1,
                total_versions: nextVersions.length,
                sha256: lastEntry.sha256,
                versions: nextVersions,
              },
              voice: p.versions?.voice ?? {
                active_version: 0,
                active_index: 0,
                total_versions: 0,
                versions: [],
              },
            },
          };
        });
        commitFixtureDetail(selectedEpisodeId, { ...current, plans: nextPlans });
        return;
      }
      await apiRegenerateKeyframe(selectedProjectId, selectedEpisodeId, clipId, payload);
      await refreshDetailFromPc();
    },
    [commitFixtureDetail, episodeDetail, fixtureDetailsMap, isFixture, refreshDetailFromPc, selectedEpisodeId, selectedProjectId],
  );

  const selectKeyframeVersionAction = useCallback(
    async (clipId: string, patch: { active_index?: number; active_version?: number }): Promise<void> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return;
        }
        const nextPlans = current.plans.map((p) => {
          if (p.plan_id !== clipId && p.clip_code !== clipId) {
            return p;
          }
          const slot = p.versions?.keyframe;
          if (!slot || slot.versions.length === 0) {
            return p;
          }
          let idx = slot.active_index;
          if (typeof patch.active_index === "number") {
            idx = Math.max(0, Math.min(patch.active_index, slot.versions.length - 1));
          } else if (typeof patch.active_version === "number") {
            const found = slot.versions.findIndex((v) => v.version === patch.active_version);
            if (found >= 0) {
              idx = found;
            }
          }
          const chosen = slot.versions[idx];
          return {
            ...p,
            keyframe_media_url: chosen?.media_url ?? p.keyframe_media_url,
            stale_rush: p.has_flow_rush ? true : p.stale_rush,
            versions: {
              ...p.versions,
              keyframe: {
                ...slot,
                active_index: idx,
                active_version: chosen?.version ?? slot.active_version,
                sha256: chosen?.sha256 ?? slot.sha256,
              },
              voice: p.versions?.voice ?? {
                active_version: 0,
                active_index: 0,
                total_versions: 0,
                versions: [],
              },
            },
          };
        });
        commitFixtureDetail(selectedEpisodeId, { ...current, plans: nextPlans });
        return;
      }
      await apiSelectKeyframeVersion(selectedProjectId, selectedEpisodeId, clipId, patch);
      await refreshDetailFromPc();
    },
    [commitFixtureDetail, episodeDetail, fixtureDetailsMap, isFixture, refreshDetailFromPc, selectedEpisodeId, selectedProjectId],
  );

  const generateClipKeyframeUnifiedAction = useCallback(
    async (
      clipId: string,
      payload: UnifiedKeyframeGeneratePayload,
    ): Promise<UnifiedKeyframeGenerateResponse | null> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return null;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return null;
        }
        const targetPlan = current.plans.find((p) => p.plan_id === clipId || p.clip_code === clipId);
        if (!targetPlan) {
          return null;
        }
        const requestedCount =
          payload.mode === "retouch_current"
            ? 1
            : typeof payload.count === "number" && payload.count >= 1 && payload.count <= 3
              ? Math.round(payload.count)
              : 1;
        const slot = targetPlan.versions?.keyframe ?? {
          active_version: 0,
          active_index: 0,
          total_versions: 0,
          versions: [],
        };
        const createdEntries = Array.from({ length: requestedCount }, (_, idx) => {
          const nextVer = slot.total_versions + idx + 1;
          const imgUrl = createFixtureImageBlobUrl(
            `kf-${targetPlan.plan_id}-v${nextVer}`,
            `${targetPlan.clip_code} · Prise ${nextVer}`,
            payload.prompt_fr || targetPlan.description_visuelle,
            nextVer % 2 === 0 ? "#38BDF8" : "#F59E0B",
          );
          return {
            version: nextVer,
            version_id: `v${nextVer}`,
            label: payload.mode === "retouch_current" ? `Retouche ${nextVer}` : `Essai ${nextVer}`,
            filename: `v00${nextVer}_${targetPlan.plan_id}.png`,
            rel_path: `_versions/keyframes/${targetPlan.plan_id}/v00${nextVer}.png`,
            sha256: `fixture-kf-${targetPlan.plan_id}-${nextVer}`,
            size_bytes: 3800,
            created_at: new Date().toISOString(),
            metadata: { mode: payload.mode, mock_ai: true },
            media_url: imgUrl,
            is_validated: false,
          };
        });
        const lastEntry = createdEntries[createdEntries.length - 1]!;
        const alreadyValidated = Boolean(
          targetPlan.keyframe_validated && targetPlan.validated_keyframe_version_id,
        );
        const nextVersions = [...slot.versions, ...createdEntries];
        const nextSlot = {
          active_version: lastEntry.version,
          active_index: nextVersions.length - 1,
          total_versions: nextVersions.length,
          sha256: lastEntry.sha256,
          validated: alreadyValidated,
          validated_version_id: alreadyValidated
            ? targetPlan.validated_keyframe_version_id ?? null
            : null,
          versions: nextVersions,
        };
        const nextPlans = current.plans.map((p) =>
          p.plan_id === targetPlan.plan_id
            ? {
                ...p,
                has_keyframe: true,
                keyframe_media_url: alreadyValidated ? p.keyframe_media_url : lastEntry.media_url,
                keyframe_validated: alreadyValidated,
                validated_keyframe_version_id: alreadyValidated
                  ? p.validated_keyframe_version_id ?? null
                  : null,
                active_keyframe_version_id: lastEntry.version_id,
                active_keyframe_index: nextSlot.active_index,
                stale_rush: p.has_flow_rush ? true : p.stale_rush,
                versions: {
                  ...p.versions,
                  keyframe: nextSlot,
                  voice: p.versions?.voice ?? {
                    active_version: 0,
                    active_index: 0,
                    total_versions: 0,
                    versions: [],
                  },
                },
              }
            : p,
        );
        commitFixtureDetail(selectedEpisodeId, { ...current, plans: nextPlans });
        const usedInputs: UsedKeyframeInput[] = [];
        if (payload.mode === "retouch_current" && targetPlan.has_keyframe) {
          usedInputs.push({
            index: 1,
            kind: "keyframe_courante",
            id: targetPlan.clip_code,
            label: "Image clé actuelle",
            media_url: targetPlan.keyframe_media_url,
          });
        }
        const cleanLabel = (raw: string) =>
          raw
            .replace(/^REF_(PERSO|DECOR|AUTRE)_/i, "")
            .replace(/__/g, " — ")
            .replace(/_/g, " ")
            .trim();
        for (const vid of payload.variant_ids ?? []) {
          usedInputs.push({ index: usedInputs.length + 1, kind: "variante", id: vid, label: cleanLabel(vid), media_url: null });
        }
        for (const rid of payload.reference_ids ?? []) {
          usedInputs.push({ index: usedInputs.length + 1, kind: "reference", id: rid, label: cleanLabel(rid), media_url: null });
        }
        for (const kid of payload.keyframe_clip_ids ?? []) {
          usedInputs.push({ index: usedInputs.length + 1, kind: "keyframe_scene", id: kid, label: `Image clé ${kid}`, media_url: null });
        }
        for (const iid of payload.inspiration_ids ?? []) {
          usedInputs.push({ index: usedInputs.length + 1, kind: "inspiration", id: iid, label: iid, media_url: null });
        }
        return {
          generated: payload.mode === "from_scratch",
          retouched: payload.mode === "retouch_current",
          mode: payload.mode,
          count: requestedCount,
          generated_versions: createdEntries.map((e) => e.version),
          project_id: selectedProjectId,
          episode_id: selectedEpisodeId,
          plan_id: targetPlan.plan_id,
          clip_code: targetPlan.clip_code,
          prompt_image_en: payload.prompt_image_en || payload.prompt_fr || targetPlan.description_visuelle,
          keyframe_rel_path: targetPlan.keyframe_rel_path ?? `02_ASSETS_VISUELS/02b_KEYFRAMES/${targetPlan.plan_id}_keyframe.png`,
          keyframe_media_url: lastEntry.media_url,
          used_inputs: usedInputs,
          used_inputs_count: usedInputs.length,
          max_inputs: 8,
          stale_rush: targetPlan.has_flow_rush,
          version: lastEntry.version,
          active_keyframe_version_id: lastEntry.version,
          active_keyframe_index: nextSlot.active_index,
          sha256: lastEntry.sha256,
          versions: nextSlot,
        };
      }
      const res = await apiGenerateClipKeyframeUnified(
        selectedProjectId,
        selectedEpisodeId,
        clipId,
        payload,
      );
      await refreshDetailFromPc();
      return res;
    },
    [commitFixtureDetail, episodeDetail, fixtureDetailsMap, isFixture, refreshDetailFromPc, selectedEpisodeId, selectedProjectId],
  );

  const selectClipActiveKeyframeAction = useCallback(
    async (clipId: string, versionIndex: number): Promise<SelectKeyframeVersionResponse | null> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return null;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return null;
        }
        let chosenResult: SelectKeyframeVersionResponse | null = null;
        const nextPlans = current.plans.map((p) => {
          if (p.plan_id !== clipId && p.clip_code !== clipId) {
            return p;
          }
          const slot = p.versions?.keyframe;
          if (!slot || slot.versions.length === 0) {
            return p;
          }
          const idx = Math.max(0, Math.min(versionIndex, slot.versions.length - 1));
          const chosen = slot.versions[idx]!;
          const nextSlot = {
            ...slot,
            active_index: idx,
            active_version: chosen.version,
            sha256: chosen.sha256,
          };
          chosenResult = {
            updated: true,
            project_id: selectedProjectId,
            episode_id: selectedEpisodeId,
            plan_id: p.plan_id,
            clip_code: p.clip_code,
            keyframe_rel_path: p.keyframe_rel_path ?? `02_ASSETS_VISUELS/02b_KEYFRAMES/${p.plan_id}_keyframe.png`,
            keyframe_media_url: chosen.media_url ?? p.keyframe_media_url ?? "",
            active_keyframe_version_id: chosen.version,
            active_keyframe_index: idx,
            stale_rush: p.has_flow_rush ? true : p.stale_rush,
            versions: nextSlot,
          };
          return {
            ...p,
            keyframe_media_url: chosen.media_url ?? p.keyframe_media_url,
            active_keyframe_version_id: chosen.version,
            active_keyframe_index: idx,
            stale_rush: p.has_flow_rush ? true : p.stale_rush,
            versions: {
              ...p.versions,
              keyframe: nextSlot,
              voice: p.versions?.voice ?? {
                active_version: 0,
                active_index: 0,
                total_versions: 0,
                versions: [],
              },
            },
          };
        });
        commitFixtureDetail(selectedEpisodeId, { ...current, plans: nextPlans });
        return chosenResult;
      }
      const res = await apiSelectClipActiveKeyframe(selectedProjectId, selectedEpisodeId, clipId, {
        version_index: versionIndex,
      });
      await refreshDetailFromPc();
      return res;
    },
    [commitFixtureDetail, episodeDetail, fixtureDetailsMap, isFixture, refreshDetailFromPc, selectedEpisodeId, selectedProjectId],
  );

  const syncFixtureScenesValidatedKeyframes = useCallback(
    (scenes: EpisodeScene[], plans: EpisodePlan[]): EpisodeScene[] =>
      scenes.map((sc) => {
        const valClips = plans
          .filter(
            (p) =>
              !p.is_cut &&
              p.scene_id === sc.scene_id &&
              p.keyframe_validated === true &&
              p.has_keyframe,
          )
          .map((p) => ({
            plan_id: p.plan_id,
            clip_code: p.clip_code,
            keyframe_media_url: p.keyframe_media_url,
            validated_keyframe_version_id: p.validated_keyframe_version_id ?? null,
          }));
        return {
          ...sc,
          validated_keyframe_clip_ids: valClips.map((c) => c.plan_id),
          validated_keyframe_clips: valClips,
        };
      }),
    [],
  );

  const validateClipKeyframeAction = useCallback(
    async (
      clipId: string,
      payload: { version_id?: string | number; version_index?: number; validated: boolean },
    ): Promise<ValidateClipKeyframeResponse | null> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return null;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return null;
        }
        let response: ValidateClipKeyframeResponse | null = null;
        const nextPlans = current.plans.map((p) => {
          if (p.plan_id !== clipId && p.clip_code !== clipId) {
            return p;
          }
          const slot = p.versions?.keyframe ?? {
            active_version: 0,
            active_index: 0,
            total_versions: 0,
            versions: [],
          };
          const versions = slot.versions;
          if (!payload.validated) {
            const nextVersions = versions.map((v) => ({
              ...v,
              version_id: v.version_id ?? `v${v.version}`,
              is_validated: false,
            }));
            const nextSlot = {
              ...slot,
              validated: false,
              validated_version_id: null,
              versions: nextVersions,
            };
            response = {
              updated: true,
              project_id: selectedProjectId,
              episode_id: selectedEpisodeId,
              plan_id: p.plan_id,
              clip_code: p.clip_code,
              keyframe_validated: false,
              validated_keyframe_version_id: null,
              active_keyframe_version_id: p.active_keyframe_version_id ?? null,
              keyframe_rel_path: p.keyframe_rel_path,
              keyframe_media_url: p.keyframe_media_url,
              stale_rush: p.stale_rush,
              versions: nextSlot,
            };
            return {
              ...p,
              keyframe_validated: false,
              validated_keyframe_version_id: null,
              versions: {
                ...p.versions,
                keyframe: nextSlot,
                voice: p.versions?.voice ?? {
                  active_version: 0,
                  active_index: 0,
                  total_versions: 0,
                  versions: [],
                },
              },
            };
          }
          let targetIdx = slot.active_index;
          if (payload.version_id !== undefined) {
            const vidToken = String(payload.version_id);
            const foundIdx = versions.findIndex(
              (v) =>
                v.version_id === vidToken ||
                `v${v.version}` === vidToken ||
                String(v.version) === vidToken,
            );
            if (foundIdx >= 0) {
              targetIdx = foundIdx;
            }
          } else if (
            payload.version_index !== undefined &&
            payload.version_index >= 0 &&
            payload.version_index < versions.length
          ) {
            targetIdx = payload.version_index;
          }
          const chosen = versions[targetIdx] ?? versions[versions.length - 1];
          const valVid = chosen ? (chosen.version_id ?? `v${chosen.version}`) : null;
          const nextVersions = versions.map((v) => {
            const vid = v.version_id ?? `v${v.version}`;
            return {
              ...v,
              version_id: vid,
              is_validated: Boolean(valVid && vid === valVid),
            };
          });
          const nextSlot = {
            ...slot,
            active_index: Math.max(0, targetIdx),
            active_version: chosen?.version ?? slot.active_version,
            sha256: chosen?.sha256 ?? slot.sha256,
            validated: Boolean(valVid),
            validated_version_id: valVid,
            versions: nextVersions,
          };
          const nextMediaUrl = chosen?.media_url ?? p.keyframe_media_url ?? null;
          response = {
            updated: true,
            project_id: selectedProjectId,
            episode_id: selectedEpisodeId,
            plan_id: p.plan_id,
            clip_code: p.clip_code,
            keyframe_validated: Boolean(valVid),
            validated_keyframe_version_id: valVid,
            active_keyframe_version_id: valVid,
            keyframe_rel_path: p.keyframe_rel_path,
            keyframe_media_url: nextMediaUrl,
            stale_rush: p.has_flow_rush ? true : p.stale_rush,
            versions: nextSlot,
          };
          return {
            ...p,
            keyframe_validated: Boolean(valVid),
            validated_keyframe_version_id: valVid,
            active_keyframe_version_id: valVid,
            active_keyframe_index: Math.max(0, targetIdx),
            keyframe_media_url: nextMediaUrl,
            stale_rush: p.has_flow_rush ? true : p.stale_rush,
            versions: {
              ...p.versions,
              keyframe: nextSlot,
              voice: p.versions?.voice ?? {
                active_version: 0,
                active_index: 0,
                total_versions: 0,
                versions: [],
              },
            },
          };
        });
        const nextScenes = syncFixtureScenesValidatedKeyframes(current.scenes, nextPlans);
        commitFixtureDetail(selectedEpisodeId, { ...current, plans: nextPlans, scenes: nextScenes });
        return response;
      }

      const res = await apiValidateClipKeyframe(
        selectedProjectId,
        selectedEpisodeId,
        clipId,
        payload,
      );
      await refreshDetailFromPc();
      return res;
    },
    [commitFixtureDetail, episodeDetail, fixtureDetailsMap, isFixture, refreshDetailFromPc, selectedEpisodeId, selectedProjectId, syncFixtureScenesValidatedKeyframes],
  );

  const deleteClipKeyframeVersionAction = useCallback(
    async (
      clipId: string,
      versionId: string | number,
    ): Promise<DeleteClipKeyframeVersionResponse | null> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return null;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return null;
        }
        let response: DeleteClipKeyframeVersionResponse | null = null;
        const vidToken = String(versionId);
        const nextPlans = current.plans.map((p) => {
          if (p.plan_id !== clipId && p.clip_code !== clipId) {
            return p;
          }
          const slot = p.versions?.keyframe;
          if (!slot || slot.versions.length === 0) {
            return p;
          }
          const targetIdx = slot.versions.findIndex(
            (v) =>
              v.version_id === vidToken ||
              `v${v.version}` === vidToken ||
              String(v.version) === vidToken,
          );
          if (targetIdx < 0) {
            return p;
          }
          const removed = slot.versions[targetIdx]!;
          const removedVid = removed.version_id ?? `v${removed.version}`;
          const remaining = slot.versions.filter((_, idx) => idx !== targetIdx);
          const wasValidated = Boolean(
            p.keyframe_validated &&
              p.validated_keyframe_version_id != null &&
              String(p.validated_keyframe_version_id) === removedVid,
          );
          const nextValidated = wasValidated ? false : Boolean(p.keyframe_validated);
          const nextValVid = wasValidated ? null : (p.validated_keyframe_version_id ?? null);
          const nextActiveIdx = remaining.length > 0 ? Math.min(slot.active_index, remaining.length - 1) : 0;
          const nextActiveEntry = remaining[nextActiveIdx];
          const nextActiveVid = nextActiveEntry
            ? (nextActiveEntry.version_id ?? `v${nextActiveEntry.version}`)
            : null;
          const nextSlot = {
            active_version: nextActiveEntry?.version ?? 0,
            active_index: nextActiveIdx,
            total_versions: remaining.length,
            sha256: nextActiveEntry?.sha256 ?? null,
            validated: nextValidated,
            validated_version_id: nextValVid,
            versions: remaining,
          };
          const nextMediaUrl = remaining.length === 0 ? null : (nextValidated ? p.keyframe_media_url : nextActiveEntry?.media_url ?? null);
          response = {
            deleted: true,
            project_id: selectedProjectId,
            episode_id: selectedEpisodeId,
            plan_id: p.plan_id,
            clip_code: p.clip_code,
            deleted_version: removed.version,
            deleted_version_id: removedVid,
            deleted_rel_path: removed.rel_path,
            keyframe_validated: nextValidated,
            validated_keyframe_version_id: nextValVid,
            active_keyframe_version_id: nextActiveVid,
            keyframe_rel_path: remaining.length === 0 ? null : p.keyframe_rel_path,
            keyframe_media_url: nextMediaUrl,
            versions: nextSlot,
          };
          return {
            ...p,
            has_keyframe: remaining.length > 0,
            keyframe_rel_path: remaining.length === 0 ? null : p.keyframe_rel_path,
            keyframe_media_url: nextMediaUrl,
            keyframe_validated: nextValidated,
            validated_keyframe_version_id: nextValVid,
            active_keyframe_version_id: nextActiveVid,
            active_keyframe_index: nextActiveIdx,
            versions: {
              ...p.versions,
              keyframe: nextSlot,
              voice: p.versions?.voice ?? {
                active_version: 0,
                active_index: 0,
                total_versions: 0,
                versions: [],
              },
            },
          };
        });
        const nextScenes = syncFixtureScenesValidatedKeyframes(current.scenes, nextPlans);
        commitFixtureDetail(selectedEpisodeId, { ...current, plans: nextPlans, scenes: nextScenes });
        return response;
      }

      const res = await apiDeleteClipKeyframeVersion(
        selectedProjectId,
        selectedEpisodeId,
        clipId,
        versionId,
      );
      await refreshDetailFromPc();
      return res;
    },
    [commitFixtureDetail, episodeDetail, fixtureDetailsMap, isFixture, refreshDetailFromPc, selectedEpisodeId, selectedProjectId, syncFixtureScenesValidatedKeyframes],
  );

  const uploadClipKeyframeAction = useCallback(
    async (
      clipId: string,
      payload: UploadImagePayload,
    ): Promise<UploadClipKeyframeResponse | null> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return null;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return null;
        }
        let response: UploadClipKeyframeResponse | null = null;
        const nextPlans = current.plans.map((p) => {
          if (p.plan_id !== clipId && p.clip_code !== clipId) {
            return p;
          }
          const existingSlot = p.versions?.keyframe;
          const existingVersions = existingSlot?.versions ?? [];
          const nextVer =
            Math.max(
              existingSlot?.total_versions ?? 0,
              existingVersions.length,
              ...existingVersions.map((v) => v.version),
            ) + 1;
          const nextIndex = existingVersions.length;
          const versionId = `v${nextVer}`;
          const safeName = payload.filename.trim() || `keyframe_${p.clip_code}_${versionId}.png`;
          const relPath = `03_KEYFRAMES/${p.clip_code}_${versionId}.png`;
          const imgUrl =
            payload.data_url && payload.data_url.startsWith("data:image/")
              ? payload.data_url
              : createCinemaPlaceholderSvg(
                  `${p.clip_code} · Import ${nextVer}`,
                  safeName,
                  "#38BDF8",
                );
          const newEntry = {
            version: nextVer,
            version_id: versionId,
            label: `Import · Essai ${nextVer}`,
            filename: safeName,
            rel_path: relPath,
            sha256: `fixture-kf-upload-${p.clip_code}-${nextVer}-${Date.now()}`,
            size_bytes: Math.max(256, Math.floor((payload.content_base64.length * 3) / 4)),
            created_at: new Date().toISOString(),
            media_url: imgUrl,
            metadata: { imported_filename: safeName, source: "upload" },
          };
          const nextVersions = [...existingVersions, newEntry];
          const nextSlot = {
            active_version: nextVer,
            active_index: nextIndex,
            total_versions: nextVersions.length,
            sha256: newEntry.sha256,
            validated: false,
            validated_version_id: p.validated_keyframe_version_id ?? existingSlot?.validated_version_id ?? null,
            versions: nextVersions,
          };
          response = {
            uploaded: true,
            project_id: selectedProjectId,
            episode_id: selectedEpisodeId,
            plan_id: p.plan_id,
            clip_code: p.clip_code,
            keyframe_rel_path: relPath,
            keyframe_media_url: imgUrl,
            stale_rush: p.has_flow_rush,
            version: nextVer,
            created_version_id: versionId,
            keyframe_validated: false,
            validated_keyframe_version_id: nextSlot.validated_version_id,
            active_keyframe_version_id: versionId,
            active_keyframe_index: nextIndex,
            sha256: newEntry.sha256,
            versions: nextSlot,
          };
          return {
            ...p,
            has_keyframe: true,
            keyframe_rel_path: relPath,
            keyframe_media_url: imgUrl,
            keyframe_validated: false,
            active_keyframe_version_id: versionId,
            active_keyframe_index: nextIndex,
            stale_rush: p.has_flow_rush,
            versions: {
              ...(p.versions ?? {
                keyframe: nextSlot,
                voice: { active_version: 0, active_index: 0, total_versions: 0, versions: [] },
              }),
              keyframe: nextSlot,
            },
          };
        });
        const nextScenes = syncFixtureScenesValidatedKeyframes(current.scenes, nextPlans);
        commitFixtureDetail(selectedEpisodeId, { ...current, plans: nextPlans, scenes: nextScenes });
        return response;
      }

      const res = await apiUploadClipKeyframeImage(selectedProjectId, selectedEpisodeId, clipId, {
        filename: payload.filename,
        content_base64: payload.content_base64,
      });
      await refreshDetailFromPc();
      return res;
    },
    [commitFixtureDetail, episodeDetail, fixtureDetailsMap, isFixture, refreshDetailFromPc, selectedEpisodeId, selectedProjectId, syncFixtureScenesValidatedKeyframes],
  );

  const appendFixtureEndKeyframe = useCallback(
    (
      clipId: string,
      opts: { label: string; filename: string; mediaUrl: string; sha256: string; sizeBytes: number; uploaded?: boolean; generated?: boolean },
    ): EndKeyframeMutationResponse | null => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return null;
      }
      const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
      if (!current) {
        return null;
      }
      let response: EndKeyframeMutationResponse | null = null;
      const nextPlans = current.plans.map((p) => {
        if (p.plan_id !== clipId && p.clip_code !== clipId) {
          return p;
        }
        const existingSlot = p.versions?.end_keyframe ?? p.end_keyframe_versions;
        const existingVersions = existingSlot?.versions ?? [];
        const nextVer =
          Math.max(
            existingSlot?.total_versions ?? 0,
            existingVersions.length,
            ...existingVersions.map((v) => v.version),
          ) + 1;
        const nextIndex = existingVersions.length;
        const versionId = `v${nextVer}`;
        const relPath = `03_KEYFRAMES/${p.clip_code}_end_${versionId}.png`;
        const newEntry = {
          version: nextVer,
          version_id: versionId,
          label: opts.label,
          filename: opts.filename,
          rel_path: relPath,
          sha256: opts.sha256,
          size_bytes: opts.sizeBytes,
          created_at: new Date().toISOString(),
          media_url: opts.mediaUrl,
          metadata: { source: opts.uploaded ? "upload" : "generate" },
        };
        const nextVersions = [...existingVersions, newEntry];
        const nextSlot = {
          active_version: nextVer,
          active_index: nextIndex,
          total_versions: nextVersions.length,
          sha256: opts.sha256,
          validated: false,
          validated_version_id: null,
          versions: nextVersions,
        };
        response = {
          uploaded: opts.uploaded,
          generated: opts.generated,
          project_id: selectedProjectId,
          episode_id: selectedEpisodeId,
          plan_id: p.plan_id,
          clip_code: p.clip_code,
          has_end_keyframe: true,
          end_keyframe_rel_path: relPath,
          end_keyframe_media_url: opts.mediaUrl,
          end_keyframe_validated: false,
          validated_end_keyframe_version_id: null,
          active_end_keyframe_version_id: versionId,
          active_end_keyframe_index: nextIndex,
          stale_rush: p.has_flow_rush,
          version: nextVer,
          created_version_id: versionId,
          sha256: opts.sha256,
          versions: nextSlot,
        };
        return {
          ...p,
          has_end_keyframe: true,
          end_keyframe_rel_path: relPath,
          end_keyframe_media_url: opts.mediaUrl,
          end_keyframe_validated: false,
          validated_end_keyframe_version_id: null,
          active_end_keyframe_version_id: versionId,
          active_end_keyframe_index: nextIndex,
          end_keyframe_versions: nextSlot,
          versions: {
            ...(p.versions ?? {
              keyframe: { active_version: 0, active_index: 0, total_versions: 0, versions: [] },
              voice: { active_version: 0, active_index: 0, total_versions: 0, versions: [] },
            }),
            end_keyframe: nextSlot,
          },
        };
      });
      commitFixtureDetail(selectedEpisodeId, { ...current, plans: nextPlans });
      return response;
    },
    [commitFixtureDetail, episodeDetail, fixtureDetailsMap, selectedEpisodeId, selectedProjectId],
  );

  const uploadClipEndKeyframeAction = useCallback(
    async (
      clipId: string,
      payload: UploadImagePayload,
    ): Promise<EndKeyframeMutationResponse | null> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return null;
      }
      if (isFixture) {
        const safeName = payload.filename.trim() || `end_keyframe_${clipId}.png`;
        const mediaUrl =
          payload.data_url && payload.data_url.startsWith("data:image/")
            ? payload.data_url
            : createCinemaPlaceholderSvg(`${clipId} · Image de fin`, safeName, "#34D399");
        return appendFixtureEndKeyframe(clipId, {
          label: `Import · ${safeName}`,
          filename: safeName,
          mediaUrl,
          sha256: `fixture-end-kf-upload-${clipId}-${Date.now()}`,
          sizeBytes: Math.max(256, Math.floor((payload.content_base64.length * 3) / 4)),
          uploaded: true,
        });
      }
      const res = await apiUploadClipEndKeyframeImage(selectedProjectId, selectedEpisodeId, clipId, {
        filename: payload.filename,
        content_base64: payload.content_base64,
      });
      await refreshDetailFromPc();
      return res;
    },
    [appendFixtureEndKeyframe, isFixture, refreshDetailFromPc, selectedEpisodeId, selectedProjectId],
  );

  const generateClipEndKeyframeAction = useCallback(
    async (
      clipId: string,
      payload: { prompt_fr?: string } = {},
    ): Promise<EndKeyframeMutationResponse | null> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return null;
      }
      if (isFixture) {
        const stamp = Date.now();
        const mediaUrl = createCinemaPlaceholderSvg(
          `${clipId} · Fin générée`,
          payload.prompt_fr?.trim() || "Image de fin du clip",
          "#F59E0B",
        );
        return appendFixtureEndKeyframe(clipId, {
          label: payload.prompt_fr?.trim() ? "Essai généré (consigne)" : "Essai généré",
          filename: `${clipId}_end_${stamp}.png`,
          mediaUrl,
          sha256: `fixture-end-kf-gen-${clipId}-${stamp}`,
          sizeBytes: 18400,
          generated: true,
        });
      }
      const res = await apiGenerateClipEndKeyframe(selectedProjectId, selectedEpisodeId, clipId, {
        prompt_fr: payload.prompt_fr,
        compile_fr_en: true,
      });
      await refreshDetailFromPc();
      return res;
    },
    [appendFixtureEndKeyframe, isFixture, refreshDetailFromPc, selectedEpisodeId, selectedProjectId],
  );

  const selectClipEndKeyframeAction = useCallback(
    async (
      clipId: string,
      versionIndex: number,
    ): Promise<SelectEndKeyframeVersionResponse | null> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return null;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return null;
        }
        let response: SelectEndKeyframeVersionResponse | null = null;
        const nextPlans = current.plans.map((p) => {
          if (p.plan_id !== clipId && p.clip_code !== clipId) {
            return p;
          }
          const existingSlot = p.versions?.end_keyframe ?? p.end_keyframe_versions;
          const versions = existingSlot?.versions ?? [];
          if (versions.length === 0) {
            return p;
          }
          const safeIdx = Math.max(0, Math.min(versionIndex, versions.length - 1));
          const chosen = versions[safeIdx]!;
          const versionId = chosen.version_id ?? `v${chosen.version}`;
          const validatedVerId = existingSlot?.validated_version_id ?? p.validated_end_keyframe_version_id ?? null;
          const isValidated = Boolean(
            validatedVerId && String(validatedVerId) === String(versionId),
          );
          const nextSlot = {
            active_version: chosen.version,
            active_index: safeIdx,
            total_versions: versions.length,
            sha256: chosen.sha256 ?? existingSlot?.sha256 ?? null,
            validated: isValidated,
            validated_version_id: validatedVerId,
            versions,
          };
          response = {
            updated: true,
            project_id: selectedProjectId,
            episode_id: selectedEpisodeId,
            plan_id: p.plan_id,
            clip_code: p.clip_code,
            has_end_keyframe: true,
            end_keyframe_rel_path: chosen.rel_path,
            end_keyframe_media_url: chosen.media_url ?? null,
            end_keyframe_validated: isValidated,
            validated_end_keyframe_version_id: validatedVerId,
            active_end_keyframe_version_id: versionId,
            active_end_keyframe_index: safeIdx,
            stale_rush: p.has_flow_rush,
            versions: nextSlot,
          };
          return {
            ...p,
            has_end_keyframe: true,
            end_keyframe_rel_path: chosen.rel_path,
            end_keyframe_media_url: chosen.media_url ?? null,
            end_keyframe_validated: isValidated,
            active_end_keyframe_version_id: versionId,
            active_end_keyframe_index: safeIdx,
            end_keyframe_versions: nextSlot,
            versions: {
              ...(p.versions ?? {
                keyframe: { active_version: 0, active_index: 0, total_versions: 0, versions: [] },
                voice: { active_version: 0, active_index: 0, total_versions: 0, versions: [] },
              }),
              end_keyframe: nextSlot,
            },
          };
        });
        commitFixtureDetail(selectedEpisodeId, { ...current, plans: nextPlans });
        return response;
      }
      const res = await apiSelectClipEndKeyframeVersion(
        selectedProjectId,
        selectedEpisodeId,
        clipId,
        { version_index: versionIndex },
      );
      await refreshDetailFromPc();
      return res;
    },
    [commitFixtureDetail, episodeDetail, fixtureDetailsMap, isFixture, refreshDetailFromPc, selectedEpisodeId, selectedProjectId],
  );

  const validateClipEndKeyframeAction = useCallback(
    async (
      clipId: string,
      payload: { version_id?: string | number; version_index?: number; validated: boolean },
    ): Promise<ValidateClipEndKeyframeResponse | null> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return null;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return null;
        }
        let response: ValidateClipEndKeyframeResponse | null = null;
        const nextPlans = current.plans.map((p) => {
          if (p.plan_id !== clipId && p.clip_code !== clipId) {
            return p;
          }
          const existingSlot = p.versions?.end_keyframe ?? p.end_keyframe_versions;
          const versions = existingSlot?.versions ?? [];
          const activeIdx = existingSlot?.active_index ?? p.active_end_keyframe_index ?? 0;
          const activeEntry = versions[activeIdx];
          const targetId =
            payload.version_id !== undefined
              ? String(payload.version_id)
              : activeEntry?.version_id ?? (activeEntry ? `v${activeEntry.version}` : null);
          const nextValidatedId = payload.validated ? targetId : null;
          const nextSlot = {
            active_version: existingSlot?.active_version ?? 0,
            active_index: activeIdx,
            total_versions: versions.length,
            sha256: existingSlot?.sha256 ?? null,
            validated: payload.validated,
            validated_version_id: nextValidatedId,
            versions,
          };
          response = {
            updated: true,
            project_id: selectedProjectId,
            episode_id: selectedEpisodeId,
            plan_id: p.plan_id,
            clip_code: p.clip_code,
            has_end_keyframe: versions.length > 0,
            end_keyframe_validated: payload.validated,
            validated_end_keyframe_version_id: nextValidatedId,
            active_end_keyframe_version_id: targetId,
            end_keyframe_rel_path: p.end_keyframe_rel_path ?? null,
            end_keyframe_media_url: p.end_keyframe_media_url ?? null,
            stale_rush: p.has_flow_rush,
            versions: nextSlot,
          };
          return {
            ...p,
            end_keyframe_validated: payload.validated,
            validated_end_keyframe_version_id: nextValidatedId,
            end_keyframe_versions: nextSlot,
            versions: {
              ...(p.versions ?? {
                keyframe: { active_version: 0, active_index: 0, total_versions: 0, versions: [] },
                voice: { active_version: 0, active_index: 0, total_versions: 0, versions: [] },
              }),
              end_keyframe: nextSlot,
            },
          };
        });
        commitFixtureDetail(selectedEpisodeId, { ...current, plans: nextPlans });
        return response;
      }
      const res = await apiValidateClipEndKeyframe(
        selectedProjectId,
        selectedEpisodeId,
        clipId,
        payload,
      );
      await refreshDetailFromPc();
      return res;
    },
    [commitFixtureDetail, episodeDetail, fixtureDetailsMap, isFixture, refreshDetailFromPc, selectedEpisodeId, selectedProjectId],
  );

  const deleteClipEndKeyframeVersionAction = useCallback(
    async (
      clipId: string,
      versionId: string | number,
    ): Promise<DeleteClipEndKeyframeVersionResponse | null> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return null;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return null;
        }
        const targetToken = String(versionId).trim();
        let response: DeleteClipEndKeyframeVersionResponse | null = null;
        const nextPlans = current.plans.map((p) => {
          if (p.plan_id !== clipId && p.clip_code !== clipId) {
            return p;
          }
          const existingSlot = p.versions?.end_keyframe ?? p.end_keyframe_versions;
          const versions = existingSlot?.versions ?? [];
          const removeIdx = versions.findIndex(
            (v) =>
              String(v.version_id ?? `v${v.version}`) === targetToken ||
              String(v.version) === targetToken,
          );
          if (removeIdx < 0) {
            return p;
          }
          const removed = versions[removeIdx]!;
          const remaining = versions.filter((_, idx) => idx !== removeIdx);
          if (remaining.length === 0) {
            const emptySlot = {
              active_version: 0,
              active_index: 0,
              total_versions: 0,
              sha256: null,
              validated: false,
              validated_version_id: null,
              versions: [],
            };
            response = {
              deleted: true,
              project_id: selectedProjectId,
              episode_id: selectedEpisodeId,
              plan_id: p.plan_id,
              clip_code: p.clip_code,
              deleted_version: removed.version,
              deleted_version_id: targetToken,
              deleted_rel_path: removed.rel_path,
              has_end_keyframe: false,
              end_keyframe_validated: false,
              validated_end_keyframe_version_id: null,
              active_end_keyframe_version_id: null,
              active_end_keyframe_index: 0,
              end_keyframe_rel_path: null,
              end_keyframe_media_url: null,
              versions: emptySlot,
            };
            return {
              ...p,
              has_end_keyframe: false,
              end_keyframe_rel_path: null,
              end_keyframe_media_url: null,
              end_keyframe_validated: false,
              validated_end_keyframe_version_id: null,
              active_end_keyframe_version_id: null,
              active_end_keyframe_index: 0,
              end_keyframe_versions: emptySlot,
              versions: {
                ...(p.versions ?? {
                  keyframe: { active_version: 0, active_index: 0, total_versions: 0, versions: [] },
                  voice: { active_version: 0, active_index: 0, total_versions: 0, versions: [] },
                }),
                end_keyframe: emptySlot,
              },
            };
          }
          const nextIdx = Math.max(0, Math.min(remaining.length - 1, removeIdx));
          const activeEntry = remaining[nextIdx]!;
          const activeVerId = activeEntry.version_id ?? `v${activeEntry.version}`;
          const prevValidatedId =
            p.validated_end_keyframe_version_id ?? existingSlot?.validated_version_id ?? null;
          const keepValidated =
            prevValidatedId !== null && String(prevValidatedId) !== targetToken;
          const nextValidatedId = keepValidated ? prevValidatedId : null;
          const nextSlot = {
            active_version: activeEntry.version,
            active_index: nextIdx,
            total_versions: remaining.length,
            sha256: activeEntry.sha256 ?? null,
            validated: keepValidated,
            validated_version_id: nextValidatedId,
            versions: remaining,
          };
          response = {
            deleted: true,
            project_id: selectedProjectId,
            episode_id: selectedEpisodeId,
            plan_id: p.plan_id,
            clip_code: p.clip_code,
            deleted_version: removed.version,
            deleted_version_id: targetToken,
            deleted_rel_path: removed.rel_path,
            has_end_keyframe: true,
            end_keyframe_validated: keepValidated,
            validated_end_keyframe_version_id: nextValidatedId,
            active_end_keyframe_version_id: activeVerId,
            active_end_keyframe_index: nextIdx,
            end_keyframe_rel_path: activeEntry.rel_path,
            end_keyframe_media_url: activeEntry.media_url ?? null,
            versions: nextSlot,
          };
          return {
            ...p,
            has_end_keyframe: true,
            end_keyframe_rel_path: activeEntry.rel_path,
            end_keyframe_media_url: activeEntry.media_url ?? null,
            end_keyframe_validated: keepValidated,
            validated_end_keyframe_version_id: nextValidatedId,
            active_end_keyframe_version_id: activeVerId,
            active_end_keyframe_index: nextIdx,
            end_keyframe_versions: nextSlot,
            versions: {
              ...(p.versions ?? {
                keyframe: { active_version: 0, active_index: 0, total_versions: 0, versions: [] },
                voice: { active_version: 0, active_index: 0, total_versions: 0, versions: [] },
              }),
              end_keyframe: nextSlot,
            },
          };
        });
        commitFixtureDetail(selectedEpisodeId, { ...current, plans: nextPlans });
        return response;
      }
      const res = await apiDeleteClipEndKeyframeVersion(
        selectedProjectId,
        selectedEpisodeId,
        clipId,
        versionId,
      );
      await refreshDetailFromPc();
      return res;
    },
    [commitFixtureDetail, episodeDetail, fixtureDetailsMap, isFixture, refreshDetailFromPc, selectedEpisodeId, selectedProjectId],
  );

  const regenerateVoiceAction = useCallback(
    async (
      clipId: string,
      payload: { text_fr?: string; dialogue?: string; personnage?: string; emotion_vocale?: string } = {},
    ): Promise<void> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return;
        }
        const nextPlans = current.plans.map((p) => {
          if (p.plan_id !== clipId && p.clip_code !== clipId) {
            return p;
          }
          const slot = p.versions?.voice ?? {
            active_version: 0,
            active_index: 0,
            total_versions: 0,
            versions: [],
          };
          const nextVer = slot.total_versions + 1;
          const text = (payload.text_fr || payload.dialogue || p.dialogue || p.voix_off || "").trim();
          const words = text ? text.split(/\s+/).length : 3;
          const durSec = Number(Math.max(0.5, words / 2.5).toFixed(2));
          const audioUrl = `${createFixtureAudioDataUrl()}#v=${nextVer}-fixture-voice-${p.plan_id}-${nextVer}`;
          const newEntry = {
            version: nextVer,
            label: `Essai ${nextVer}`,
            filename: `v00${nextVer}_${p.plan_id}.wav`,
            rel_path: `_versions/voix/${p.plan_id}/v00${nextVer}.wav`,
            sha256: `fixture-voice-${p.plan_id}-${nextVer}`,
            size_bytes: 28000,
            created_at: new Date().toISOString(),
            metadata: { duration_sec: durSec, mock_ai: true },
            media_url: audioUrl,
          };
          const nextVersions = [...slot.versions, newEntry];
          const nextFit = computeFixtureVoiceFit({
            niveau_fabrication: p.niveau_fabrication,
            duree_rush_reelle_sec: p.duree_rush_reelle_sec,
            duree_cible_sec: p.duree_cible_sec,
            palier_flow_sec: p.palier_flow_sec,
            duree_estimee_sec: p.duree_estimee_sec,
            duree_audio_reelle_sec: durSec,
          });
          const audioRel = p.audio_rel_paths[0] ?? `03_ASSETS_AUDIO/03a_VOIX_OFF/${p.plan_id}_voix.wav`;
          return {
            ...p,
            duree_audio_reelle_sec: durSec,
            duree_audio_sec: durSec,
            voice_fit: nextFit,
            stale_lipsync: p.lipsync_required && p.has_lipsync ? true : false,
            audio_rel_paths: p.audio_rel_paths.length > 0 ? p.audio_rel_paths : [audioRel],
            voice_url: audioUrl,
            voice_status: "generated" as const,
            audio_badge_mode: (p.lipsync_required ? "voice_ready" : "voice_only_no_lipsync") as
              | "voice_ready"
              | "voice_only_no_lipsync",
            versions: {
              ...p.versions,
              keyframe: p.versions?.keyframe ?? {
                active_version: 0,
                active_index: 0,
                total_versions: 0,
                versions: [],
              },
              voice: {
                active_version: nextVer,
                active_index: nextVersions.length - 1,
                total_versions: nextVersions.length,
                sha256: newEntry.sha256,
                versions: nextVersions,
              },
            },
          };
        });
        commitFixtureDetail(selectedEpisodeId, { ...current, plans: nextPlans });
        return;
      }
      const res = await apiRegenerateVoice(selectedProjectId, selectedEpisodeId, clipId, payload);
      setEpisodeDetail((prev) =>
        prev
          ? {
              ...prev,
              plans: prev.plans.map((p) =>
                p.plan_id === clipId || p.clip_code === clipId
                  ? {
                      ...p,
                      duree_audio_sec: res.duree_audio_sec,
                      duree_audio_reelle_sec: res.duree_audio_sec,
                      voice_fit: res.voice_fit,
                      stale_lipsync: res.stale_lipsync,
                      audio_rel_paths: res.audio_rel_path
                        ? [res.audio_rel_path]
                        : p.audio_rel_paths,
                      voice_url: res.voice_url ?? res.media_url ?? p.voice_url ?? null,
                      versions: p.versions
                        ? { ...p.versions, voice: res.versions }
                        : p.versions,
                    }
                  : p,
              ),
            }
          : prev,
      );
      await refreshDetailFromPc();
    },
    [commitFixtureDetail, episodeDetail, fixtureDetailsMap, isFixture, refreshDetailFromPc, selectedEpisodeId, selectedProjectId],
  );

  const updateEpisodeVoiceCastingAction = useCallback(
    async (payload: UpdateEpisodeVoiceCastingPayload): Promise<void> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return;
        }
        const normKey = payload.character_key.replace(/^REF_PERSO_/i, "").toLowerCase();
        const existingCasting = current.merged_voice_casting ?? [];
        const targetEntry = existingCasting.find((item) => {
          const itemKey = (item.character_key ?? item.speaker).replace(/^REF_PERSO_/i, "").toLowerCase();
          return itemKey === normKey || item.speaker === payload.character_key;
        });
        if (targetEntry && (targetEntry.provenance === "bible" || targetEntry.editable === false)) {
          throw new CompanionHttpError(
            403,
            "La voix officielle Bible de ce personnage est en lecture seule.",
            "forbidden",
          );
        }
        const nextCasting = targetEntry
          ? existingCasting.map((item) => {
              const itemKey = (item.character_key ?? item.speaker).replace(/^REF_PERSO_/i, "").toLowerCase();
              if (itemKey !== normKey && item.speaker !== payload.character_key) {
                return item;
              }
              return {
                ...item,
                voice_name: payload.voice_name,
                voice_id: payload.voice_name,
                nom_voix: payload.voice_name,
                voice_prompt_en:
                  payload.voice_prompt_en !== undefined
                    ? payload.voice_prompt_en
                    : item.voice_prompt_en,
                provenance: "episode" as const,
                editable: true,
              };
            })
          : [
              ...existingCasting,
              {
                character_key: payload.character_key,
                speaker: payload.character_key,
                label: payload.label ?? payload.character_key.replace(/^REF_PERSO_/i, ""),
                voice_name: payload.voice_name,
                voice_id: payload.voice_name,
                nom_voix: payload.voice_name,
                voice_prompt_en: payload.voice_prompt_en ?? null,
                langue: "fr",
                moteur: payload.moteur ?? "gemini-3.8-flash-tts",
                provenance: "episode" as const,
                editable: true,
              },
            ];
        const nextPlans = current.plans.map((plan) => {
          const planSpeaker = (plan.personnage ?? plan.dialogues[0]?.locuteur ?? "").replace(/^REF_PERSO_/i, "").toLowerCase();
          if (!planSpeaker || planSpeaker !== normKey) {
            return plan;
          }
          return {
            ...plan,
            resolved_voice_name: payload.voice_name,
            resolved_voice_source: "episode" as const,
          };
        });
        commitFixtureDetail(selectedEpisodeId, {
          ...current,
          merged_voice_casting: nextCasting,
          available_voices: nextCasting,
          plans: nextPlans,
        });
        return;
      }
      const res = await apiUpdateEpisodeVoiceCasting(selectedProjectId, selectedEpisodeId, payload);
      setEpisodeDetail((prev) =>
        prev
          ? {
              ...prev,
              merged_voice_casting: res.merged_voice_casting,
              available_voices: res.merged_voice_casting,
            }
          : prev,
      );
      await refreshDetailFromPc();
    },
    [commitFixtureDetail, episodeDetail, fixtureDetailsMap, isFixture, refreshDetailFromPc, selectedEpisodeId, selectedProjectId],
  );

  const generateMissingVoicesAction = useCallback(
    async (payload: GenerateMissingVoicesPayload = {}): Promise<Job | null> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return null;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return null;
        }
        const generatedPlans: string[] = [];
        const nextPlans = current.plans.map((plan) => {
          if (plan.is_cut || plan.statut_sync.toUpperCase() === "COUPE") {
            return plan;
          }
          const hasSpoken = Boolean(
            plan.dialogue?.trim() || plan.voix_off?.trim() || plan.dialogues.length > 0,
          );
          const alreadyHasVoice =
            plan.voice_status === "generated" ||
            plan.audio_rel_paths.length > 0 ||
            Boolean(plan.voice_url);
          if (!hasSpoken || alreadyHasVoice) {
            return plan;
          }
          generatedPlans.push(plan.plan_id);
          const audioRel = `03_ASSETS_AUDIO/03a_VOIX_OFF/${plan.plan_id}_voix.wav`;
          const audioUrl = `${createFixtureAudioDataUrl()}#v=1-fixture-voice-${plan.plan_id}`;
          const nextAudioBadgeMode = plan.lipsync_required ? "voice_ready" : "voice_only_no_lipsync";
          return {
            ...plan,
            voice_status: "generated" as const,
            audio_badge_mode: nextAudioBadgeMode as "voice_ready" | "voice_only_no_lipsync",
            audio_rel_paths: [audioRel],
            voice_url: audioUrl,
            can_lipsync: Boolean(plan.has_flow_rush),
            versions: {
              keyframe: plan.versions?.keyframe ?? {
                active_version: 0,
                active_index: 0,
                total_versions: 0,
                versions: [],
              },
              voice: {
                active_version: 1,
                active_index: 0,
                total_versions: 1,
                sha256: `fixture-voice-${plan.plan_id}`,
                versions: [
                  {
                    version: 1,
                    label: "Essai 1",
                    filename: `v001_${plan.plan_id}.wav`,
                    rel_path: `_versions/voix/${plan.plan_id}/v001.wav`,
                    sha256: `fixture-voice-${plan.plan_id}`,
                    size_bytes: 24000,
                    created_at: new Date().toISOString(),
                    metadata: { duration_sec: plan.duree_audio_sec ?? 2.5, mock_ai: true },
                    media_url: audioUrl,
                  },
                ],
              },
              rush: plan.versions?.rush,
              lipsync: plan.versions?.lipsync,
            },
          };
        });
        commitFixtureDetail(selectedEpisodeId, { ...current, plans: nextPlans });
        const now = new Date().toISOString();
        const job: Job = {
          job_id: `job_fixture_voices_${Date.now()}`,
          action: "generate_missing_voices",
          kind: "generate_missing_voices",
          status: "SUCCEEDED",
          resumable: false,
          cancellable: false,
          exit_code: 0,
          created_at: now,
          started_at: now,
          finished_at: now,
          lines: [
            generatedPlans.length > 0
              ? `${generatedPlans.length} voix générée(s) avec succès.`
              : "Aucune voix manquante à générer.",
          ],
          next_line: 1,
          result: {
            generated_count: generatedPlans.length,
            generated_plans: generatedPlans,
          },
          error: null,
          metadata: {
            project_id: selectedProjectId,
            episode_id: selectedEpisodeId,
            progress_pct: 100,
            stage_label: "Génération des voix terminée",
          },
        };
        setJobsData((prev) => ({ jobs: [job, ...prev.jobs] }));
        return job;
      }
      const res = await apiGenerateMissingVoices(selectedProjectId, selectedEpisodeId, payload);
      trackedSessionJobIdsRef.current.add(res.job.job_id);
      setJobsData((prev) => ({
        jobs: [res.job, ...prev.jobs.filter((j) => j.job_id !== res.job.job_id)],
      }));
      if (res.job.status === "SUCCEEDED") {
        void refreshDetailFromPc();
      }
      return res.job;
    },
    [
      commitFixtureDetail,
      episodeDetail,
      fixtureDetailsMap,
      isFixture,
      refreshDetailFromPc,
      selectedEpisodeId,
      selectedProjectId,
    ],
  );

  const selectVoiceVersionAction = useCallback(
    async (clipId: string, patch: { active_index?: number; active_version?: number }): Promise<void> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return;
        }
        const nextPlans = current.plans.map((p) => {
          if (p.plan_id !== clipId && p.clip_code !== clipId) {
            return p;
          }
          const slot = p.versions?.voice;
          if (!slot || slot.versions.length === 0) {
            return p;
          }
          let idx = slot.active_index;
          if (typeof patch.active_index === "number") {
            idx = Math.max(0, Math.min(patch.active_index, slot.versions.length - 1));
          } else if (typeof patch.active_version === "number") {
            const found = slot.versions.findIndex((v) => v.version === patch.active_version);
            if (found >= 0) {
              idx = found;
            }
          }
          const chosen = slot.versions[idx];
          const metaDur = chosen?.metadata?.duration_sec;
          const durSec =
            typeof metaDur === "number" ? metaDur : p.duree_audio_reelle_sec ?? 1.5;
          const nextVoiceUrl =
            chosen?.media_url ??
            `${createFixtureAudioDataUrl()}#v=${chosen?.version ?? idx + 1}-${(chosen?.sha256 ?? "voice").slice(0, 8)}`;
          return {
            ...p,
            duree_audio_reelle_sec: durSec,
            duree_audio_sec: durSec,
            voice_url: nextVoiceUrl,
            voice_fit: computeFixtureVoiceFit({
              niveau_fabrication: p.niveau_fabrication,
              duree_rush_reelle_sec: p.duree_rush_reelle_sec,
              duree_cible_sec: p.duree_cible_sec,
              palier_flow_sec: p.palier_flow_sec,
              duree_estimee_sec: p.duree_estimee_sec,
              duree_audio_reelle_sec: durSec,
            }),
            versions: {
              ...p.versions,
              keyframe: p.versions?.keyframe ?? {
                active_version: 0,
                active_index: 0,
                total_versions: 0,
                versions: [],
              },
              voice: {
                ...slot,
                active_index: idx,
                active_version: chosen?.version ?? slot.active_version,
                sha256: chosen?.sha256 ?? slot.sha256,
              },
            },
          };
        });
        commitFixtureDetail(selectedEpisodeId, { ...current, plans: nextPlans });
        return;
      }
      const res = await apiSelectVoiceVersion(selectedProjectId, selectedEpisodeId, clipId, patch);
      setEpisodeDetail((prev) =>
        prev
          ? {
              ...prev,
              plans: prev.plans.map((p) =>
                p.plan_id === clipId || p.clip_code === clipId
                  ? {
                      ...p,
                      duree_audio_sec: res.duree_audio_sec,
                      duree_audio_reelle_sec: res.duree_audio_sec ?? p.duree_audio_reelle_sec,
                      voice_fit: res.voice_fit,
                      stale_lipsync: res.stale_lipsync,
                      audio_rel_paths: res.audio_rel_path
                        ? [res.audio_rel_path]
                        : p.audio_rel_paths,
                      voice_url: res.voice_url ?? res.media_url ?? p.voice_url ?? null,
                      versions: p.versions
                        ? { ...p.versions, voice: res.versions }
                        : p.versions,
                    }
                  : p,
              ),
            }
          : prev,
      );
      await refreshDetailFromPc();
    },
    [commitFixtureDetail, episodeDetail, fixtureDetailsMap, isFixture, refreshDetailFromPc, selectedEpisodeId, selectedProjectId],
  );

  const duplicateEpisodeAction = useCallback(
    async (payload: {
      trial_label?: string;
      switchToTrial?: boolean;
    }): Promise<EpisodeDuplicateResponse | void> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return;
        }
        const baseId = selectedEpisodeId.replace(/_essai_\d+$/, "");
        let n = 2;
        while (fixtureDetailsMap[`${baseId}_essai_${n}`]) {
          n += 1;
        }
        const newEpId = `${baseId}_essai_${n}`;
        const label = (payload.trial_label || `Essai ${n}`).trim();
        const clonedPlans: EpisodePlan[] = current.plans.map((p) => ({
          ...p,
          has_flow_rush: false,
          flow_rush_rel_path: null,
          flow_rush_media_url: null,
          video_source_url: null,
          has_lipsync: false,
          lipsync_rel_path: null,
          lipsync_media_url: null,
          lipsync_url: null,
          has_before_after: false,
        }));
        const clonedReadiness = computeVideoReadiness(clonedPlans);
        const clonedDetail: EpisodeDetailResponse = {
          ...current,
          episode_id: newEpId,
          episode_dir: newEpId,
          title: `${current.title} (${label})`,
          episode_status: "Essai en veille (archivé)",
          parent_episode_id: selectedEpisodeId,
          trial_label: label,
          can_assemble_final: clonedReadiness.ready_for_assembly,
          video_readiness: clonedReadiness,
          final_video_rel_path: null,
          final_video_versions: [],
          preview_video_rel_path: null,
          plans: clonedPlans,
          discarded_clips: clonedPlans.filter((p) => p.is_cut),
        };
        const newSummary: EpisodeSummary = {
          episode_id: newEpId,
          episode_dir: newEpId,
          episode_code: null,
          title: clonedDetail.title,
          created_date: "2026-12-08",
          episode_status: "Essai en veille (archivé)",
          local_media_missing: false,
          has_bible_draft_dir: true,
          is_legacy_without_bible_draft: false,
          plan_count: clonedPlans.length,
          final_video_count: 0,
          latest_final_rel_path: null,
          trial_of: selectedEpisodeId,
        };
        setFixtureDetailsMap((prev) => ({ ...prev, [newEpId]: clonedDetail }));
        const currentEps = fixtureEpisodesMap[selectedProjectId];
        if (currentEps) {
          const nextEps: EpisodesResponse = {
            ...currentEps,
            episodes: [newSummary, ...currentEps.episodes],
          };
          setFixtureEpisodesMap((prev) => ({ ...prev, [selectedProjectId]: nextEps }));
          setEpisodesData(nextEps);
        }
        const sourceStory = fixtureStoriesMap[selectedEpisodeId];
        if (sourceStory) {
          setFixtureStoriesMap((prev) => ({
            ...prev,
            [newEpId]: { ...sourceStory, episode_id: newEpId },
          }));
        }
        if (payload.switchToTrial !== false) {
          setSelectedEpisodeId(newEpId);
          setEpisodeDetail(clonedDetail);
        }
        return {
          duplicated: true,
          project_id: selectedProjectId,
          source_episode_id: selectedEpisodeId,
          episode_id: newEpId,
          episode_dir: newEpId,
          parent_episode_id: selectedEpisodeId,
          trial_of: selectedEpisodeId,
          trial_label: label,
          episode_status: "Essai en veille (archivé)",
          copied_files: ["01_STORYBOARD/master_storyboard.json"],
        };
      }

      const res = await apiDuplicateEpisode(selectedProjectId, selectedEpisodeId, {
        trial_label: payload.trial_label,
      });
      const freshEps = await fetchEpisodes(selectedProjectId);
      setEpisodesData(freshEps);
      if (payload.switchToTrial !== false) {
        setSelectedEpisodeId(res.episode_id);
        await loadEpisodeJ2BundleFromPc(selectedProjectId, res.episode_id);
      }
      return res;
    },
    [
      episodeDetail,
      fixtureDetailsMap,
      fixtureEpisodesMap,
      fixtureStoriesMap,
      isFixture,
      loadEpisodeJ2BundleFromPc,
      selectedEpisodeId,
      selectedProjectId,
    ],
  );

  const loadWaveform = useCallback(
    async (query: GetWaveformQuery): Promise<WaveformResponse> => {
      const buckets = query.buckets ?? 48;
      const cacheKey =
        query.source === "sfx"
          ? `sfx:${query.family}:${query.filename}:${buckets}`
          : `ep:${selectedEpisodeId}:${query.rel_path}:${buckets}`;

      if (isFixture || connectionState !== "connected_pc") {
        return {
          buckets,
          peaks: buildDeterministicWaveform(cacheKey, buckets),
          duration_sec: 3.2,
          sample_rate: 48000,
        };
      }
      const cached = waveformCacheRef.current.get(cacheKey);
      if (cached) {
        return cached;
      }
      const res = await apiGetWaveform(selectedProjectId, selectedEpisodeId, {
        ...query,
        buckets,
      });
      waveformCacheRef.current.set(cacheKey, res);
      return res;
    },
    [connectionState, isFixture, selectedEpisodeId, selectedProjectId],
  );

  const addSfxToLibraryAction = useCallback(
    async (payload: AddSfxToLibraryPayload): Promise<AddSfxToLibraryResponse> => {
      if (isFixture) {
        const currentLib = sfxLibrary ?? FIXTURE_SFX_LIBRARY;
        const rawBytesLen = Math.max(256, Math.floor((payload.content_base64.length * 3) / 4));
        const safeName = payload.filename.trim();
        const url = createFixtureAudioDataUrl();
        const newItem = {
          id: `${payload.family.toLowerCase()}_${Date.now()}`,
          family: payload.family,
          rel_path: `${payload.family}/${safeName}`,
          filename: safeName,
          title: payload.title?.trim() || safeName.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "),
          ext: safeName.includes(".") ? safeName.slice(safeName.lastIndexOf(".")).toLowerCase() : ".wav",
          duration_sec: 2.0,
          sample_rate: 48000,
          channels: 2,
          size_bytes: rawBytesLen,
          tags: payload.tags ?? [],
          source_pack: "Ajout personnel",
          license: "CC0-1.0",
          attribution_required: false,
          url,
          media_url: url,
        };
        let foundFam = false;
        const nextFamilies = currentLib.families.map((fam) => {
          if (fam.id !== payload.family) {
            return fam;
          }
          foundFam = true;
          const items = [...fam.items, newItem];
          return {
            ...fam,
            count: items.length,
            total_size_bytes: fam.total_size_bytes + rawBytesLen,
            items,
          };
        });
        if (!foundFam) {
          nextFamilies.push({
            id: payload.family,
            name: payload.family,
            family: payload.family,
            label: payload.family.replace(/_/g, " "),
            count: 1,
            total_size_bytes: rawBytesLen,
            items: [newItem],
          });
        }
        const totalFiles = currentLib.total_files + 1;
        const totalSize = currentLib.total_size_bytes + rawBytesLen;
        setSfxLibrary({
          ...currentLib,
          total_files: totalFiles,
          total_size_bytes: totalSize,
          updated_at: new Date().toISOString(),
          families: nextFamilies,
        });
        return {
          added: true,
          family: payload.family,
          filename: safeName,
          ext: newItem.ext,
          size_bytes: rawBytesLen,
          rel_path: newItem.rel_path,
          url,
          media_url: url,
          index: { total_files: totalFiles, total_size_bytes: totalSize },
        };
      }
      const res = await apiAddSfxToLibrary(payload);
      const freshLib = await apiGetSfxLibrary();
      setSfxLibrary(freshLib);
      return res;
    },
    [isFixture, sfxLibrary],
  );

  const createEpisodeSfxAction = useCallback(
    async (payload: CreateEpisodeSfxPayload): Promise<void> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return;
        }
        const famObj = sfxLibrary?.families.find((f) => f.id === payload.family);
        const varIdx = payload.variant_index ?? 0;
        const chosenItem = famObj?.items[varIdx] ?? famObj?.items[0];
        const startScene = payload.start_scene_id || payload.scene_ids?.[0] || "SC01";
        const endScene =
          payload.end_scene_id ||
          payload.scene_ids?.[payload.scene_ids.length - 1] ||
          startScene;
        const newSfx: EpisodeSfxItem = {
          id: `sfx_${current.sfx_items.length + 1}_${Date.now().toString().slice(-4)}`,
          family: payload.family,
          filename: payload.filename ?? chosenItem?.filename ?? null,
          label: payload.label?.trim() || chosenItem?.title || famObj?.label || payload.family,
          scope: payload.scope,
          sfx_category: payload.sfx_category ?? (payload.scope === "clip" ? "ponctuel" : "ambiance"),
          offset_sec:
            payload.scope === "clip" ? Math.max(0, Number(payload.offset_sec ?? 0)) : 0,
          clip_id: payload.clip_id ?? payload.target_clip_id ?? null,
          target_clip_id: payload.target_clip_id ?? payload.clip_id ?? null,
          scene_ids: payload.scene_ids ?? (startScene === endScene ? [startScene] : [startScene, endScene]),
          start_scene_id: startScene,
          end_scene_id: endScene,
          variant_index: varIdx,
          volume: payload.volume ?? 65,
          removed: false,
          audio_rel_path: chosenItem?.rel_path ?? `${payload.family}/sfx.wav`,
          media_url: chosenItem?.media_url ?? createFixtureAudioDataUrl(),
        };
        commitFixtureDetail(selectedEpisodeId, {
          ...current,
          sfx_items: [...current.sfx_items, newSfx],
        });
        return;
      }
      await apiCreateEpisodeSfx(selectedProjectId, selectedEpisodeId, payload);
      await refreshDetailFromPc();
    },
    [commitFixtureDetail, episodeDetail, fixtureDetailsMap, isFixture, refreshDetailFromPc, selectedEpisodeId, selectedProjectId, sfxLibrary],
  );

  const updateEpisodeSfxAction = useCallback(
    async (sfxId: string, payload: UpdateEpisodeSfxPayload): Promise<void> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return;
        }
        const nextSfx = current.sfx_items.map((item) => {
          if (item.id !== sfxId) {
            return item;
          }
          const targetFamily = payload.family ?? item.family;
          const famObj = sfxLibrary?.families.find(
            (f) => f.id === targetFamily || f.name === targetFamily || f.family === targetFamily,
          );
          let nextFilename = payload.filename !== undefined ? payload.filename : item.filename;
          let nextLabel = payload.label ?? item.label;
          let nextVariant = payload.variant_index ?? item.variant_index;
          let nextMediaUrl = item.media_url ?? item.url ?? null;
          let nextUrl = item.url ?? item.media_url ?? null;
          let nextAudioRel =
            payload.library_rel_path ?? payload.source_rel_path ?? item.audio_rel_path;
          let nextDuration = item.duration_sec ?? null;

          if (famObj && famObj.items.length > 0) {
            let chosen =
              payload.filename && payload.variant_index === undefined
                ? famObj.items.find((it) => it.filename === payload.filename)
                : undefined;
            if (!chosen) {
              const targetIdx =
                typeof payload.variant_index === "number"
                  ? payload.variant_index
                  : payload.family !== undefined && payload.family !== item.family
                    ? 0
                    : item.variant_index;
              nextVariant = Math.max(0, Math.min(targetIdx, famObj.items.length - 1));
              chosen = famObj.items[nextVariant];
            } else {
              nextVariant = Math.max(0, famObj.items.indexOf(chosen));
            }
            if (chosen && (payload.family !== undefined || payload.variant_index !== undefined || payload.filename !== undefined)) {
              nextFilename = chosen.filename;
              nextMediaUrl = chosen.media_url ?? chosen.url ?? nextMediaUrl;
              nextUrl = chosen.url ?? chosen.media_url ?? nextUrl;
              nextAudioRel = chosen.rel_path ?? nextAudioRel;
              nextDuration = chosen.duration_sec ?? nextDuration;
              if (!payload.label) {
                nextLabel = chosen.title;
              }
            }
          }

          const nextScope = payload.scope ?? item.scope;
          const nextStart = payload.scene_start ?? payload.start_scene_id ?? payload.scene_id ?? item.start_scene_id;
          const nextEnd =
            nextScope === "multi_scenes"
              ? (payload.scene_end ?? payload.end_scene_id ?? item.end_scene_id)
              : nextStart;
          const resolvedClipId =
            nextScope === "clip"
              ? payload.clip_id !== undefined
                ? payload.clip_id
                : payload.target_clip_id !== undefined
                  ? payload.target_clip_id
                  : payload.clip_code !== undefined
                    ? payload.clip_code
                    : item.clip_id
              : null;
          return {
            ...item,
            family: famObj?.id ?? targetFamily,
            scope: nextScope,
            sfx_category: payload.sfx_category ?? item.sfx_category,
            offset_sec:
              nextScope === "clip"
                ? payload.offset_sec !== undefined
                  ? Math.max(0, Number(payload.offset_sec))
                  : (item.offset_sec ?? 0)
                : 0,
            volume: payload.volume ?? item.volume,
            volume_db: payload.volume_db ?? item.volume_db,
            clip_id: resolvedClipId,
            target_clip_id: resolvedClipId,
            start_scene_id: nextStart,
            end_scene_id: nextEnd,
            scene_ids:
              payload.scene_ids ??
              (nextStart === nextEnd ? [nextStart] : [nextStart, nextEnd]),
            variant_index: nextVariant,
            filename: nextFilename,
            label: nextLabel,
            audio_rel_path: nextAudioRel,
            rel_path: nextAudioRel,
            media_url: nextMediaUrl,
            url: nextUrl,
            duration_sec: nextDuration,
            removed: payload.removed ?? item.removed,
          };
        });
        commitFixtureDetail(selectedEpisodeId, { ...current, sfx_items: nextSfx });
        return;
      }
      await apiUpdateEpisodeSfx(selectedProjectId, selectedEpisodeId, sfxId, payload);
      await refreshDetailFromPc();
    },
    [commitFixtureDetail, episodeDetail, fixtureDetailsMap, isFixture, refreshDetailFromPc, selectedEpisodeId, selectedProjectId, sfxLibrary],
  );

  const deleteEpisodeSfxAction = useCallback(
    async (sfxId: string): Promise<void> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return;
        }
        const nextSfx = current.sfx_items.map((item) =>
          item.id === sfxId ? { ...item, removed: true } : item,
        );
        commitFixtureDetail(selectedEpisodeId, { ...current, sfx_items: nextSfx });
        return;
      }
      await apiDeleteEpisodeSfx(selectedProjectId, selectedEpisodeId, sfxId);
      await refreshDetailFromPc();
    },
    [commitFixtureDetail, episodeDetail, fixtureDetailsMap, isFixture, refreshDetailFromPc, selectedEpisodeId, selectedProjectId],
  );

  const createMusicSegmentAction = useCallback(
    async (payload: CreateMusicSegmentPayload): Promise<void> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return;
        }
        const seg: MusicSegment = {
          id: payload.segment_id || `mus_${current.music_segments.length + 1}_${Date.now().toString().slice(-4)}`,
          label: payload.label?.trim() || `Musique ${payload.start_scene} → ${payload.end_scene}`,
          start_scene: payload.start_scene,
          end_scene: payload.end_scene,
          start_scene_id: payload.start_scene,
          end_scene_id: payload.end_scene,
          volume: payload.volume ?? 60,
          prompt_fr: payload.prompt_fr ?? "",
          prompt_en: payload.prompt_en ?? "",
          active_take_index: 0,
          takes: [
            {
              id: "take_001",
              version: 1,
              title: "Prise 1",
              mood: payload.prompt_fr || "Ambiance musicale",
              sha256: `fixture-mus-take-1`,
              audio_rel_path: "03_ASSETS_AUDIO/03c_MUSIQUE_FLOW/v001.wav",
              media_url: createFixtureAudioDataUrl(),
              duration_sec: 18.0,
              created_at: new Date().toISOString(),
            },
          ],
        };
        commitFixtureDetail(selectedEpisodeId, {
          ...current,
          music_segments: [...current.music_segments, seg],
        });
        return;
      }
      await apiCreateMusicSegment(selectedProjectId, selectedEpisodeId, payload);
      await refreshDetailFromPc();
    },
    [commitFixtureDetail, episodeDetail, fixtureDetailsMap, isFixture, refreshDetailFromPc, selectedEpisodeId, selectedProjectId],
  );

  const updateMusicSegmentAction = useCallback(
    async (segmentId: string, payload: UpdateMusicSegmentPayload): Promise<void> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return;
        }
        const nextSegs = current.music_segments.map((seg) => {
          if (seg.id !== segmentId) {
            return seg;
          }
          const nextStart = payload.start_scene ?? seg.start_scene;
          const nextEnd = payload.end_scene ?? seg.end_scene;
          const nextTake =
            typeof payload.active_take_index === "number" && seg.takes.length > 0
              ? Math.max(0, Math.min(payload.active_take_index, seg.takes.length - 1))
              : seg.active_take_index;
          return {
            ...seg,
            label: payload.label ?? seg.label,
            start_scene: nextStart,
            end_scene: nextEnd,
            start_scene_id: nextStart,
            end_scene_id: nextEnd,
            volume: payload.volume ?? seg.volume,
            volume_db: payload.volume_db ?? seg.volume_db,
            prompt_fr: payload.prompt_fr ?? seg.prompt_fr,
            prompt_en: payload.prompt_en ?? seg.prompt_en,
            active_take_index: nextTake,
          };
        });
        commitFixtureDetail(selectedEpisodeId, { ...current, music_segments: nextSegs });
        return;
      }
      await apiUpdateMusicSegment(selectedProjectId, selectedEpisodeId, segmentId, payload);
      await refreshDetailFromPc();
    },
    [commitFixtureDetail, episodeDetail, fixtureDetailsMap, isFixture, refreshDetailFromPc, selectedEpisodeId, selectedProjectId],
  );

  const generateMusicTakeAction = useCallback(
    async (
      segmentId: string,
      payload: { prompt_fr?: string; prompt_en?: string } = {},
    ): Promise<void> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return;
        }
        const nextSegs = current.music_segments.map((seg) => {
          if (seg.id !== segmentId) {
            return seg;
          }
          const nextVer = seg.takes.length + 1;
          const newTake = {
            id: `take_${String(nextVer).padStart(3, "0")}`,
            version: nextVer,
            title: `Prise ${nextVer}`,
            mood: payload.prompt_fr || seg.prompt_fr || seg.label,
            sha256: `fixture-mus-${segmentId}-v${nextVer}`,
            audio_rel_path: `03_ASSETS_AUDIO/03c_MUSIQUE_FLOW/_versions/${segmentId}/v00${nextVer}.wav`,
            media_url: createFixtureAudioDataUrl(),
            duration_sec: 20.0,
            created_at: new Date().toISOString(),
          };
          const takes = [...seg.takes, newTake];
          return {
            ...seg,
            prompt_fr: payload.prompt_fr ?? seg.prompt_fr,
            prompt_en: payload.prompt_en ?? seg.prompt_en,
            takes,
            active_take_index: takes.length - 1,
          };
        });
        commitFixtureDetail(selectedEpisodeId, { ...current, music_segments: nextSegs });
        return;
      }
      await apiGenerateMusicTake(selectedProjectId, selectedEpisodeId, segmentId, payload);
      await refreshDetailFromPc();
    },
    [commitFixtureDetail, episodeDetail, fixtureDetailsMap, isFixture, refreshDetailFromPc, selectedEpisodeId, selectedProjectId],
  );

  const deleteMusicSegmentAction = useCallback(
    async (segmentId: string): Promise<void> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return;
        }
        commitFixtureDetail(selectedEpisodeId, {
          ...current,
          music_segments: current.music_segments.filter((seg) => seg.id !== segmentId),
        });
        return;
      }
      await apiDeleteMusicSegment(selectedProjectId, selectedEpisodeId, segmentId);
      await refreshDetailFromPc();
    },
    [commitFixtureDetail, episodeDetail, fixtureDetailsMap, isFixture, refreshDetailFromPc, selectedEpisodeId, selectedProjectId],
  );

  // --- J4b: Actions Vidéo 3 niveaux, Boîte de réception Flow, Ken Burns 2D & Synchro labiale ---

  const refreshFlowInboxAction = useCallback(
    async (limit = 20): Promise<FlowInboxResponse | null> => {
      if (isFixture) {
        setFlowInbox((prev) => prev ?? FIXTURE_FLOW_INBOX);
        return flowInbox ?? FIXTURE_FLOW_INBOX;
      }
      if (connectionState !== "connected_pc") {
        return null;
      }
      const res = await apiGetFlowInbox(limit);
      setFlowInbox(res);
      return res;
    },
    [connectionState, flowInbox, isFixture],
  );

  const loadClipFlowCardAction = useCallback(
    async (clipId: string): Promise<FlowCardResponse | null> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return null;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        const plan = current?.plans.find(
          (p) => p.plan_id === clipId || p.clip_code === clipId,
        );
        if (!current || !plan) {
          return null;
        }
        return buildFixtureFlowCard(plan, selectedProjectId, selectedEpisodeId, current.ratio_image, {
          allPlans: current.plans,
        });
      }
      if (connectionState !== "connected_pc") {
        return null;
      }
      return apiGetClipFlowCard(selectedProjectId, selectedEpisodeId, clipId);
    },
    [connectionState, episodeDetail, fixtureDetailsMap, isFixture, selectedEpisodeId, selectedProjectId],
  );

  const importClipRushAction = useCallback(
    async (clipId: string, payload: ImportClipRushPayload): Promise<void> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return;
        }
        const nextPlans = current.plans.map((p) => {
          if (p.plan_id !== clipId && p.clip_code !== clipId) {
            return p;
          }
          const rushSlot = p.versions?.rush ?? {
            active_version: 0,
            active_index: 0,
            total_versions: 0,
            versions: [],
          };
          const nextVer = rushSlot.total_versions + 1;
          const targetRel = `05_VIDEOS_GENEREES/${p.clip_code}_${p.plan_id}_flow.mp4`;
          const inboxMatch =
            payload.source === "inbox"
              ? (flowInbox?.items ?? FIXTURE_FLOW_INBOX.items).find(
                  (it) => it.filename === payload.filename,
                )
              : undefined;
          const durSec = inboxMatch?.duration_sec ?? p.duree_cible_sec ?? p.duree_estimee_sec;
          const newEntry = {
            version: nextVer,
            label: `Google Flow · ${formatShortTimestampFr()}`,
            filename: `v00${nextVer}_${p.plan_id}_flow.mp4`,
            rel_path: `_versions/rushes/${p.plan_id}/v00${nextVer}.mp4`,
            sha256: `fixture-rush-${p.plan_id}-${nextVer}`,
            size_bytes: inboxMatch?.size_bytes ?? 2100000,
            created_at: new Date().toISOString(),
            metadata: {
              source: payload.source,
              source_filename: payload.filename,
              target_rel_path: targetRel,
              duration_sec: durSec,
            },
          };
          const nextVersions = [...rushSlot.versions, newEntry];
          return {
            ...p,
            has_flow_rush: true,
            flow_rush_rel_path: targetRel,
            flow_rush_media_url: null,
            video_source_url: null,
            duree_rush_reelle_sec: durSec,
            stale_rush: false,
            stale_lipsync: p.niveau_fabrication === "LIPSYNC_LOCAL" && p.has_lipsync ? true : p.stale_lipsync,
            has_before_after: Boolean(p.has_lipsync),
            versions: {
              keyframe: p.versions?.keyframe ?? {
                active_version: 0,
                active_index: 0,
                total_versions: 0,
                versions: [],
              },
              voice: p.versions?.voice ?? {
                active_version: 0,
                active_index: 0,
                total_versions: 0,
                versions: [],
              },
              rush: {
                active_version: nextVer,
                active_index: nextVersions.length - 1,
                total_versions: nextVersions.length,
                sha256: newEntry.sha256,
                versions: nextVersions,
              },
              lipsync: p.versions?.lipsync ?? {
                active_version: 0,
                active_index: 0,
                total_versions: 0,
                versions: [],
              },
            },
          };
        });
        commitFixtureDetail(selectedEpisodeId, { ...current, plans: nextPlans });
        return;
      }
      await apiImportClipRush(selectedProjectId, selectedEpisodeId, clipId, payload);
      await refreshDetailFromPc();
    },
    [commitFixtureDetail, episodeDetail, fixtureDetailsMap, flowInbox, isFixture, refreshDetailFromPc, selectedEpisodeId, selectedProjectId],
  );

  const acknowledgeClipLipsyncAction = useCallback(
    async (clipId: string): Promise<void> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return;
        }
        const nextPlans = current.plans.map((p) =>
          p.plan_id === clipId || p.clip_code === clipId
            ? { ...p, stale_lipsync: false }
            : p,
        );
        const targetIds = new Set(
          current.plans
            .filter((p) => p.plan_id === clipId || p.clip_code === clipId)
            .map((p) => p.plan_id),
        );
        const nextStaleIds = (current.stale_lipsync_plan_ids ?? []).filter(
          (id) => !targetIds.has(id),
        );
        commitFixtureDetail(selectedEpisodeId, {
          ...current,
          plans: nextPlans,
          stale_lipsync_plan_ids: nextStaleIds,
        });
        return;
      }
      await apiAcknowledgeClipLipsync(selectedProjectId, selectedEpisodeId, clipId);
      await refreshDetailFromPc();
    },
    [commitFixtureDetail, episodeDetail, fixtureDetailsMap, isFixture, refreshDetailFromPc, selectedEpisodeId, selectedProjectId],
  );

  const importClipLipsyncAction = useCallback(
    async (clipId: string, payload: ImportClipLipsyncPayload): Promise<void> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return;
        }
        const nextPlans = current.plans.map((p) => {
          if (p.plan_id !== clipId && p.clip_code !== clipId) {
            return p;
          }
          const lipsyncSlot = p.versions?.lipsync ?? {
            active_version: 0,
            active_index: 0,
            total_versions: 0,
            versions: [],
          };
          const nextVer = lipsyncSlot.total_versions + 1;
          const targetRel = `05b_LIPSYNC_PRETS/${p.clip_code}_${p.plan_id}_lipsync.mp4`;
          const newEntry = {
            version: nextVer,
            label: `Synchro · ${formatShortTimestampFr()}`,
            filename: `v00${nextVer}_${p.plan_id}_lipsync.mp4`,
            rel_path: `_versions/lipsync/${p.plan_id}/v00${nextVer}.mp4`,
            sha256: `fixture-lipsync-${p.plan_id}-${nextVer}`,
            size_bytes: 2100000,
            created_at: new Date().toISOString(),
            metadata: {
              source_filename: payload.filename,
              target_rel_path: targetRel,
            },
          };
          const nextVersions = [...lipsyncSlot.versions, newEntry];
          return {
            ...p,
            has_lipsync: true,
            stale_lipsync: false,
            lipsync_rel_path: targetRel,
            has_before_after: Boolean(p.has_flow_rush),
            versions: {
              keyframe: p.versions?.keyframe ?? {
                active_version: 0,
                active_index: 0,
                total_versions: 0,
                versions: [],
              },
              voice: p.versions?.voice ?? {
                active_version: 0,
                active_index: 0,
                total_versions: 0,
                versions: [],
              },
              rush: p.versions?.rush ?? {
                active_version: 0,
                active_index: 0,
                total_versions: 0,
                versions: [],
              },
              lipsync: {
                active_version: nextVer,
                active_index: nextVersions.length - 1,
                total_versions: nextVersions.length,
                sha256: newEntry.sha256,
                versions: nextVersions,
              },
            },
          };
        });
        const targetIds = new Set(
          current.plans
            .filter((p) => p.plan_id === clipId || p.clip_code === clipId)
            .map((p) => p.plan_id),
        );
        const nextStaleIds = (current.stale_lipsync_plan_ids ?? []).filter(
          (id) => !targetIds.has(id),
        );
        commitFixtureDetail(selectedEpisodeId, {
          ...current,
          plans: nextPlans,
          stale_lipsync_plan_ids: nextStaleIds,
        });
        return;
      }
      await apiImportClipLipsync(selectedProjectId, selectedEpisodeId, clipId, payload);
      await refreshDetailFromPc();
    },
    [commitFixtureDetail, episodeDetail, fixtureDetailsMap, isFixture, refreshDetailFromPc, selectedEpisodeId, selectedProjectId],
  );

  const selectClipRushVersionAction = useCallback(
    async (clipId: string, versionId: VersionSelectionInput): Promise<void> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return;
        }
        const patch = typeof versionId === "number" ? { active_index: versionId } : versionId;
        const nextPlans = current.plans.map((p) => {
          if (p.plan_id !== clipId && p.clip_code !== clipId) {
            return p;
          }
          const slot = p.versions?.rush;
          if (!slot || slot.versions.length === 0) {
            return p;
          }
          let idx = slot.active_index;
          if (typeof patch.active_index === "number") {
            idx = Math.max(0, Math.min(patch.active_index, slot.versions.length - 1));
          } else if (typeof patch.active_version === "number") {
            const found = slot.versions.findIndex((v) => v.version === patch.active_version);
            if (found >= 0) {
              idx = found;
            }
          }
          const chosen = slot.versions[idx];
          return {
            ...p,
            stale_rush: false,
            stale_lipsync: p.niveau_fabrication === "LIPSYNC_LOCAL" && p.has_lipsync ? true : p.stale_lipsync,
            versions: {
              keyframe: p.versions?.keyframe ?? {
                active_version: 0,
                active_index: 0,
                total_versions: 0,
                versions: [],
              },
              voice: p.versions?.voice ?? {
                active_version: 0,
                active_index: 0,
                total_versions: 0,
                versions: [],
              },
              rush: {
                ...slot,
                active_index: idx,
                active_version: chosen?.version ?? slot.active_version,
                sha256: chosen?.sha256 ?? slot.sha256,
              },
              lipsync: p.versions?.lipsync ?? {
                active_version: 0,
                active_index: 0,
                total_versions: 0,
                versions: [],
              },
            },
          };
        });
        commitFixtureDetail(selectedEpisodeId, { ...current, plans: nextPlans });
        return;
      }
      await apiSelectClipRushVersion(selectedProjectId, selectedEpisodeId, clipId, versionId);
      await refreshDetailFromPc();
    },
    [commitFixtureDetail, episodeDetail, fixtureDetailsMap, isFixture, refreshDetailFromPc, selectedEpisodeId, selectedProjectId],
  );

  const deleteClipRushVersionAction = useCallback(
    async (clipId: string, versionId: string | number): Promise<void> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return;
        }
        const targetPlan = current.plans.find(
          (p) => p.plan_id === clipId || p.clip_code === clipId,
        );
        if (!targetPlan) {
          return;
        }
        const slot = targetPlan.versions?.rush;
        if (!slot || slot.versions.length <= 1) {
          throw new CompanionHttpError(
            409,
            "Impossible de supprimer la prise vidéo unique.",
            "conflict",
          );
        }
        const vidStr = String(versionId).trim();
        const vidNum = vidStr.toLowerCase().startsWith("v")
          ? Number(vidStr.slice(1))
          : Number(vidStr);
        const nextVersions = slot.versions.filter((v) =>
          Number.isFinite(vidNum) && vidStr !== ""
            ? v.version !== vidNum
            : v.filename !== vidStr,
        );
        if (nextVersions.length === slot.versions.length) {
          throw new CompanionHttpError(404, "Prise vidéo introuvable.", "not_found");
        }
        const nextIdx = Math.max(0, Math.min(slot.active_index, nextVersions.length - 1));
        const chosen = nextVersions[nextIdx];
        const nextPlans = current.plans.map((p) => {
          if (p.plan_id !== targetPlan.plan_id) {
            return p;
          }
          return {
            ...p,
            versions: {
              keyframe: p.versions?.keyframe ?? {
                active_version: 0,
                active_index: 0,
                total_versions: 0,
                versions: [],
              },
              voice: p.versions?.voice ?? {
                active_version: 0,
                active_index: 0,
                total_versions: 0,
                versions: [],
              },
              rush: {
                ...slot,
                active_index: nextIdx,
                active_version: chosen?.version ?? 0,
                total_versions: nextVersions.length,
                sha256: chosen?.sha256 ?? slot.sha256,
                versions: nextVersions,
              },
              lipsync: p.versions?.lipsync ?? {
                active_version: 0,
                active_index: 0,
                total_versions: 0,
                versions: [],
              },
            },
          };
        });
        commitFixtureDetail(selectedEpisodeId, { ...current, plans: nextPlans });
        return;
      }
      await apiDeleteClipRushVersion(selectedProjectId, selectedEpisodeId, clipId, versionId);
      await refreshDetailFromPc();
    },
    [commitFixtureDetail, episodeDetail, fixtureDetailsMap, isFixture, refreshDetailFromPc, selectedEpisodeId, selectedProjectId],
  );

  const renderClipKenBurnsAction = useCallback(
    async (
      clipId: string,
      payload: RenderClipKenBurnsPayload = {},
    ): Promise<Job | null> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return null;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        const plan = current?.plans.find(
          (p) => p.plan_id === clipId || p.clip_code === clipId,
        );
        if (!current || !plan) {
          return null;
        }
        if (!plan.has_keyframe) {
          throw new CompanionHttpError(
            409,
            "Générez d'abord l'image clé de ce clip avant de créer l'image animée 2D.",
            "conflict",
          );
        }
        const motion = payload.motion ?? "zoom_in";
        const jobId = `job_fixture_kb_${Date.now()}`;
        trackedSessionJobIdsRef.current.add(jobId);
        const now = new Date().toISOString();
        const runningJob: Job = {
          job_id: jobId,
          action: "ken_burns_2d",
          kind: "ken_burns_2d",
          status: "RUNNING",
          resumable: false,
          cancellable: true,
          exit_code: null,
          created_at: now,
          started_at: now,
          finished_at: null,
          lines: ["Création de l'image animée 2D en cours..."],
          next_line: 1,
          result: null,
          error: null,
          metadata: {
            kind: "ken_burns_2d",
            project_id: selectedProjectId,
            episode_id: selectedEpisodeId,
            plan_id: plan.plan_id,
            clip_code: plan.clip_code,
            motion,
            progress_pct: 45,
            stage_label: "Rendu image animée 2D",
          },
        };
        setJobsData((prev) => ({ jobs: [runningJob, ...prev.jobs] }));

        const targetEpId = selectedEpisodeId;
        const timer = setTimeout(() => {
          fixtureJobTimersRef.current.delete(jobId);
          setFixtureDetailsMap((prevMap) => {
            const ep = prevMap[targetEpId] ?? current;
            const nextPlans = ep.plans.map((p) => {
              if (p.plan_id !== plan.plan_id) {
                return p;
              }
              const slot = p.versions?.rush ?? {
                active_version: 0,
                active_index: 0,
                total_versions: 0,
                versions: [],
              };
              const nextVer = slot.total_versions + 1;
              const targetRel = `05_VIDEOS_GENEREES/${p.clip_code}_${p.plan_id}_kenburns.mp4`;
              const durSec = payload.duration_sec ?? Math.max(4, p.duree_audio_reelle_sec || p.duree_estimee_sec);
              const newEntry = {
                version: nextVer,
                label: `Image animée 2D · ${formatShortTimestampFr()}`,
                filename: `v00${nextVer}_${p.plan_id}_kb.mp4`,
                rel_path: `_versions/rushes/${p.plan_id}/v00${nextVer}.mp4`,
                sha256: `fixture-kb-${p.plan_id}-${nextVer}`,
                size_bytes: 1650000,
                created_at: new Date().toISOString(),
                metadata: { source: "ken_burns_2d", motion, duration_sec: durSec },
              };
              const nextVersions = [...slot.versions, newEntry];
              return {
                ...p,
                niveau_fabrication: "KEN_BURNS_2D" as const,
                has_flow_rush: true,
                flow_rush_rel_path: targetRel,
                flow_rush_media_url: null,
                video_source_url: null,
                duree_rush_reelle_sec: durSec,
                stale_rush: false,
                versions: {
                  keyframe: p.versions?.keyframe ?? {
                    active_version: 0,
                    active_index: 0,
                    total_versions: 0,
                    versions: [],
                  },
                  voice: p.versions?.voice ?? {
                    active_version: 0,
                    active_index: 0,
                    total_versions: 0,
                    versions: [],
                  },
                  rush: {
                    active_version: nextVer,
                    active_index: nextVersions.length - 1,
                    total_versions: nextVersions.length,
                    sha256: newEntry.sha256,
                    versions: nextVersions,
                  },
                  lipsync: p.versions?.lipsync ?? {
                    active_version: 0,
                    active_index: 0,
                    total_versions: 0,
                    versions: [],
                  },
                },
              };
            });
            const readiness = computeVideoReadiness(nextPlans);
            const updated: EpisodeDetailResponse = {
              ...ep,
              plans: nextPlans,
              video_readiness: readiness,
              can_assemble_final: readiness.ready_for_assembly,
            };
            if (targetEpId === selectedEpisodeId) {
              setEpisodeDetail(updated);
            }
            return { ...prevMap, [targetEpId]: updated };
          });
          setJobsData((prev) => ({
            jobs: prev.jobs.map((j) =>
              j.job_id === jobId
                ? {
                    ...j,
                    status: "SUCCEEDED",
                    cancellable: false,
                    exit_code: 0,
                    finished_at: new Date().toISOString(),
                    lines: [...j.lines, "Image animée 2D créée."],
                  }
                : j,
            ),
          }));
        }, 120);
        fixtureJobTimersRef.current.set(jobId, timer);
        return runningJob;
      }

      const job = await apiRenderClipKenBurns(selectedProjectId, selectedEpisodeId, clipId, payload);
      trackedSessionJobIdsRef.current.add(job.job_id);
      setJobsData((prev) => ({ jobs: [job, ...prev.jobs.filter((j) => j.job_id !== job.job_id)] }));
      return job;
    },
    [episodeDetail, fixtureDetailsMap, isFixture, selectedEpisodeId, selectedProjectId],
  );

  const runClipLipsyncAction = useCallback(
    async (
      clipId: string,
      payload: RunClipLipsyncPayload = {},
    ): Promise<Job | null> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return null;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        const plan = current?.plans.find(
          (p) => p.plan_id === clipId || p.clip_code === clipId,
        );
        if (!current || !plan) {
          return null;
        }
        const hasVoice =
          plan.audio_rel_paths.length > 0 ||
          (plan.versions?.voice.total_versions ?? 0) > 0 ||
          Boolean(plan.dialogue?.trim() || plan.voix_off?.trim());
        if (!plan.has_flow_rush || !hasVoice) {
          throw new CompanionHttpError(
            409,
            "Ajoutez d'abord la vidéo source et la voix de ce clip.",
            "conflict",
          );
        }

        const effectiveSide = payload.face_side ?? plan.face_side ?? "center";
        const jobId = `job_fixture_ls_${Date.now()}`;
        trackedSessionJobIdsRef.current.add(jobId);
        const now = new Date().toISOString();
        const runningJob: Job = {
          job_id: jobId,
          action: "lipsync_local",
          kind: "lipsync_local",
          status: "RUNNING",
          resumable: false,
          cancellable: true,
          exit_code: null,
          created_at: now,
          started_at: now,
          finished_at: null,
          lines: ["Synchronisation du visage en cours sur votre PC..."],
          next_line: 1,
          result: null,
          error: null,
          metadata: {
            kind: "lipsync_local",
            mode: "single",
            project_id: selectedProjectId,
            episode_id: selectedEpisodeId,
            plan_id: plan.plan_id,
            clip_code: plan.clip_code,
            progress_pct: 48,
            stage_label: `Clip 1/1 (${plan.clip_code}) · Segment 4/13`,
            sub_progress_pct: 56,
            sub_stage_label: "Inférence segment 4/13 : étape 14/25",
          },
        };
        setJobsData((prev) => ({ jobs: [runningJob, ...prev.jobs] }));

        const targetEpId = selectedEpisodeId;
        const timer = setTimeout(() => {
          fixtureJobTimersRef.current.delete(jobId);
          setFixtureDetailsMap((prevMap) => {
            const ep = prevMap[targetEpId] ?? current;
            const nextPlans = ep.plans.map((p) => {
              if (p.plan_id !== plan.plan_id) {
                return p;
              }
              const slot = p.versions?.lipsync ?? {
                active_version: 0,
                active_index: 0,
                total_versions: 0,
                versions: [],
              };
              const nextVer = slot.total_versions + 1;
              const targetRel = `05b_LIPSYNC_PRETS/${p.clip_code}_${p.plan_id}_lipsync.mp4`;
              const newEntry = {
                version: nextVer,
                label: `Synchro labiale · ${formatShortTimestampFr()}`,
                filename: `v00${nextVer}_${p.plan_id}_lipsync.mp4`,
                rel_path: `_versions/lipsync/${p.plan_id}/v00${nextVer}.mp4`,
                sha256: `fixture-ls-${p.plan_id}-${nextVer}`,
                size_bytes: 2250000,
                created_at: new Date().toISOString(),
                metadata: { face_side: effectiveSide, mock_ai: true },
              };
              const nextVersions = [...slot.versions, newEntry];
              return {
                ...p,
                face_side: effectiveSide,
                has_lipsync: true,
                lipsync_rel_path: targetRel,
                lipsync_media_url: null,
                lipsync_url: null,
                has_before_after: Boolean(p.has_flow_rush),
                stale_lipsync: false,
                lipsync_qc_verdict: "PASS",
                statut_sync: p.statut_sync === "A_REGENERER" ? "OK" : p.statut_sync,
                versions: {
                  keyframe: p.versions?.keyframe ?? {
                    active_version: 0,
                    active_index: 0,
                    total_versions: 0,
                    versions: [],
                  },
                  voice: p.versions?.voice ?? {
                    active_version: 0,
                    active_index: 0,
                    total_versions: 0,
                    versions: [],
                  },
                  rush: p.versions?.rush ?? {
                    active_version: 0,
                    active_index: 0,
                    total_versions: 0,
                    versions: [],
                  },
                  lipsync: {
                    active_version: nextVer,
                    active_index: nextVersions.length - 1,
                    total_versions: nextVersions.length,
                    sha256: newEntry.sha256,
                    versions: nextVersions,
                  },
                },
              };
            });
            const readiness = computeVideoReadiness(nextPlans);
            const missingLipsyncIds = nextPlans
              .filter((p) => !p.is_cut && p.lipsync_required && !p.has_lipsync)
              .map((p) => p.plan_id);
            const staleLipsyncIds = nextPlans
              .filter((p) => !p.is_cut && p.lipsync_required && p.has_lipsync && p.stale_lipsync)
              .map((p) => p.plan_id);
            const updated: EpisodeDetailResponse = {
              ...ep,
              plans: nextPlans,
              video_readiness: readiness,
              missing_lipsync_plan_ids: missingLipsyncIds,
              stale_lipsync_plan_ids: staleLipsyncIds,
              can_assemble_final: readiness.ready_for_assembly,
            };
            if (targetEpId === selectedEpisodeId) {
              setEpisodeDetail(updated);
            }
            return { ...prevMap, [targetEpId]: updated };
          });
      setFixtureFilmStatesMap((prevFilmMap) => {
              const fs = prevFilmMap[targetEpId];
              if (!fs) {
                return prevFilmMap;
              }
              const nextBlocking = fs.blocking_lipsync_clips.filter(
                (b) => b.plan_id !== plan.plan_id && b.clip_code !== plan.clip_code,
              );
              const nextFs: FilmStateResponse = {
                ...fs,
                blocking_lipsync_clips: nextBlocking,
                can_render_final: nextBlocking.length === 0,
              };
              if (targetEpId === selectedEpisodeId) {
                setFilmState(nextFs);
              }
              return { ...prevFilmMap, [targetEpId]: nextFs };
            });
            setLastRenderBlockedError(null);
            setJobsData((prev) => ({
            jobs: prev.jobs.map((j) =>
              j.job_id === jobId
                ? {
                    ...j,
                    status: "SUCCEEDED",
                    cancellable: false,
                    exit_code: 0,
                    finished_at: new Date().toISOString(),
                    lines: [...j.lines, "Synchronisation du visage terminée."],
                  }
                : j,
            ),
          }));
        }, 120);
        fixtureJobTimersRef.current.set(jobId, timer);
        return runningJob;
      }

      const job = await apiRunClipLipsync(selectedProjectId, selectedEpisodeId, clipId, payload);
      trackedSessionJobIdsRef.current.add(job.job_id);
      setJobsData((prev) => ({ jobs: [job, ...prev.jobs.filter((j) => j.job_id !== job.job_id)] }));
      return job;
    },
    [episodeDetail, fixtureDetailsMap, isFixture, selectedEpisodeId, selectedProjectId],
  );

  const runEpisodeLipsyncBatchAction = useCallback(
    async (payload: RunEpisodeLipsyncBatchPayload = {}): Promise<Job | null> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return null;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return null;
        }
        const targets: EpisodePlan[] = [];
        const eligibleClipCodes: string[] = [];
        const skippedPlanIds: string[] = [];
        const skippedReasons: Record<string, string> = {};
        const missingPrereqs: string[] = [];
        const explicitFilter = payload.clip_ids ? new Set(payload.clip_ids) : null;

        for (const p of current.plans) {
          if (p.is_cut) {
            skippedReasons[p.clip_code] = "Clip écarté du montage.";
            continue;
          }
          if (explicitFilter && !explicitFilter.has(p.plan_id) && !explicitFilter.has(p.clip_code)) {
            skippedReasons[p.clip_code] = "Non sélectionné dans la demande.";
            continue;
          }
          if (p.niveau_fabrication !== "LIPSYNC_LOCAL" && !p.lipsync_required) {
            skippedReasons[p.clip_code] = "Synchro labiale non requise pour ce clip.";
            continue;
          }
          const needsRender = Boolean(payload.force) || !p.has_lipsync || p.stale_lipsync || p.stale_rush;
          if (!needsRender) {
            skippedPlanIds.push(p.plan_id);
            skippedReasons[p.clip_code] = "Synchro labiale déjà à jour.";
            continue;
          }
          if (!p.has_flow_rush) {
            const reason = "Vidéo source manquante.";
            skippedReasons[p.clip_code] = reason;
            missingPrereqs.push(`${p.clip_code} : ${reason}`);
            continue;
          }
          const hasVoice =
            p.audio_rel_paths.length > 0 ||
            Boolean(p.dialogue?.trim()) ||
            Boolean(p.voix_off?.trim());
          if (!hasVoice) {
            const reason = "Voix manquante.";
            skippedReasons[p.clip_code] = reason;
            missingPrereqs.push(`${p.clip_code} : ${reason}`);
            continue;
          }
          eligibleClipCodes.push(p.clip_code);
          targets.push(p);
        }

        if (targets.length === 0) {
          const errMsg =
            missingPrereqs.length > 0
              ? `Prérequis manquants pour la synchronisation : ${missingPrereqs.join(" ; ")}`
              : "Aucun clip éligible pour le lot : tous les visages requis sont déjà à jour ou absents.";
          throw new CompanionHttpError(409, errMsg, "conflict", {
            error: "conflict",
            message: errMsg,
            eligible_clip_codes: [],
            skipped_plan_ids: skippedPlanIds,
            skipped_reasons: skippedReasons,
          });
        }

        const jobId = `job_fixture_ls_batch_${Date.now()}`;
        trackedSessionJobIdsRef.current.add(jobId);
        const now = new Date().toISOString();
        const runningJob: Job = {
          job_id: jobId,
          action: "lipsync_local",
          kind: "lipsync_local",
          status: "RUNNING",
          resumable: false,
          cancellable: true,
          exit_code: null,
          created_at: now,
          started_at: now,
          finished_at: null,
          lines: [`Synchronisation de ${targets.length} visage(s) en cours...`],
          next_line: 1,
          result: null,
          error: null,
          metadata: {
            kind: "lipsync_local",
            mode: "batch",
            project_id: selectedProjectId,
            episode_id: selectedEpisodeId,
            target_count: targets.length,
            eligible_clip_codes: eligibleClipCodes,
            skipped_reasons: skippedReasons,
            progress_pct: 40,
            stage_label: `Clip 1/${targets.length} (${eligibleClipCodes[0] ?? ""}) · Segment 4/13`,
            sub_progress_pct: 56,
            sub_stage_label: "Inférence segment 4/13 : étape 14/25",
          },
        };
        setJobsData((prev) => ({ jobs: [runningJob, ...prev.jobs] }));

        const targetIds = new Set(targets.map((p) => p.plan_id));
        const targetEpId = selectedEpisodeId;
        const timer = setTimeout(() => {
          fixtureJobTimersRef.current.delete(jobId);
          setFixtureDetailsMap((prevMap) => {
            const ep = prevMap[targetEpId] ?? current;
            const nextPlans = ep.plans.map((p) => {
              if (!targetIds.has(p.plan_id)) {
                return p;
              }
              const slot = p.versions?.lipsync ?? {
                active_version: 0,
                active_index: 0,
                total_versions: 0,
                versions: [],
              };
              const nextVer = slot.total_versions + 1;
              const targetRel = `05b_LIPSYNC_PRETS/${p.clip_code}_${p.plan_id}_lipsync.mp4`;
              const newEntry = {
                version: nextVer,
                label: `Synchro labiale · ${formatShortTimestampFr()}`,
                filename: `v00${nextVer}_${p.plan_id}_lipsync.mp4`,
                rel_path: `_versions/lipsync/${p.plan_id}/v00${nextVer}.mp4`,
                sha256: `fixture-ls-batch-${p.plan_id}-${nextVer}`,
                size_bytes: 2260000,
                created_at: new Date().toISOString(),
                metadata: { face_side: p.face_side ?? "center", mock_ai: true },
              };
              const nextVersions = [...slot.versions, newEntry];
              return {
                ...p,
                has_lipsync: true,
                lipsync_rel_path: targetRel,
                lipsync_media_url: null,
                lipsync_url: null,
                has_before_after: Boolean(p.has_flow_rush),
                stale_lipsync: false,
                lipsync_qc_verdict: "PASS",
                statut_sync: p.statut_sync === "A_REGENERER" ? "OK" : p.statut_sync,
                versions: {
                  keyframe: p.versions?.keyframe ?? {
                    active_version: 0,
                    active_index: 0,
                    total_versions: 0,
                    versions: [],
                  },
                  voice: p.versions?.voice ?? {
                    active_version: 0,
                    active_index: 0,
                    total_versions: 0,
                    versions: [],
                  },
                  rush: p.versions?.rush ?? {
                    active_version: 0,
                    active_index: 0,
                    total_versions: 0,
                    versions: [],
                  },
                  lipsync: {
                    active_version: nextVer,
                    active_index: nextVersions.length - 1,
                    total_versions: nextVersions.length,
                    sha256: newEntry.sha256,
                    versions: nextVersions,
                  },
                },
              };
            });
            const readiness = computeVideoReadiness(nextPlans);
            const missingLipsyncIds = nextPlans
              .filter((p) => !p.is_cut && p.lipsync_required && !p.has_lipsync)
              .map((p) => p.plan_id);
            const staleLipsyncIds = nextPlans
              .filter((p) => !p.is_cut && p.lipsync_required && p.has_lipsync && p.stale_lipsync)
              .map((p) => p.plan_id);
            const updated: EpisodeDetailResponse = {
              ...ep,
              plans: nextPlans,
              video_readiness: readiness,
              missing_lipsync_plan_ids: missingLipsyncIds,
              stale_lipsync_plan_ids: staleLipsyncIds,
              can_assemble_final: readiness.ready_for_assembly,
            };
            if (targetEpId === selectedEpisodeId) {
              setEpisodeDetail(updated);
            }
            return { ...prevMap, [targetEpId]: updated };
          });
          setFixtureFilmStatesMap((prevFilmMap) => {
              const fs = prevFilmMap[targetEpId];
              if (!fs) {
                return prevFilmMap;
              }
              const nextBlocking = fs.blocking_lipsync_clips.filter(
                (b) => !targetIds.has(b.plan_id),
              );
              const nextFs: FilmStateResponse = {
                ...fs,
                blocking_lipsync_clips: nextBlocking,
                can_render_final: nextBlocking.length === 0,
              };
              if (targetEpId === selectedEpisodeId) {
                setFilmState(nextFs);
              }
              return { ...prevFilmMap, [targetEpId]: nextFs };
            });
            setLastRenderBlockedError(null);
            setJobsData((prev) => ({
            jobs: prev.jobs.map((j) =>
              j.job_id === jobId
                ? {
                    ...j,
                    status: "SUCCEEDED",
                    cancellable: false,
                    exit_code: 0,
                    finished_at: new Date().toISOString(),
                    lines: [...j.lines, "Lot de synchronisation des visages terminé."],
                  }
                : j,
            ),
          }));
        }, 120);
        fixtureJobTimersRef.current.set(jobId, timer);
        return runningJob;
      }

      const job = await apiRunEpisodeLipsyncBatch(selectedProjectId, selectedEpisodeId, payload);
      trackedSessionJobIdsRef.current.add(job.job_id);
      setJobsData((prev) => ({ jobs: [job, ...prev.jobs.filter((j) => j.job_id !== job.job_id)] }));
      return job;
    },
    [episodeDetail, fixtureDetailsMap, isFixture, selectedEpisodeId, selectedProjectId],
  );

  const runSceneMissingKeyframesBatch = useCallback(
    async (
      sceneId: string,
      payload: StartSceneMissingKeyframesBatchPayload = {},
    ): Promise<Job | null> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return null;
      }
      const normalizedSceneId = sceneId.trim().toUpperCase();
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return null;
        }
        const existingActive = jobsData.jobs.find(
          (j) =>
            j.action === "scene_keyframes_batch" &&
            j.metadata?.episode_id === selectedEpisodeId &&
            (j.status === "QUEUED" || j.status === "RUNNING"),
        );
        if (existingActive) {
          const msg = `Un lot de génération d'images clés est déjà en cours sur cet épisode (${existingActive.job_id}).`;
          throw new CompanionHttpError(409, msg, "conflict", {
            error: "conflict",
            message: msg,
            active_job_id: existingActive.job_id,
            scene_id: normalizedSceneId,
            eligible_clip_codes: [],
            skipped_plan_ids: [],
            skipped_reasons: {},
          });
        }

        const targets: EpisodePlan[] = [];
        const eligibleClipCodes: string[] = [];
        const eligiblePlanIds: string[] = [];
        const skippedPlanIds: string[] = [];
        const skippedReasons: Record<string, string> = {};

        for (const p of current.plans) {
          if (p.scene_id.trim().toUpperCase() !== normalizedSceneId) {
            continue;
          }
          if (p.is_cut || p.statut_sync.trim().toUpperCase() === "COUPE") {
            skippedPlanIds.push(p.plan_id);
            skippedReasons[p.clip_code] = "Clip coupé (exclu du montage).";
            continue;
          }
          if (p.has_keyframe) {
            skippedPlanIds.push(p.plan_id);
            skippedReasons[p.clip_code] = "Image clé déjà présente.";
            continue;
          }
          eligibleClipCodes.push(p.clip_code);
          eligiblePlanIds.push(p.plan_id);
          targets.push(p);
        }

        if (targets.length === 0) {
          const errMsg = `Aucune image clé manquante sur la scène ${normalizedSceneId} : tous les clips actifs possèdent déjà une image clé.`;
          throw new CompanionHttpError(409, errMsg, "conflict", {
            error: "conflict",
            message: errMsg,
            scene_id: normalizedSceneId,
            eligible_clip_codes: [],
            skipped_plan_ids: skippedPlanIds,
            skipped_reasons: skippedReasons,
          });
        }

        const jobId = `job_fixture_kf_batch_${Date.now()}`;
        trackedSessionJobIdsRef.current.add(jobId);
        const now = new Date().toISOString();
        const runningJob: Job = {
          job_id: jobId,
          action: "scene_keyframes_batch",
          kind: "scene_keyframes_batch",
          status: "RUNNING",
          resumable: false,
          cancellable: true,
          exit_code: null,
          created_at: now,
          started_at: now,
          finished_at: null,
          lines: [
            `Lot images clés (${normalizedSceneId}) : ${targets.length} clip(s) à générer (${eligibleClipCodes.join(", ")}), ${skippedPlanIds.length} ignoré(s).`,
          ],
          next_line: 1,
          result: null,
          error: null,
          metadata: {
            kind: "scene_keyframes_batch",
            mode: "batch",
            project_id: selectedProjectId,
            episode_id: selectedEpisodeId,
            scene_id: normalizedSceneId,
            target_count: targets.length,
            completed: 0,
            total: targets.length,
            current_clip_id: eligiblePlanIds[0] ?? null,
            current_clip_code: eligibleClipCodes[0] ?? null,
            skipped_count: skippedPlanIds.length,
            eligible_clip_codes: eligibleClipCodes,
            eligible_plan_ids: eligiblePlanIds,
            skipped_plan_ids: skippedPlanIds,
            skipped_reasons: skippedReasons,
            progress_pct: 40,
            stage_label: `Image clé 1/${targets.length} (${eligibleClipCodes[0] ?? ""})`,
          },
        };
        setJobsData((prev) => ({ jobs: [runningJob, ...prev.jobs] }));

        const targetIds = new Set(eligiblePlanIds);
        const targetEpId = selectedEpisodeId;
        const timer = setTimeout(() => {
          fixtureJobTimersRef.current.delete(jobId);
          setFixtureDetailsMap((prevMap) => {
            const ep = prevMap[targetEpId] ?? current;
            const nextPlans = ep.plans.map((p) => {
              if (!targetIds.has(p.plan_id)) {
                return p;
              }
              const slot = p.versions?.keyframe ?? {
                active_version: 0,
                active_index: 0,
                total_versions: 0,
                versions: [],
              };
              const nextVer = slot.total_versions + 1;
              const svgUrl = createCinemaPlaceholderSvg(
                `${p.clip_code} · Essai ${nextVer}`,
                p.scene_id,
                nextVer % 2 === 0 ? "#38BDF8" : "#F59E0B",
              );
              const newEntry = {
                version: nextVer,
                label: `Essai ${nextVer}`,
                filename: `v00${nextVer}_${p.plan_id}.png`,
                rel_path: `_versions/keyframes/${p.plan_id}/v00${nextVer}.png`,
                sha256: `fixture-kf-batch-${p.plan_id}-${nextVer}`,
                size_bytes: 3600,
                created_at: new Date().toISOString(),
                metadata: { mock_ai: true, scene_id: normalizedSceneId },
                media_url: svgUrl,
              };
              const nextVersions = [...slot.versions, newEntry];
              return {
                ...p,
                has_keyframe: true,
                keyframe_media_url: svgUrl,
                stale_rush: p.has_flow_rush ? true : p.stale_rush,
                versions: {
                  ...p.versions,
                  keyframe: {
                    active_version: nextVer,
                    active_index: nextVersions.length - 1,
                    total_versions: nextVersions.length,
                    sha256: newEntry.sha256,
                    versions: nextVersions,
                  },
                  voice: p.versions?.voice ?? {
                    active_version: 0,
                    active_index: 0,
                    total_versions: 0,
                    versions: [],
                  },
                },
              };
            });
            const updated: EpisodeDetailResponse = {
              ...ep,
              plans: nextPlans,
            };
            if (targetEpId === selectedEpisodeId) {
              setEpisodeDetail(updated);
            }
            return { ...prevMap, [targetEpId]: updated };
          });
          setJobsData((prev) => ({
            jobs: prev.jobs.map((j) =>
              j.job_id === jobId
                ? {
                    ...j,
                    status: "SUCCEEDED",
                    cancellable: false,
                    exit_code: 0,
                    finished_at: new Date().toISOString(),
                    metadata: {
                      ...j.metadata,
                      completed: targets.length,
                      progress_pct: 100,
                      stage_label: "Terminé",
                      current_clip_id: null,
                      current_clip_code: null,
                    },
                    lines: [
                      ...j.lines,
                      ...eligibleClipCodes.map(
                        (code, i) => `Image clé générée pour ${code} (${eligiblePlanIds[i] ?? ""}).`,
                      ),
                    ],
                  }
                : j,
            ),
          }));
        }, 120);
        fixtureJobTimersRef.current.set(jobId, timer);
        return runningJob;
      }

      const job = await apiStartSceneMissingKeyframesBatch(
        selectedProjectId,
        selectedEpisodeId,
        normalizedSceneId,
        payload,
      );
      trackedSessionJobIdsRef.current.add(job.job_id);
      setJobsData((prev) => ({ jobs: [job, ...prev.jobs.filter((j) => j.job_id !== job.job_id)] }));
      return job;
    },
    [episodeDetail, fixtureDetailsMap, isFixture, jobsData.jobs, selectedEpisodeId, selectedProjectId],
  );

  const selectClipLipsyncVersionAction = useCallback(
    async (clipId: string, versionId: VersionSelectionInput): Promise<void> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return;
        }
        const patch = typeof versionId === "number" ? { active_index: versionId } : versionId;
        const nextPlans = current.plans.map((p) => {
          if (p.plan_id !== clipId && p.clip_code !== clipId) {
            return p;
          }
          const slot = p.versions?.lipsync;
          if (!slot || slot.versions.length === 0) {
            return p;
          }
          let idx = slot.active_index;
          if (typeof patch.active_index === "number") {
            idx = Math.max(0, Math.min(patch.active_index, slot.versions.length - 1));
          } else if (typeof patch.active_version === "number") {
            const found = slot.versions.findIndex((v) => v.version === patch.active_version);
            if (found >= 0) {
              idx = found;
            }
          }
          const chosen = slot.versions[idx];
          return {
            ...p,
            stale_lipsync: false,
            has_before_after: Boolean(p.has_flow_rush),
            versions: {
              keyframe: p.versions?.keyframe ?? {
                active_version: 0,
                active_index: 0,
                total_versions: 0,
                versions: [],
              },
              voice: p.versions?.voice ?? {
                active_version: 0,
                active_index: 0,
                total_versions: 0,
                versions: [],
              },
              rush: p.versions?.rush ?? {
                active_version: 0,
                active_index: 0,
                total_versions: 0,
                versions: [],
              },
              lipsync: {
                ...slot,
                active_index: idx,
                active_version: chosen?.version ?? slot.active_version,
                sha256: chosen?.sha256 ?? slot.sha256,
              },
            },
          };
        });
        commitFixtureDetail(selectedEpisodeId, { ...current, plans: nextPlans });
        return;
      }
      await apiSelectClipLipsyncVersion(selectedProjectId, selectedEpisodeId, clipId, versionId);
      await refreshDetailFromPc();
    },
    [commitFixtureDetail, episodeDetail, fixtureDetailsMap, isFixture, refreshDetailFromPc, selectedEpisodeId, selectedProjectId],
  );

  // --- J5b Actions (Film final, garde-fou 409, clôture 3 issues, Corbeille Windows & réouverture Option A) ---

  const refreshFilmAndClosureAction = useCallback(async (): Promise<void> => {
    if (!selectedProjectId || !selectedEpisodeId) {
      return;
    }
    if (isFixture || connectionState !== "connected_pc") {
      return;
    }
    const [freshFilm, freshClosure, freshDetail] = await Promise.all([
      apiFetchEpisodeFilmState(selectedProjectId, selectedEpisodeId).catch(() => null),
      apiFetchEpisodeClosureState(selectedProjectId, selectedEpisodeId).catch(() => null),
      fetchEpisodeDetail(selectedProjectId, selectedEpisodeId).catch(() => null),
    ]);
    if (freshFilm) {
      setFilmState(freshFilm);
    }
    if (freshClosure) {
      setClosureState(freshClosure);
    }
    if (freshDetail) {
      setEpisodeDetail(freshDetail);
    }
  }, [connectionState, isFixture, selectedEpisodeId, selectedProjectId]);

  const clearRenderBlockedError = useCallback(() => {
    setLastRenderBlockedError(null);
  }, []);

  const resolveFixtureBlockingClipsAction = useCallback(() => {
    if (!isFixture || !selectedEpisodeId) {
      return;
    }
    setFixtureFilmStatesMap((prev) => {
      const current = prev[selectedEpisodeId];
      if (!current) {
        return prev;
      }
      const next: FilmStateResponse = {
        ...current,
        blocking_lipsync_clips: [],
        can_render_final: true,
      };
      setFilmState(next);
      return { ...prev, [selectedEpisodeId]: next };
    });
    const currentDetail = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
    if (currentDetail) {
      const nextPlans = currentDetail.plans.map((p) =>
        p.stale_lipsync || (p.lipsync_required && !p.has_lipsync)
          ? {
              ...p,
              has_lipsync: true,
              stale_lipsync: false,
              stale_rush: false,
              statut_sync: p.statut_sync === "A_REGENERER" ? "OK" : p.statut_sync,
              lipsync_rel_path:
                p.lipsync_rel_path ?? `05b_LIPSYNC_PRETS/${p.clip_code}_${p.plan_id}_lipsync.mp4`,
              has_before_after: Boolean(p.has_flow_rush),
            }
          : p,
      );
      commitFixtureDetail(selectedEpisodeId, { ...currentDetail, plans: nextPlans });
    }
    setLastRenderBlockedError(null);
  }, [commitFixtureDetail, episodeDetail, fixtureDetailsMap, isFixture, selectedEpisodeId]);

  const startRenderPreviewAction = useCallback(
    async (payload: RenderOptionsPayload = {}): Promise<Job | null> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return null;
      }
      if (isFixture) {
        const currentFilm = fixtureFilmStatesMap[selectedEpisodeId] ?? filmState;
        const normalizedSceneId = payload.scene_id?.trim().toUpperCase() || null;
        const jobId = `job_fixture_preview_${normalizedSceneId ? `${normalizedSceneId}_` : ""}${Date.now()}`;
        trackedSessionJobIdsRef.current.add(jobId);
        const now = new Date().toISOString();
        const runningJob: Job = {
          job_id: jobId,
          action: "render_preview",
          kind: "render_preview",
          status: "RUNNING",
          resumable: false,
          cancellable: true,
          exit_code: null,
          created_at: now,
          started_at: now,
          finished_at: null,
          lines: [
            normalizedSceneId
              ? `Assemblage de l'aperçu de la scène ${normalizedSceneId} en cours...`
              : "Assemblage de l'aperçu rapide en cours...",
          ],
          next_line: 1,
          result: null,
          error: null,
          metadata: {
            project_id: selectedProjectId,
            episode_id: selectedEpisodeId,
            apercu: true,
            no_music: Boolean(payload.no_music),
            ...(normalizedSceneId ? { scene_id: normalizedSceneId } : {}),
            progress_pct: 55,
            stage_label: normalizedSceneId
              ? `Aperçu scène ${normalizedSceneId}`
              : "Assemblage des scènes",
          },
        };
        setJobsData((prev) => ({ jobs: [runningJob, ...prev.jobs] }));

        const targetEpId = selectedEpisodeId;
        const timer = setTimeout(() => {
          fixtureJobTimersRef.current.delete(jobId);
          const animaticCount = currentFilm?.animatic_preview_summary?.animatic_clips_count ?? 0;
          const animaticCodes = currentFilm?.animatic_preview_summary?.animatic_clip_codes ?? [];
          setFixtureFilmStatesMap((prevMap) => {
            const fs = prevMap[targetEpId] ?? currentFilm;
            if (!fs) {
              return prevMap;
            }
            const nextPreview = normalizedSceneId
              ? fs.preview
              : {
                  filename: `${targetEpId}_APERCU.mp4`,
                  rel_path: `04_RUSHS_PRETS_FLOW/${targetEpId}_APERCU.mp4`,
                  media_url: "",
                  size_bytes: 5120000,
                };
            const existingScenePreviews = fs.scene_previews ?? [];
            const nextScenePreviews = normalizedSceneId
              ? [
                  ...existingScenePreviews.filter(
                    (sp) => sp.scene_id.toUpperCase() !== normalizedSceneId,
                  ),
                  {
                    scene_id: normalizedSceneId,
                    filename: `${targetEpId}_APERCU_${normalizedSceneId}.mp4`,
                    rel_path: `04_RUSHS_PRETS_FLOW/scenes_previews/${targetEpId}_APERCU_${normalizedSceneId}.mp4`,
                    media_url: "",
                    size_bytes: 1850000,
                  },
                ].sort((a, b) => a.scene_id.localeCompare(b.scene_id))
              : existingScenePreviews;
            const nextFs: FilmStateResponse = {
              ...fs,
              preview: nextPreview,
              scene_previews: nextScenePreviews,
              scenes_cache: {
                ...fs.scenes_cache,
                exists: true,
                cached_scene_count: Math.max(fs.scenes_cache.cached_scene_count, fs.chapters.length || 1),
              },
            };
            if (targetEpId === selectedEpisodeId) {
              setFilmState(nextFs);
            }
            return { ...prevMap, [targetEpId]: nextFs };
          });
          setJobsData((prev) => ({
            jobs: prev.jobs.map((j) =>
              j.job_id === jobId
                ? {
                    ...j,
                    status: "SUCCEEDED",
                    cancellable: false,
                    exit_code: 0,
                    finished_at: new Date().toISOString(),
                    result: {
                      ...(normalizedSceneId ? { scene_id: normalizedSceneId } : {}),
                      animatic_clips_count: animaticCount,
                      animatic_clip_codes: animaticCodes,
                    },
                    lines: [
                      ...j.lines,
                      normalizedSceneId
                        ? `Aperçu de la scène ${normalizedSceneId} terminé.`
                        : "Aperçu rapide terminé.",
                    ],
                  }
                : j,
            ),
          }));
        }, 120);
        fixtureJobTimersRef.current.set(jobId, timer);
        return runningJob;
      }

      const job = await apiStartRenderPreview(selectedProjectId, selectedEpisodeId, payload);
      trackedSessionJobIdsRef.current.add(job.job_id);
      setJobsData((prev) => ({ jobs: [job, ...prev.jobs.filter((j) => j.job_id !== job.job_id)] }));
      return job;
    },
    [filmState, fixtureFilmStatesMap, isFixture, selectedEpisodeId, selectedProjectId],
  );

  const startScenePreviewRenderAction = useCallback(
    async (
      sceneId: string,
      payload: Omit<RenderOptionsPayload, "scene_id"> = {},
    ): Promise<Job | null> => {
      const normalizedScene = sceneId.trim().toUpperCase();
      if (!selectedProjectId || !selectedEpisodeId || !normalizedScene) {
        return null;
      }
      if (isFixture) {
        return startRenderPreviewAction({ ...payload, scene_id: normalizedScene });
      }
      const job = await apiStartScenePreviewRender(
        selectedProjectId,
        selectedEpisodeId,
        normalizedScene,
        payload,
      );
      trackedSessionJobIdsRef.current.add(job.job_id);
      setJobsData((prev) => ({ jobs: [job, ...prev.jobs.filter((j) => j.job_id !== job.job_id)] }));
      return job;
    },
    [isFixture, selectedEpisodeId, selectedProjectId, startRenderPreviewAction],
  );

  const startRenderFinalAction = useCallback(
    async (payload: RenderOptionsPayload = {}): Promise<Job | null> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return null;
      }
      setLastRenderBlockedError(null);
      if (isFixture) {
        const currentFilm = fixtureFilmStatesMap[selectedEpisodeId] ?? filmState;
        const currentDetail = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!currentFilm) {
          return null;
        }
        const effectiveMode =
          currentFilm.default_fabrication_mode ??
          currentDetail?.default_fabrication_mode ??
          currentDetail?.project_default_fabrication_mode ??
          "ANIMATION_FLOW";
        const isSceneComplete = effectiveMode === "SCENE_COMPLETE_IA";
        if (isSceneComplete) {
          if ((currentFilm.blocking_scene_complete ?? []).length > 0) {
            throw new Error(
              "Au moins une scène active n'a pas encore de rush vidéo. Ajoutez un rush dans Montage avant d'assembler le film final.",
            );
          }
        } else if (currentFilm.blocking_lipsync_clips.length > 0) {
          const blockedPayload: RenderFinal409Error = {
            error: "lipsync_required_or_stale",
            message: `Assemblage final bloqué : synchronisation du visage manquante ou obsolète pour ${currentFilm.blocking_lipsync_clips.map((c) => c.clip_code).join(", ")}.`,
            clip_codes: currentFilm.blocking_lipsync_clips.map((c) => c.clip_code),
            blocking_clips: currentFilm.blocking_lipsync_clips,
            qc_lipsync_is_blocking: false,
          };
          setLastRenderBlockedError(blockedPayload);
          throw new RenderFinalBlockedError(blockedPayload);
        }

        const jobId = `job_fixture_final_${Date.now()}`;
        trackedSessionJobIdsRef.current.add(jobId);
        const now = new Date().toISOString();
        const runningJob: Job = {
          job_id: jobId,
          action: "render_final",
          kind: "render_final",
          status: "RUNNING",
          resumable: false,
          cancellable: true,
          exit_code: null,
          created_at: now,
          started_at: now,
          finished_at: null,
          lines: ["Assemblage du film final en cours..."],
          next_line: 1,
          result: null,
          error: null,
          metadata: {
            project_id: selectedProjectId,
            episode_id: selectedEpisodeId,
            apercu: false,
            no_music: Boolean(payload.no_music),
            progress_pct: 62,
            stage_label: "Mixage audio et encodage final",
          },
        };
        setJobsData((prev) => ({ jobs: [runningJob, ...prev.jobs] }));

        const targetEpId = selectedEpisodeId;
        const timer = setTimeout(() => {
          fixtureJobTimersRef.current.delete(jobId);
          const nextVer =
            (currentFilm.renders.reduce((m, r) => Math.max(m, r.version_number), 0) || 0) + 1;
          const relPath = `04_RUSHS_PRETS_FLOW/${targetEpId}_FINAL_V${nextVer}.mp4`;
          const newRender = {
            version_label: `V${nextVer}`,
            version_number: nextVer,
            filename: `${targetEpId}_FINAL_V${nextVer}.mp4`,
            rel_path: relPath,
            media_url: "",
            size_bytes: 18950000,
            is_latest: true,
          };
          setFixtureFilmStatesMap((prevMap) => {
            const fs = prevMap[targetEpId] ?? currentFilm;
            const updatedRenders = [
              newRender,
              ...fs.renders.map((r) => ({ ...r, is_latest: false })),
            ];
            const nextFs: FilmStateResponse = {
              ...fs,
              latest_final_rel_path: relPath,
              renders: updatedRenders,
            };
            if (targetEpId === selectedEpisodeId) {
              setFilmState(nextFs);
            }
            return { ...prevMap, [targetEpId]: nextFs };
          });
          setFixtureDetailsMap((prevDetails) => {
            const det = prevDetails[targetEpId];
            if (!det) {
              return prevDetails;
            }
            const nextDet: EpisodeDetailResponse = {
              ...det,
              final_video_rel_path: relPath,
              final_video_versions: [
                {
                  version_label: `Version ${nextVer} — Actuelle`,
                  version_number: nextVer,
                  filename: newRender.filename,
                  rel_path: relPath,
                  is_latest: true,
                },
                ...det.final_video_versions.map((v) => ({ ...v, is_latest: false })),
              ],
            };
            if (targetEpId === selectedEpisodeId) {
              setEpisodeDetail(nextDet);
            }
            return { ...prevDetails, [targetEpId]: nextDet };
          });
          setJobsData((prev) => ({
            jobs: prev.jobs.map((j) =>
              j.job_id === jobId
                ? {
                    ...j,
                    status: "SUCCEEDED",
                    cancellable: false,
                    exit_code: 0,
                    finished_at: new Date().toISOString(),
                    lines: [...j.lines, `Film final V${nextVer} assemblé.`],
                  }
                : j,
            ),
          }));
        }, 120);
        fixtureJobTimersRef.current.set(jobId, timer);
        return runningJob;
      }

      try {
        const job = await apiStartRenderFinal(selectedProjectId, selectedEpisodeId, payload);
        trackedSessionJobIdsRef.current.add(job.job_id);
        setJobsData((prev) => ({ jobs: [job, ...prev.jobs.filter((j) => j.job_id !== job.job_id)] }));
        return job;
      } catch (err) {
        if (err instanceof RenderFinalBlockedError) {
          setLastRenderBlockedError(err.payload);
        }
        throw err;
      }
    },
    [filmState, fixtureFilmStatesMap, isFixture, selectedEpisodeId, selectedProjectId],
  );

  const syncFixtureLifecycleState = useCallback(
    (
      projectId: string,
      episodeId: string,
      episodeStatus: EpisodeStatus,
      lockStatus: "IDLE" | "IN_PROGRESS" | "READY_FOR_BIBLE_MERGE",
      opts: {
        closureMode?: string | null;
        canReopen: boolean;
        reopenModeCandidate: "pre_merge" | "post_merge_technical" | null;
        lotId?: string | null;
        lotPath?: string | null;
      },
    ) => {
      const nextLock = {
        project_id: projectId,
        status: lockStatus,
        bible_root: `<FIXTURE>/${projectId}/Bible`,
        episode_id: lockStatus === "IDLE" ? null : episodeId,
        episode_dir: lockStatus === "IDLE" ? null : episodeId,
        current_phase: lockStatus === "IN_PROGRESS" ? "04_MONTAGE" : lockStatus === "READY_FOR_BIBLE_MERGE" ? "05_CLOTURE" : null,
        staging_lot_path: opts.lotPath ?? null,
        updated_at: new Date().toISOString(),
      };
      setProjectsData((prev) =>
        prev
          ? {
              ...prev,
              projects: prev.projects.map((p) =>
                p.project_id === projectId && !p.is_draft ? { ...p, lock: nextLock } : p,
              ),
            }
          : prev,
      );
      setFixtureEpisodesMap((prev) => {
        const eps = prev[projectId];
        if (!eps) {
          return prev;
        }
        const nextEps: EpisodesResponse = {
          ...eps,
          episodes: eps.episodes.map((ep) =>
            ep.episode_id === episodeId ? { ...ep, episode_status: episodeStatus } : ep,
          ),
        };
        if (projectId === selectedProjectId) {
          setEpisodesData(nextEps);
        }
        return { ...prev, [projectId]: nextEps };
      });
      setFixtureDetailsMap((prev) => {
        const det = prev[episodeId];
        if (!det) {
          return prev;
        }
        const nextDet: EpisodeDetailResponse = { ...det, episode_status: episodeStatus };
        if (episodeId === selectedEpisodeId) {
          setEpisodeDetail(nextDet);
        }
        return { ...prev, [episodeId]: nextDet };
      });
      setFixtureFilmStatesMap((prev) => {
        const fs = prev[episodeId];
        if (!fs) {
          return prev;
        }
        const nextFs: FilmStateResponse = { ...fs, lock_status: lockStatus, lock: nextLock };
        if (episodeId === selectedEpisodeId) {
          setFilmState(nextFs);
        }
        return { ...prev, [episodeId]: nextFs };
      });
      setFixtureClosureStatesMap((prev) => {
        const cs = prev[episodeId];
        if (!cs) {
          return prev;
        }
        const nextCs: ClosureStateResponse = {
          ...cs,
          episode_status: episodeStatus,
          closure_mode: opts.closureMode !== undefined ? opts.closureMode : cs.closure_mode,
          lock_status: lockStatus,
          lock: nextLock,
          can_reopen: opts.canReopen,
          reopen_mode_candidate: opts.reopenModeCandidate,
          latest_staging_lot:
            opts.lotId && opts.lotPath
              ? {
                  lot_id: opts.lotId,
                  lot_path: opts.lotPath,
                  created_at: new Date().toISOString(),
                  files: ["RESUME_LOT.md"],
                }
              : cs.latest_staging_lot,
        };
        if (episodeId === selectedEpisodeId) {
          setClosureState(nextCs);
        }
        return { ...prev, [episodeId]: nextCs };
      });
    },
    [selectedEpisodeId, selectedProjectId],
  );

  const closeEpisodeWithBibleAction = useCallback(
    async (payload: CloseWithBiblePayload = {}): Promise<CloseWithBibleResponse | null> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return null;
      }
      if (isFixture) {
        const lotId = `LOT_2026-12-08_VIDEO_${selectedEpisodeId}`;
        const lotPath = `<FIXTURE>/${selectedProjectId}/_STAGING_BIBLE/pending/${lotId}`;
        const selectedList = payload.selected_ids ?? [];
        const selectedSummary = selectedList.length > 0 ? selectedList.join(", ") : "les éléments validés";
        const result: CloseWithBibleResponse = {
          closed: true,
          issue: "with_bible",
          project_id: selectedProjectId,
          episode_id: selectedEpisodeId,
          episode_status: "Terminé",
          lock_status: "READY_FOR_BIBLE_MERGE",
          lock: {
            project_id: selectedProjectId,
            status: "READY_FOR_BIBLE_MERGE",
            episode_id: selectedEpisodeId,
            episode_dir: selectedEpisodeId,
            staging_lot_path: lotPath,
          },
          lot_id: lotId,
          lot_path: lotPath,
          bible_dry_run: { exit_code: 0, ok: true, errors: [], warnings: [] },
          relay_prompt_fr:
            `Bonjour @ag-bible-keeper,\n\n` +
            `Merci de consolider en mode ingest le lot vidéo prêt pour l'épisode ${selectedEpisodeId} ` +
            `(projet ${selectedProjectId}, éléments retenus : ${selectedSummary}) : lot ${lotId}.\n\n` +
            `Après validation et mise à jour de l'historique de la Bible, merci de libérer le verrou.`,
        };
        syncFixtureLifecycleState(selectedProjectId, selectedEpisodeId, "Terminé", "READY_FOR_BIBLE_MERGE", {
          closureMode: "with_bible",
          canReopen: true,
          reopenModeCandidate: "pre_merge",
          lotId,
          lotPath,
        });
        setLastBibleClosureResult(result);
        return result;
      }

      const res = await apiCloseEpisodeWithBible(selectedProjectId, selectedEpisodeId, payload);
      setLastBibleClosureResult(res);
      await refreshFilmAndClosureAction();
      const freshEps = await fetchEpisodes(selectedProjectId).catch(() => null);
      if (freshEps) {
        setEpisodesData(freshEps);
      }
      return res;
    },
    [isFixture, refreshFilmAndClosureAction, selectedEpisodeId, selectedProjectId, syncFixtureLifecycleState],
  );

  const closeEpisodeWithoutBibleAction = useCallback(
    async (payload: CloseWithoutBiblePayload = {}): Promise<CloseWithoutBibleResponse | null> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return null;
      }
      if (isFixture) {
        const statusLabel: EpisodeStatus = payload.archive_trial
          ? "Essai en veille (archivé)"
          : "Terminé (sans synchro Bible)";
        const closureMode = payload.archive_trial ? "archived_trial" : "without_bible";
        const result: CloseWithoutBibleResponse = {
          closed: true,
          issue: "without_bible",
          project_id: selectedProjectId,
          episode_id: selectedEpisodeId,
          episode_status: statusLabel,
          closure_mode: closureMode,
          lock_status: "IDLE",
          lock: {
            project_id: selectedProjectId,
            status: "IDLE",
            episode_id: null,
            episode_dir: null,
          },
        };
        syncFixtureLifecycleState(selectedProjectId, selectedEpisodeId, statusLabel, "IDLE", {
          closureMode,
          canReopen: true,
          reopenModeCandidate: "post_merge_technical",
        });
        setLastBibleClosureResult(null);
        return result;
      }

      const res = await apiCloseEpisodeWithoutBible(selectedProjectId, selectedEpisodeId, payload);
      setLastBibleClosureResult(null);
      await refreshFilmAndClosureAction();
      const freshEps = await fetchEpisodes(selectedProjectId).catch(() => null);
      if (freshEps) {
        setEpisodesData(freshEps);
      }
      return res;
    },
    [isFixture, refreshFilmAndClosureAction, selectedEpisodeId, selectedProjectId, syncFixtureLifecycleState],
  );

  const cleanupTempFilesAction = useCallback(
    async (payload: CleanupTempPayload = {}): Promise<CleanupTempResponse | null> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return null;
      }
      if (isFixture) {
        const currentClosure = fixtureClosureStatesMap[selectedEpisodeId] ?? closureState;
        if (!currentClosure) {
          return null;
        }
        const selectedCats = new Set(
          payload.categories && payload.categories.length > 0
            ? payload.categories
            : Object.keys(currentClosure.temp_inventory.categories),
        );
        const deletedFiles = currentClosure.temp_inventory.files.filter((f) =>
          selectedCats.has(f.category),
        );
        const remainingFiles = currentClosure.temp_inventory.files.filter(
          (f) => !selectedCats.has(f.category),
        );
        const freedBytes = deletedFiles.reduce((sum, f) => sum + f.size_bytes, 0);
        const remainingCategories: Record<string, { file_count: number; total_bytes: number }> = {};
        let remainingBytes = 0;
        for (const item of remainingFiles) {
          remainingBytes += item.size_bytes;
          const prevBucket = remainingCategories[item.category] ?? { file_count: 0, total_bytes: 0 };
          remainingCategories[item.category] = {
            file_count: prevBucket.file_count + 1,
            total_bytes: prevBucket.total_bytes + item.size_bytes,
          };
        }
        const remainingInventory = {
          file_count: remainingFiles.length,
          total_bytes: remainingBytes,
          categories: remainingCategories,
          files: remainingFiles,
        };
        setFixtureClosureStatesMap((prev) => {
          const cs = prev[selectedEpisodeId] ?? currentClosure;
          const nextCs: ClosureStateResponse = {
            ...cs,
            temp_inventory: remainingInventory,
          };
          setClosureState(nextCs);
          return { ...prev, [selectedEpisodeId]: nextCs };
        });
        if (selectedCats.has("scenes_cache")) {
          setFixtureFilmStatesMap((prev) => {
            const fs = prev[selectedEpisodeId];
            if (!fs) {
              return prev;
            }
            const nextFs: FilmStateResponse = {
              ...fs,
              scenes_cache: {
                cache_dir_rel: fs.scenes_cache.cache_dir_rel,
                exists: false,
                cached_scene_count: 0,
                total_bytes: 0,
                cached_scenes: [],
              },
            };
            setFilmState(nextFs);
            return { ...prev, [selectedEpisodeId]: nextFs };
          });
        }
        return {
          cleaned: true,
          project_id: selectedProjectId,
          episode_id: selectedEpisodeId,
          deleted_count: deletedFiles.length,
          freed_bytes: freedBytes,
          deleted_rel_paths: deletedFiles.map((f) => f.rel_path),
          recycle_bin: {
            recycled_count: deletedFiles.length,
            aborted: false,
            method: "fixture_recycle_bin",
          },
          remaining_temp_inventory: remainingInventory,
        };
      }

      const res = await apiCleanupEpisodeTempFiles(selectedProjectId, selectedEpisodeId, payload);
      await refreshFilmAndClosureAction();
      return res;
    },
    [
      closureState,
      fixtureClosureStatesMap,
      isFixture,
      refreshFilmAndClosureAction,
      selectedEpisodeId,
      selectedProjectId,
    ],
  );

  const reopenEpisodeAction = useCallback(
    async (payload: ReopenEpisodePayload = {}): Promise<ReopenEpisodeResponse | null> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return null;
      }
      if (isFixture) {
        const currentClosure = fixtureClosureStatesMap[selectedEpisodeId] ?? closureState;
        const mode = currentClosure?.reopen_mode_candidate ?? "post_merge_technical";
        const result: ReopenEpisodeResponse = {
          reopened: true,
          project_id: selectedProjectId,
          episode_id: selectedEpisodeId,
          episode_status: "En cours",
          reopen_mode: mode,
          reopen_revision: 1,
          lock_status: "IN_PROGRESS",
          lock: {
            project_id: selectedProjectId,
            status: "IN_PROGRESS",
            episode_id: selectedEpisodeId,
            episode_dir: selectedEpisodeId,
            current_phase: payload.phase ?? "04_MONTAGE",
            reopen_mode: mode,
            reopen_revision: 1,
          },
        };
        syncFixtureLifecycleState(selectedProjectId, selectedEpisodeId, "En cours", "IN_PROGRESS", {
          canReopen: false,
          reopenModeCandidate: null,
        });
        setLastBibleClosureResult(null);
        return result;
      }

      const res = await apiReopenEpisode(selectedProjectId, selectedEpisodeId, payload);
      setLastBibleClosureResult(null);
      await refreshFilmAndClosureAction();
      const freshEps = await fetchEpisodes(selectedProjectId).catch(() => null);
      if (freshEps) {
        setEpisodesData(freshEps);
      }
      return res;
    },
    [
      closureState,
      fixtureClosureStatesMap,
      isFixture,
      refreshFilmAndClosureAction,
      selectedEpisodeId,
      selectedProjectId,
      syncFixtureLifecycleState,
    ],
  );

  // --- J5.5b: Niveau 2 (Raccord 1 clic, Rognage chirurgical, Retouche Mix & Match, Variantes d'état) ---

  const extractKeyframeFromPreviousClipAction = useCallback(
    async (clipId: string): Promise<ExtractKeyframeFromPreviousResponse | null> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return null;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return null;
        }
        const targetIdx = current.plans.findIndex(
          (p) => p.plan_id === clipId || p.clip_code === clipId,
        );
        if (targetIdx < 0) {
          return null;
        }
        const targetPlan = current.plans[targetIdx]!;
        let prevPlan: EpisodePlan | null = null;
        for (let i = targetIdx - 1; i >= 0; i -= 1) {
          const cand = current.plans[i];
          if (cand && !cand.is_cut) {
            prevPlan = cand;
            break;
          }
        }
        if (!prevPlan) {
          throw new KeyframeContinuityConflictError(
            `Aucun clip actif précédent dans la timeline avant ${targetPlan.clip_code} : raccord 1 clic impossible.`,
            "conflict",
          );
        }
        if (!prevPlan.has_flow_rush && !prevPlan.has_lipsync) {
          throw new KeyframeContinuityConflictError(
            `Aucune vidéo active disponible sur le clip précédent ${prevPlan.clip_code} pour le raccord 1 clic.`,
            "conflict",
          );
        }
        const srcVideoRel =
          (prevPlan.has_lipsync && !prevPlan.stale_lipsync && prevPlan.lipsync_rel_path) ||
          prevPlan.flow_rush_rel_path ||
          prevPlan.lipsync_rel_path ||
          `05_VIDEOS_GENEREES/${prevPlan.clip_code}_${prevPlan.plan_id}_flow.mp4`;
        const srcVideoKind =
          prevPlan.has_lipsync && !prevPlan.stale_lipsync ? "lipsync" : "rush";

        const slot = targetPlan.versions?.keyframe ?? {
          active_version: 0,
          active_index: 0,
          total_versions: 0,
          versions: [],
        };
        const nextVer = slot.total_versions + 1;
        const svgUrl = createCinemaPlaceholderSvg(
          `${targetPlan.clip_code} · Raccord ${prevPlan.clip_code}`,
          `Dernière image de ${prevPlan.clip_code}`,
          "#34D399",
        );
        const newEntry = {
          version: nextVer,
          label: `Raccord ${prevPlan.clip_code}`,
          filename: `v00${nextVer}_${targetPlan.plan_id}_raccord.png`,
          rel_path: `_versions/keyframes/${targetPlan.plan_id}/v00${nextVer}.png`,
          sha256: `fixture-kf-raccord-${targetPlan.plan_id}-${nextVer}`,
          size_bytes: 3900,
          created_at: new Date().toISOString(),
          metadata: {
            source: "from_previous_clip",
            previous_plan_id: prevPlan.plan_id,
            previous_clip_code: prevPlan.clip_code,
          },
          media_url: svgUrl,
        };
        const nextVersions = [...slot.versions, newEntry];
        const nextKfSlot = {
          active_version: nextVer,
          active_index: nextVersions.length - 1,
          total_versions: nextVersions.length,
          sha256: newEntry.sha256,
          versions: nextVersions,
        };
        const nextKeyRel =
          targetPlan.keyframe_rel_path ??
          `02_ASSETS_VISUELS/02b_KEYFRAMES/${targetPlan.plan_id}_keyframe.png`;

        let updatedClip: EpisodePlan | null = null;
        let staleRushFlag = targetPlan.stale_rush;
        const nextPlans = current.plans.map((p) => {
          if (p.plan_id !== targetPlan.plan_id) {
            return p;
          }
          staleRushFlag = p.has_flow_rush ? true : p.stale_rush;
          const nextPlan: EpisodePlan = {
            ...p,
            has_keyframe: true,
            keyframe_rel_path: nextKeyRel,
            keyframe_media_url: svgUrl,
            stale_rush: staleRushFlag,
            versions: {
              ...p.versions,
              keyframe: nextKfSlot,
              voice: p.versions?.voice ?? {
                active_version: 0,
                active_index: 0,
                total_versions: 0,
                versions: [],
              },
            },
          };
          updatedClip = nextPlan;
          return nextPlan;
        });
        commitFixtureDetail(selectedEpisodeId, { ...current, plans: nextPlans });
        return {
          extracted: true,
          project_id: selectedProjectId,
          episode_id: selectedEpisodeId,
          plan_id: targetPlan.plan_id,
          clip_code: targetPlan.clip_code,
          previous_plan_id: prevPlan.plan_id,
          previous_clip_code: prevPlan.clip_code,
          source_video_rel_path: srcVideoRel,
          source_video_kind: srcVideoKind,
          keyframe_rel_path: nextKeyRel,
          keyframe_media_url: svgUrl,
          stale_rush: staleRushFlag,
          version: nextVer,
          sha256: newEntry.sha256,
          versions: nextKfSlot,
          clip: updatedClip,
        };
      }

      const res = await apiExtractKeyframeFromPreviousClip(
        selectedProjectId,
        selectedEpisodeId,
        clipId,
      );
      await refreshDetailFromPc();
      return res;
    },
    [
      commitFixtureDetail,
      episodeDetail,
      fixtureDetailsMap,
      isFixture,
      refreshDetailFromPc,
      selectedEpisodeId,
      selectedProjectId,
    ],
  );

  const trimClipVideoAction = useCallback(
    async (
      clipId: string,
      payload: TrimClipVideoPayload,
    ): Promise<ClipVideoTrimResponse | null> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return null;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return null;
        }
        const targetPlan = current.plans.find(
          (p) => p.plan_id === clipId || p.clip_code === clipId,
        );
        if (!targetPlan) {
          return null;
        }
        if (!targetPlan.has_flow_rush || !targetPlan.flow_rush_rel_path) {
          throw new CompanionHttpError(
            409,
            `Aucune vidéo brute disponible sur ${targetPlan.clip_code} pour le rognage.`,
            "conflict",
          );
        }
        const rushSlot = targetPlan.versions?.rush ?? {
          active_version: 1,
          active_index: 0,
          total_versions: 1,
          versions: [
            {
              version: 1,
              label: `Google Flow · ${formatShortTimestampFr()}`,
              filename: `v001_${targetPlan.plan_id}.mp4`,
              rel_path: `_versions/rushes/${targetPlan.plan_id}/v001.mp4`,
              sha256: `fixture-rush-${targetPlan.plan_id}-v1`,
              size_bytes: 1840000,
              created_at: new Date().toISOString(),
              metadata: {
                source: "inbox",
                duration_sec:
                  targetPlan.duree_rush_reelle_sec ??
                  targetPlan.duree_cible_sec ??
                  targetPlan.duree_estimee_sec,
              },
            },
          ],
        };
        const rawEntry =
          rushSlot.versions.find((v) => v.metadata?.source !== "video_trim") ??
          rushSlot.versions[0]!;
        const rawDurationMeta = rawEntry.metadata?.duration_sec;
        const sourceDuration =
          typeof rawDurationMeta === "number" && rawDurationMeta > 0
            ? rawDurationMeta
            : targetPlan.duree_rush_reelle_sec ??
              targetPlan.duree_cible_sec ??
              targetPlan.duree_estimee_sec;

        const isReset = "reset" in payload && payload.reset === true;
        const nextRushSlot = rushSlot;
        let nextTrimStart: number | null = null;
        let nextTrimEnd: number | null = null;
        let nextDur = sourceDuration;
        const activeVersionNum = rawEntry.version;
        const activeSha = rawEntry.sha256;

        if (!isReset) {
          const trimPayload = payload as { trim_start_sec: number; trim_end_sec: number };
          const start = Number(trimPayload.trim_start_sec);
          const end = Number(trimPayload.trim_end_sec);
          if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= end) {
            throw new CompanionHttpError(
              400,
              "Les bornes de rognage doivent respecter 0 ≤ Début < Fin.",
              "validation_error",
            );
          }
          if (end - start < 0.5 - 1e-6) {
            throw new CompanionHttpError(
              400,
              "La durée résultante du rognage doit être d'au moins 0,5 s.",
              "validation_error",
            );
          }
          if (end > sourceDuration + 1e-6) {
            throw new CompanionHttpError(
              400,
              `La borne de fin (${end.toFixed(1)} s) dépasse la durée de la prise (${sourceDuration.toFixed(1)} s).`,
              "validation_error",
            );
          }
          const voiceDuration =
            targetPlan.duree_audio_reelle_sec ?? targetPlan.duree_audio_sec ?? 0;
          if (isPlanSpoken(targetPlan) && voiceDuration > 0) {
            const minEnd = Number((voiceDuration + VOICE_TRIM_MARGIN_SEC).toFixed(2));
            if (
              end < voiceDuration + VOICE_TRIM_MARGIN_SEC - 1e-6 ||
              end - start < voiceDuration + VOICE_TRIM_MARGIN_SEC - 1e-6
            ) {
              throw new CompanionHttpError(
                400,
                `La coupe demandée tronquerait la voix : la fin doit rester au moins à ${minEnd.toFixed(2).replace(".", ",")} s (fin de la voix + 0,18 s).`,
                "validation_error",
              );
            }
          }
          const startR = Number(start.toFixed(3));
          const endR = Number(Math.min(end, sourceDuration).toFixed(3));
          nextTrimStart = startR;
          nextTrimEnd = endR;
          nextDur = Number(Math.max(0.5, endR - startR).toFixed(3));
        }

        let updatedClip: EpisodePlan | null = null;
        let staleLipsyncFlag = targetPlan.stale_lipsync;
        const nextPlans = current.plans.map((p) => {
          if (p.plan_id !== targetPlan.plan_id) {
            return p;
          }
          const nextFit = computeFixtureVoiceFit({
            niveau_fabrication: p.niveau_fabrication,
            duree_rush_reelle_sec: p.duree_rush_reelle_sec,
            duree_cible_sec: p.duree_cible_sec,
            palier_flow_sec: p.palier_flow_sec,
            duree_estimee_sec: p.duree_estimee_sec,
            duree_audio_reelle_sec: p.duree_audio_reelle_sec,
            dialogue: p.dialogue,
            voix_off: p.voix_off,
            dialogues: p.dialogues,
          });
          staleLipsyncFlag = p.stale_lipsync;
          const nextPlan: EpisodePlan = {
            ...p,
            trim_start_sec: nextTrimStart,
            trim_end_sec: nextTrimEnd,
            voice_fit: nextFit,
            stale_rush: p.stale_rush,
            stale_lipsync: staleLipsyncFlag,
            versions: {
              keyframe: p.versions?.keyframe ?? {
                active_version: 0,
                active_index: 0,
                total_versions: 0,
                versions: [],
              },
              voice: p.versions?.voice ?? {
                active_version: 0,
                active_index: 0,
                total_versions: 0,
                versions: [],
              },
              rush: nextRushSlot,
              lipsync: p.versions?.lipsync ?? {
                active_version: 0,
                active_index: 0,
                total_versions: 0,
                versions: [],
              },
            },
          };
          updatedClip = nextPlan;
          return nextPlan;
        });
        commitFixtureDetail(selectedEpisodeId, { ...current, plans: nextPlans });
        return {
          trimmed: !isReset,
          reset: isReset,
          non_destructive: true,
          project_id: selectedProjectId,
          episode_id: selectedEpisodeId,
          plan_id: targetPlan.plan_id,
          clip_code: targetPlan.clip_code,
          trim_start_sec: nextTrimStart,
          trim_end_sec: nextTrimEnd,
          raw_version: rawEntry.version,
          source_duration_sec: sourceDuration,
          duration_sec: nextDur,
          fps: 25,
          codec: "mock",
          rush_rel_path: targetPlan.flow_rush_rel_path,
          video_source_url: targetPlan.flow_rush_rel_path,
          stale_lipsync: staleLipsyncFlag,
          version: activeVersionNum,
          sha256: activeSha,
          versions: nextRushSlot,
          clip: updatedClip,
        };
      }

      const res = await apiTrimClipVideo(
        selectedProjectId,
        selectedEpisodeId,
        clipId,
        payload,
      );
      await refreshDetailFromPc();
      return res;
    },
    [
      commitFixtureDetail,
      episodeDetail,
      fixtureDetailsMap,
      isFixture,
      refreshDetailFromPc,
      selectedEpisodeId,
      selectedProjectId,
    ],
  );

  const retouchClipKeyframeAction = useCallback(
    async (
      clipId: string,
      payload: RetouchClipKeyframePayload,
    ): Promise<ImageRetouchResponse | null> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return null;
      }
      if (isFixture) {
        const instructionFr = payload.instruction_fr.trim();
        if (!instructionFr) {
          throw new CompanionHttpError(
            400,
            "Indiquez une consigne de retouche en français.",
            "validation_error",
          );
        }
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return null;
        }
        const targetPlan = current.plans.find(
          (p) => p.plan_id === clipId || p.clip_code === clipId,
        );
        if (!targetPlan) {
          return null;
        }
        if (!targetPlan.has_keyframe) {
          throw new CompanionHttpError(
            409,
            "Générez d'abord une image clé avant d'appliquer une retouche.",
            "conflict",
          );
        }
        const slot = targetPlan.versions?.keyframe ?? {
          active_version: 0,
          active_index: 0,
          total_versions: 0,
          versions: [],
        };
        const nextVer = slot.total_versions + 1;
        const svgUrl = createCinemaPlaceholderSvg(
          `${targetPlan.clip_code} · Retouche v${nextVer}`,
          instructionFr.slice(0, 40),
          "#A78BFA",
        );
        const refPaths = payload.reference_paths ?? [];
        const preserveComposition = payload.preserve_composition ?? true;
        const modelName = payload.model ?? "gemini-nano-banana-3";
        const newEntry = {
          version: nextVer,
          label: `Retouche (${modelName})`,
          filename: `v00${nextVer}_${targetPlan.plan_id}_retouch.png`,
          rel_path: `_versions/keyframes/${targetPlan.plan_id}/v00${nextVer}.png`,
          sha256: `fixture-kf-retouch-${targetPlan.plan_id}-${nextVer}`,
          size_bytes: 4100,
          created_at: new Date().toISOString(),
          metadata: {
            source: "image_retouch",
            instruction_fr: instructionFr,
            reference_paths: refPaths,
            preserve_composition: preserveComposition,
            model: modelName,
          },
          media_url: svgUrl,
        };
        const nextVersions = [...slot.versions, newEntry];
        const nextKfSlot = {
          active_version: nextVer,
          active_index: nextVersions.length - 1,
          total_versions: nextVersions.length,
          sha256: newEntry.sha256,
          versions: nextVersions,
        };
        const nextKeyRel =
          targetPlan.keyframe_rel_path ??
          `02_ASSETS_VISUELS/02b_KEYFRAMES/${targetPlan.plan_id}_keyframe.png`;

        let staleRushResult = targetPlan.stale_rush;
        const nextPlans = current.plans.map((p) => {
          if (p.plan_id !== targetPlan.plan_id) {
            return p;
          }
          staleRushResult = p.has_flow_rush ? true : p.stale_rush;
          return {
            ...p,
            has_keyframe: true,
            keyframe_rel_path: nextKeyRel,
            keyframe_media_url: svgUrl,
            stale_rush: staleRushResult,
            versions: {
              ...p.versions,
              keyframe: nextKfSlot,
              voice: p.versions?.voice ?? {
                active_version: 0,
                active_index: 0,
                total_versions: 0,
                versions: [],
              },
            },
          };
        });
        commitFixtureDetail(selectedEpisodeId, { ...current, plans: nextPlans });
        return {
          retouched: true,
          project_id: selectedProjectId,
          episode_id: selectedEpisodeId,
          plan_id: targetPlan.plan_id,
          clip_code: targetPlan.clip_code,
          model: modelName,
          provider: "mock",
          instruction_fr: instructionFr,
          instruction_en:
            payload.instruction_en?.trim() ||
            compileFixtureFrToEn(instructionFr, "", "image").prompt_en,
          preserve_composition: preserveComposition,
          reference_paths: refPaths,
          keyframe_rel_path: nextKeyRel,
          keyframe_media_url: svgUrl,
          stale_rush: staleRushResult,
          version: nextVer,
          sha256: newEntry.sha256,
          versions: nextKfSlot,
        };
      }

      const res = await apiRetouchClipKeyframe(
        selectedProjectId,
        selectedEpisodeId,
        clipId,
        payload,
      );
      await refreshDetailFromPc();
      return res;
    },
    [
      commitFixtureDetail,
      episodeDetail,
      fixtureDetailsMap,
      isFixture,
      refreshDetailFromPc,
      selectedEpisodeId,
      selectedProjectId,
    ],
  );

  const refreshEpisodeReferenceVariantsAction = useCallback(
    async (character?: string): Promise<EpisodeReferenceVariant[]> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return [];
      }
      if (isFixture) {
        const existing = fixtureVariantsMap[selectedEpisodeId] ?? [];
        const filtered = character?.trim()
          ? existing.filter(
              (v) => v.character_name.toLowerCase() === character.trim().toLowerCase(),
            )
          : existing;
        setEpisodeReferenceVariants(existing);
        return filtered;
      }
      const res = await apiListEpisodeReferenceVariants(
        selectedProjectId,
        selectedEpisodeId,
        character,
      );
      if (!character?.trim()) {
        setEpisodeReferenceVariants(res.variants);
      }
      return res.variants;
    },
    [fixtureVariantsMap, isFixture, selectedEpisodeId, selectedProjectId],
  );

  const createEpisodeReferenceVariantAction = useCallback(
    async (
      payload: CreateEpisodeReferenceVariantPayload,
    ): Promise<EpisodeReferenceVariant | null> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return null;
      }
      if (isFixture) {
        const entityType = payload.entity_type ?? "personnage";
        const prefix =
          entityType === "lieu"
            ? "REF_DECOR_"
            : entityType === "element"
              ? "REF_AUTRE_"
              : "REF_PERSO_";
        const normalizeSlug = (raw: string): string =>
          raw
            .normalize("NFKD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/^REF_(PERSO|DECOR|AUTRE)_/i, "")
            .trim()
            .replace(/[^A-Za-z0-9_]+/g, "_")
            .replace(/_{2,}/g, "_")
            .replace(/^_+|_+$/g, "");
        const rawTarget = payload.base_ref_id || payload.entity || payload.character || "";
        const charName = normalizeSlug(rawTarget);
        const varSlug = normalizeSlug(payload.variant);
        if (!charName || !varSlug) {
          throw new CompanionHttpError(
            400,
            "Indiquez une entité et un nom de variante valides.",
            "validation_error",
          );
        }
        const refId = `${prefix}${charName}__${varSlug}`;
        const filename = `${refId}.png`;
        const relPath = `02_ASSETS_VISUELS/02a_REFERENCES/${filename}`;
        const existingList = fixtureVariantsMap[selectedEpisodeId] ?? [];
        const prevItem = existingList.find((v) => v.ref_id === refId);
        const nextVer = (prevItem?.total_versions ?? 0) + 1;
        const svgUrl = createCinemaPlaceholderSvg(
          `${charName} · ${varSlug}`,
          payload.description_fr?.trim() || "Variante propre à cet épisode",
          "#A78BFA",
        );
        const verEntry = {
          version: nextVer,
          label: `Variante ${varSlug}`,
          filename: `v00${nextVer}_${refId}.png`,
          rel_path: `_versions/references/${refId}/v00${nextVer}.png`,
          sha256: `fixture-variant-${refId}-v${nextVer}`,
          size_bytes: 14800,
          created_at: new Date().toISOString(),
          metadata: {
            entity_type: entityType,
            entity_slug: charName,
            character_name: charName,
            variant: varSlug,
            description_fr: payload.description_fr ?? "",
            mock_ai: true,
          },
          media_url: svgUrl,
        };
        const baseReadable = charName.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/_/g, " ").trim();
        const varReadable = varSlug.replace(/_/g, " ").trim();
        const nextVariant: EpisodeReferenceVariant = {
          ref_id: refId,
          base_ref_id: `${prefix}${charName}`,
          entity_type: entityType,
          entity_slug: charName,
          character_name: charName,
          label: `${baseReadable} — ${varReadable}`,
          variant_label: varReadable,
          variant: varSlug,
          filename,
          rel_path: relPath,
          media_url: svgUrl,
          sha256: verEntry.sha256,
          active_version: nextVer,
          total_versions: nextVer,
          versions: [...(prevItem?.versions ?? []), verEntry],
        };
        const nextList = prevItem
          ? existingList.map((v) => (v.ref_id === refId ? nextVariant : v))
          : [...existingList, nextVariant];
        setFixtureVariantsMap((prev) => ({ ...prev, [selectedEpisodeId]: nextList }));
        setEpisodeReferenceVariants(nextList);
        return nextVariant;
      }

      const created = await apiCreateEpisodeReferenceVariant(
        selectedProjectId,
        selectedEpisodeId,
        payload,
      );
      await refreshEpisodeReferenceVariantsAction();
      return created.variant_entry ?? created;
    },
    [
      fixtureVariantsMap,
      isFixture,
      refreshEpisodeReferenceVariantsAction,
      selectedEpisodeId,
      selectedProjectId,
    ],
  );

  const patchMontagePlanAction = useCallback(
    async (patch: MontagePlanPatch): Promise<UpdateMontagePlanResponse | null> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return null;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return null;
        }
        const { nextDetail, response } = applyFixtureMontagePlanPatch(current, patch, true);
        const stack = fixtureMontagePlanUndoRef.current[selectedEpisodeId] ?? [];
        fixtureMontagePlanUndoRef.current[selectedEpisodeId] = [...stack.slice(-19), current];
        commitFixtureDetail(selectedEpisodeId, nextDetail);
        return response;
      }
      const res = await apiPatchEpisodeMontagePlan(selectedProjectId, selectedEpisodeId, patch);
      await refreshDetailFromPc();
      return res;
    },
    [
      commitFixtureDetail,
      episodeDetail,
      fixtureDetailsMap,
      isFixture,
      refreshDetailFromPc,
      selectedEpisodeId,
      selectedProjectId,
    ],
  );

  const proposeMontagePlanAiAction = useCallback(
    async (instructionFr: string): Promise<ProposeMontagePlanAiResponse | null> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return null;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return null;
        }
        return buildFixtureMontagePlanProposal(current, instructionFr);
      }
      return apiProposeMontagePlanAi(selectedProjectId, selectedEpisodeId, {
        instruction_fr: instructionFr,
      });
    },
    [episodeDetail, fixtureDetailsMap, isFixture, selectedEpisodeId, selectedProjectId],
  );

  const applyMontagePlanAiAction = useCallback(
    async (
      patch: MontagePlanPatch,
      proposalId?: string,
    ): Promise<UpdateMontagePlanResponse | null> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return null;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return null;
        }
        const { nextDetail, response } = applyFixtureMontagePlanPatch(current, patch, true);
        const stack = fixtureMontagePlanUndoRef.current[selectedEpisodeId] ?? [];
        fixtureMontagePlanUndoRef.current[selectedEpisodeId] = [...stack.slice(-19), current];
        commitFixtureDetail(selectedEpisodeId, nextDetail);
        return response;
      }
      const res = await apiApplyMontagePlanAi(selectedProjectId, selectedEpisodeId, {
        ...(proposalId ? { proposal_id: proposalId } : {}),
        patch,
      });
      await refreshDetailFromPc();
      return res;
    },
    [
      commitFixtureDetail,
      episodeDetail,
      fixtureDetailsMap,
      isFixture,
      refreshDetailFromPc,
      selectedEpisodeId,
      selectedProjectId,
    ],
  );

  const undoMontagePlanAction = useCallback(async (): Promise<UndoMontagePlanResponse | null> => {
    if (!selectedProjectId || !selectedEpisodeId) {
      return null;
    }
    if (isFixture) {
      const stack = fixtureMontagePlanUndoRef.current[selectedEpisodeId] ?? [];
      if (stack.length === 0) {
        throw new CompanionHttpError(
          409,
          "Aucune modification du plan de montage à annuler.",
          "conflict",
        );
      }
      const previous = stack[stack.length - 1]!;
      const remaining = stack.slice(0, -1);
      fixtureMontagePlanUndoRef.current[selectedEpisodeId] = remaining;
      const canUndoNext = remaining.length > 0;
      const restored: EpisodeDetailResponse = {
        ...previous,
        can_undo_montage_plan: canUndoNext,
      };
      commitFixtureDetail(selectedEpisodeId, restored);
      return {
        status: "ok",
        episode_id: selectedEpisodeId,
        montage_plan: buildFixtureMontagePlanState(
          restored,
          restored.montage_plan_warnings ?? [],
          canUndoNext,
        ),
        can_undo_montage_plan: canUndoNext,
        warnings: restored.montage_plan_warnings ?? [],
      };
    }
    const res = await apiUndoMontagePlan(selectedProjectId, selectedEpisodeId);
    await refreshDetailFromPc();
    return res;
  }, [
    commitFixtureDetail,
    isFixture,
    refreshDetailFromPc,
    selectedEpisodeId,
    selectedProjectId,
  ]);

  const deleteClipLipsyncVersionAction = useCallback(
    async (
      clipId: string,
      versionIndex: number,
    ): Promise<DeleteClipLipsyncVersionResponse | null> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return null;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return null;
        }
        let response: DeleteClipLipsyncVersionResponse | null = null;
        const nextPlans = current.plans.map((p) => {
          if (p.plan_id !== clipId && p.clip_code !== clipId) {
            return p;
          }
          const slot = p.versions?.lipsync;
          const prevVersions = slot?.versions ?? [];
          const removed = prevVersions[versionIndex] ?? null;
          const remaining = prevVersions.filter((_, idx) => idx !== versionIndex);
          const remainingCount = remaining.length;
          const wasActive = (slot?.active_index ?? 0) === versionIndex;
          const nextActiveIdx =
            remainingCount === 0
              ? 0
              : Math.min(slot?.active_index ?? 0, remainingCount - 1);
          const nextActiveEntry = remaining[nextActiveIdx] ?? null;
          const nextSlot = slot
            ? {
                ...slot,
                total_versions: remainingCount,
                active_index: nextActiveIdx,
                active_version: nextActiveEntry?.version ?? 0,
                versions: remaining,
              }
            : null;
          const nextClip: EpisodePlan = {
            ...p,
            has_lipsync: remainingCount > 0,
            stale_lipsync: remainingCount > 0 ? p.stale_lipsync : false,
            lipsync_rel_path:
              remainingCount > 0 ? (nextActiveEntry?.rel_path ?? p.lipsync_rel_path) : null,
            lipsync_media_url:
              remainingCount > 0 ? (nextActiveEntry?.media_url ?? p.lipsync_media_url) : null,
            lipsync_url:
              remainingCount > 0 ? (nextActiveEntry?.media_url ?? p.lipsync_url ?? null) : null,
            versions:
              p.versions && nextSlot
                ? { ...p.versions, lipsync: nextSlot }
                : p.versions,
          };
          response = {
            deleted: true,
            deleted_version: removed?.version ?? versionIndex,
            remaining_count: remainingCount,
            was_active: wasActive,
            needs_lipsync: remainingCount === 0,
            versions: nextSlot,
            clip: nextClip,
          };
          return nextClip;
        });
        const nextMissingLs = nextPlans
          .filter((p) => !p.is_cut && p.lipsync_required && !p.has_lipsync)
          .map((p) => p.plan_id);
        const nextStaleLs = nextPlans
          .filter((p) => !p.is_cut && p.lipsync_required && p.has_lipsync && p.stale_lipsync)
          .map((p) => p.plan_id);
        commitFixtureDetail(selectedEpisodeId, {
          ...current,
          plans: nextPlans,
          missing_lipsync_plan_ids: nextMissingLs,
          stale_lipsync_plan_ids: nextStaleLs,
          video_readiness: {
            ...current.video_readiness,
            missing_lipsync: nextMissingLs.length,
            stale_lipsync: nextStaleLs.length,
            ready_for_assembly:
              current.video_readiness.missing_rushes === 0 &&
              current.video_readiness.stale_rushes === 0 &&
              nextMissingLs.length === 0 &&
              nextStaleLs.length === 0,
          },
        });
        return response;
      }
      const res = await apiDeleteClipLipsyncVersion(
        selectedProjectId,
        selectedEpisodeId,
        clipId,
        versionIndex,
      );
      setEpisodeDetail((prev) => {
        if (!prev) {
          return prev;
        }
        const nextPlans = prev.plans.map((p) => {
          if (p.plan_id !== clipId && p.clip_code !== clipId) {
            return p;
          }
          if (res.clip) {
            return res.clip;
          }
          const remainingCount = res.remaining_count;
          return {
            ...p,
            has_lipsync: remainingCount > 0,
            stale_lipsync: remainingCount > 0 ? p.stale_lipsync : false,
            lipsync_rel_path: remainingCount > 0 ? p.lipsync_rel_path : null,
            lipsync_media_url: remainingCount > 0 ? p.lipsync_media_url : null,
            lipsync_url: remainingCount > 0 ? (p.lipsync_url ?? null) : null,
            versions:
              p.versions && res.versions
                ? { ...p.versions, lipsync: res.versions }
                : p.versions,
          };
        });
        return { ...prev, plans: nextPlans };
      });
      await refreshDetailFromPc();
      return res;
    },
    [
      commitFixtureDetail,
      episodeDetail,
      fixtureDetailsMap,
      isFixture,
      refreshDetailFromPc,
      selectedEpisodeId,
      selectedProjectId,
    ],
  );

  const resetMontagePlanAction = useCallback(async (): Promise<void> => {
    if (!selectedProjectId || !selectedEpisodeId) {
      return;
    }
    if (isFixture) {
      const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
      if (!current) {
        return;
      }
      const prevStack = fixtureMontagePlanUndoRef.current[selectedEpisodeId] ?? [];
      fixtureMontagePlanUndoRef.current[selectedEpisodeId] = [...prevStack.slice(-9), current];
      const nextScenes = current.scenes.map((sc) => ({
        ...sc,
        transition_entree: "coupe_franche" as const,
        intensite_musicale: "normale" as const,
      }));
      const nextPlans = current.plans.map((p) => ({
        ...p,
        transition_montage: "coupe_franche" as const,
        chevauchement_sonore: "aucun" as const,
        respiration: "normale" as const,
        accent_musical: "heriter_scene" as const,
      }));
      commitFixtureDetail(selectedEpisodeId, {
        ...current,
        scenes: nextScenes,
        plans: nextPlans,
        can_undo_montage_plan: true,
        montage_plan_warnings: [],
      });
      return;
    }
    await apiResetMontagePlan(selectedProjectId, selectedEpisodeId);
    await refreshDetailFromPc();
  }, [
    commitFixtureDetail,
    episodeDetail,
    fixtureDetailsMap,
    isFixture,
    refreshDetailFromPc,
    selectedEpisodeId,
    selectedProjectId,
  ]);

  const updateProjectDefaultFabricationModeAction = useCallback(
    async (projectId: string, mode: DefaultFabricationMode | null): Promise<void> => {
      if (!projectId) {
        return;
      }
      if (!isFixture) {
        await apiUpdateProjectDefaultFabricationMode(projectId, mode);
      }
      setProjectsData((prev) =>
        prev
          ? {
              ...prev,
              projects: prev.projects.map((p) =>
                p.project_id === projectId ? { ...p, default_fabrication_mode: mode } : p,
              ),
            }
          : prev,
      );
      if (isFixture && selectedEpisodeId) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (current && current.project_id === projectId) {
          const nextPlans = current.plans.map((p) => ({
            ...p,
            effective_fabrication_mode: (p.fabrication_override ??
              current.default_fabrication_mode ??
              mode ??
              "ANIMATION_FLOW") as DefaultFabricationMode,
          }));
          commitFixtureDetail(selectedEpisodeId, {
            ...current,
            project_default_fabrication_mode: mode,
            plans: nextPlans,
          });
        }
      } else if (!isFixture) {
        await refreshDetailFromPc();
      }
    },
    [
      commitFixtureDetail,
      episodeDetail,
      fixtureDetailsMap,
      isFixture,
      refreshDetailFromPc,
      selectedEpisodeId,
    ],
  );

  const updateEpisodeDefaultFabricationModeAction = useCallback(
    async (mode: DefaultFabricationMode | null): Promise<void> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return;
        }
        const nextPlans = current.plans.map((p) => ({
          ...p,
          effective_fabrication_mode: (p.fabrication_override ??
            mode ??
            current.project_default_fabrication_mode ??
            "ANIMATION_FLOW") as DefaultFabricationMode,
        }));
        const nextDetail: EpisodeDetailResponse = {
          ...current,
          default_fabrication_mode: mode,
          plans: nextPlans,
        };
        commitFixtureDetail(selectedEpisodeId, nextDetail);
        setFixtureFilmStatesMap((prevMap) => {
          const fs = prevMap[selectedEpisodeId] ?? filmState;
          if (!fs) {
            return prevMap;
          }
          const blockingScenes =
            mode === "SCENE_COMPLETE_IA"
              ? nextDetail.scenes
                  .filter((sc) =>
                    nextDetail.plans.some((pl) => !pl.is_cut && pl.scene_id === sc.scene_id),
                  )
                  .filter((sc) => (sc.scene_rushes ?? []).length === 0)
                  .map((sc) => ({
                    scene_id: sc.scene_id,
                    titre: sc.titre,
                    reason_fr: `La scène ${sc.scene_id} (${sc.titre}) n'a pas encore de rush vidéo.`,
                  }))
              : [];
          const nextFs: FilmStateResponse = {
            ...fs,
            default_fabrication_mode: mode,
            blocking_scene_complete: blockingScenes,
          };
          setFilmState(nextFs);
          return { ...prevMap, [selectedEpisodeId]: nextFs };
        });
        return;
      }
      await apiUpdateEpisodeDefaultFabricationMode(selectedProjectId, selectedEpisodeId, mode);
      await refreshDetailFromPc();
    },
    [
      commitFixtureDetail,
      episodeDetail,
      fixtureDetailsMap,
      isFixture,
      refreshDetailFromPc,
      selectedEpisodeId,
      selectedProjectId,
    ],
  );

  const resetEpisodeFabricationOverridesAction = useCallback(async (): Promise<void> => {
    if (!selectedProjectId || !selectedEpisodeId) {
      return;
    }
    if (isFixture) {
      const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
      if (!current) {
        return;
      }
      const fallbackMode: DefaultFabricationMode =
        current.default_fabrication_mode ??
        current.project_default_fabrication_mode ??
        "ANIMATION_FLOW";
      const nextPlans = current.plans.map((p) => ({
        ...p,
        fabrication_override: null,
        effective_fabrication_mode: fallbackMode,
      }));
      commitFixtureDetail(selectedEpisodeId, {
        ...current,
        plans: nextPlans,
      });
      return;
    }
    await apiResetEpisodeFabricationOverrides(selectedProjectId, selectedEpisodeId);
    await refreshDetailFromPc();
  }, [
    commitFixtureDetail,
    episodeDetail,
    fixtureDetailsMap,
    isFixture,
    refreshDetailFromPc,
    selectedEpisodeId,
    selectedProjectId,
  ]);

  const computeFixtureBlockingSceneComplete = useCallback(
    (detail: EpisodeDetailResponse) =>
      detail.scenes
        .filter((sc) =>
          detail.plans.some((pl) => !pl.is_cut && pl.scene_id === sc.scene_id),
        )
        .filter((sc) => (sc.scene_rushes ?? []).length === 0)
        .map((sc) => ({
          scene_id: sc.scene_id,
          titre: sc.titre,
          reason_fr: `La scène ${sc.scene_id} (${sc.titre}) n'a pas encore de rush vidéo.`,
        })),
    [],
  );

  const syncFixtureSceneBlocking = useCallback(
    (epId: string, nextDetail: EpisodeDetailResponse) => {
      setFixtureFilmStatesMap((prevMap) => {
        const fs = prevMap[epId] ?? filmState;
        if (!fs) {
          return prevMap;
        }
        const effectiveMode =
          fs.default_fabrication_mode ??
          nextDetail.default_fabrication_mode ??
          nextDetail.project_default_fabrication_mode ??
          "ANIMATION_FLOW";
        const blockingScenes =
          effectiveMode === "SCENE_COMPLETE_IA"
            ? computeFixtureBlockingSceneComplete(nextDetail)
            : [];
        const nextFs: FilmStateResponse = {
          ...fs,
          blocking_scene_complete: blockingScenes,
        };
        if (epId === selectedEpisodeId) {
          setFilmState(nextFs);
        }
        return { ...prevMap, [epId]: nextFs };
      });
    },
    [computeFixtureBlockingSceneComplete, filmState, selectedEpisodeId],
  );

  const updateSceneSettingsAction = useCallback(
    async (sceneId: string, payload: UpdateSceneSettingsPayload): Promise<void> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return;
        }
        const nextScenes = current.scenes.map((sc) => {
          if (sc.scene_id !== sceneId) {
            return sc;
          }
          const nextRefs =
            payload.ingredient_refs !== undefined
              ? payload.ingredient_refs
              : (sc.ingredient_refs ?? []);
          const activeCount = nextRefs.filter((item) =>
            typeof item === "string" ? true : item.included !== false,
          ).length;
          const nextWarning =
            payload.ingredient_refs !== undefined
              ? activeCount > 5
                ? `Recommandé : 5 ingrédients maximum (${activeCount} sélectionnés).`
                : null
              : sc.recommended_ingredients_warning;
          return {
            ...sc,
            ...(payload.native_music_present !== undefined
              ? { native_music_present: payload.native_music_present }
              : {}),
            ...(payload.audio_volume !== undefined
              ? { audio_volume: payload.audio_volume }
              : {}),
            ...(payload.audio_muted !== undefined
              ? { audio_muted: payload.audio_muted }
              : {}),
            ...(payload.voice_rescue !== undefined
              ? { voice_rescue: payload.voice_rescue }
              : {}),
            ...(payload.target_tool !== undefined
              ? { target_tool: payload.target_tool }
              : {}),
            ...(payload.acting_notes !== undefined
              ? { acting_notes: payload.acting_notes }
              : {}),
            ...(payload.ingredient_refs !== undefined
              ? { ingredient_refs: payload.ingredient_refs }
              : {}),
            ...(payload.goal_en !== undefined ? { goal_en: payload.goal_en } : {}),
            ...(payload.lighting_atmosphere_en !== undefined
              ? { lighting_atmosphere_en: payload.lighting_atmosphere_en }
              : {}),
            ...(payload.visual_style_en !== undefined
              ? { visual_style_en: payload.visual_style_en }
              : {}),
            ...(payload.exclusions_en !== undefined
              ? { exclusions_en: payload.exclusions_en }
              : {}),
            ...(payload.prompt_en !== undefined ? { prompt_en: payload.prompt_en } : {}),
            ...(payload.prompt_edited_manually !== undefined
              ? { prompt_edited_manually: payload.prompt_edited_manually }
              : {}),
            recommended_ingredients_warning: nextWarning,
          };
        });
        commitFixtureDetail(selectedEpisodeId, {
          ...current,
          scenes: nextScenes,
        });
        return;
      }
      await apiUpdateSceneSettings(selectedProjectId, selectedEpisodeId, sceneId, payload);
      await refreshDetailFromPc();
    },
    [
      commitFixtureDetail,
      episodeDetail,
      fixtureDetailsMap,
      isFixture,
      refreshDetailFromPc,
      selectedEpisodeId,
      selectedProjectId,
    ],
  );

  const generateScenePromptAction = useCallback(
    async (
      sceneId: string,
      payload: GenerateScenePromptPayload = {},
    ): Promise<ScenePromptResult | null> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return null;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return null;
        }
        const scene = current.scenes.find((sc) => sc.scene_id === sceneId);
        if (!scene) {
          return null;
        }
        const targetTool = payload.target_tool ?? scene.target_tool ?? "google_flow";
        const toolLabel = targetTool === "meta_muse_2" ? "Meta Muse 2" : "Google Flow";
        const existingRefs = scene.ingredient_refs ?? [];
        const derivedRefs: Array<IngredientRef | string> =
          existingRefs.length > 0
            ? existingRefs
            : episodeReferences.slice(0, 3).map((ref) => ({
                ref_id: ref.ref_id,
                label_fr: ref.ref_id,
                ref_type: ref.ref_type,
                kind: ref.ref_type,
                rel_path: ref.rel_path ?? null,
                media_url: ref.media_url ?? null,
                included: true,
              }));
        const includedRefs = derivedRefs.filter((r) =>
          typeof r === "string" ? true : r.included !== false,
        );
        const imageTags = includedRefs.map((_, idx) => `@Image${idx + 1}`).join(", ");
        const activeCount = includedRefs.length;
        const warning =
          activeCount > 5
            ? `Recommandé : 5 ingrédients maximum (${activeCount} sélectionnés).`
            : null;
        const direction = scene.acting_notes?.scene_direction_en?.trim() ?? "";
        const promptEn = [
          `[${toolLabel}] Scene ${scene.scene_id}: ${scene.titre}.`,
          imageTags ? `Ingredients: ${imageTags}.` : "",
          direction ? `Direction: ${direction}.` : `Atmosphere: ${scene.atmosphere || "cinematic natural light"}.`,
          "Continuous natural acting, coherent geography, subtle camera motion.",
        ]
          .filter(Boolean)
          .join(" ");
        const notebookBriefMd = [
          `# Brief Notebook — ${scene.scene_id} · ${scene.titre}`,
          `- Outil cible : ${toolLabel}`,
          `- Ingrédients (${activeCount}) : ${imageTags || "aucun"}`,
          direction ? `- Direction de jeu : ${direction}` : "",
          "",
          "## Prompt",
          promptEn,
        ]
          .filter(Boolean)
          .join("\n");
        const result: ScenePromptResult = {
          prompt_en: promptEn,
          target_tool: targetTool,
          ingredient_refs: derivedRefs,
          notebook_brief_md: notebookBriefMd,
          recommended_ingredients_warning: warning,
          stages_count: 1,
          total_duration_sec: scene.scene_rushes_total_duration_sec ?? 8,
        };
        commitFixtureDetail(selectedEpisodeId, {
          ...current,
          scenes: current.scenes.map((sc) =>
            sc.scene_id === sceneId
              ? {
                  ...sc,
                  target_tool: targetTool,
                  ingredient_refs: derivedRefs,
                  prompt_en: promptEn,
                  prompt_edited_manually: false,
                  notebook_brief_md: notebookBriefMd,
                  recommended_ingredients_warning: warning,
                }
              : sc,
          ),
        });
        return result;
      }
      const res = await apiGenerateScenePrompt(
        selectedProjectId,
        selectedEpisodeId,
        sceneId,
        payload,
      );
      await refreshDetailFromPc();
      return res;
    },
    [
      commitFixtureDetail,
      episodeDetail,
      episodeReferences,
      fixtureDetailsMap,
      isFixture,
      refreshDetailFromPc,
      selectedEpisodeId,
      selectedProjectId,
    ],
  );

  const uploadSceneRushAction = useCallback(
    async (
      sceneId: string,
      payload: UploadSceneRushPayload,
    ): Promise<SceneRush[]> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return [];
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return [];
        }
        const scene = current.scenes.find((sc) => sc.scene_id === sceneId);
        if (!scene) {
          return [];
        }
        const existing = scene.scene_rushes ?? [];
        const nextOrder = existing.length + 1;
        const rushId = `rush_${sceneId}_${Date.now()}_${nextOrder}`;
        let labelFr = `Partie ${nextOrder}`;
        let filename = `${sceneId}_partie_${nextOrder}.mp4`;
        let clipIds: string[] = [];
        let targetTool: "google_flow" | "meta_muse_2" = scene.target_tool ?? "google_flow";
        if (payload instanceof FormData) {
          const fileEntry = payload.get("file");
          if (fileEntry instanceof File && fileEntry.name) {
            filename = fileEntry.name;
          }
          const lbl = payload.get("label_fr");
          if (typeof lbl === "string" && lbl.trim()) {
            labelFr = lbl.trim();
          }
          const clipsRaw = payload.get("clip_ids");
          if (typeof clipsRaw === "string" && clipsRaw.trim()) {
            clipIds = clipsRaw
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean);
          }
        } else {
          filename = payload.inbox_filename;
          if (payload.label_fr?.trim()) {
            labelFr = payload.label_fr.trim();
          }
          if (payload.clip_ids) {
            clipIds = payload.clip_ids;
          }
          if (payload.target_tool) {
            targetTool = payload.target_tool;
          }
        }
        const newRush: SceneRush = {
          rush_id: rushId,
          order: nextOrder,
          label_fr: labelFr,
          rel_path: `04_RUSHS_PRETS_FLOW/scenes/${sceneId}/${filename}`,
          media_url: "",
          duration_sec: 8,
          has_audio: true,
          clip_ids: clipIds,
          target_tool: targetTool,
          created_at: new Date().toISOString(),
        };
        const nextRushes = [...existing, newRush];
        const totalDur = nextRushes.reduce((acc, r) => acc + (r.duration_sec ?? 0), 0);
        const nextDetail: EpisodeDetailResponse = {
          ...current,
          scenes: current.scenes.map((sc) =>
            sc.scene_id === sceneId
              ? {
                  ...sc,
                  scene_rushes: nextRushes,
                  scene_rushes_total_duration_sec: totalDur,
                }
              : sc,
          ),
        };
        commitFixtureDetail(selectedEpisodeId, nextDetail);
        syncFixtureSceneBlocking(selectedEpisodeId, nextDetail);
        return nextRushes;
      }
      const res = await apiUploadSceneRush(
        selectedProjectId,
        selectedEpisodeId,
        sceneId,
        payload,
      );
      await refreshDetailFromPc();
      return res.scene_rushes ?? [];
    },
    [
      commitFixtureDetail,
      episodeDetail,
      fixtureDetailsMap,
      isFixture,
      refreshDetailFromPc,
      selectedEpisodeId,
      selectedProjectId,
      syncFixtureSceneBlocking,
    ],
  );

  const reorderSceneRushesAction = useCallback(
    async (
      sceneId: string,
      payload: ReorderSceneRushesPayload,
    ): Promise<SceneRush[]> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return [];
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return [];
        }
        const scene = current.scenes.find((sc) => sc.scene_id === sceneId);
        if (!scene) {
          return [];
        }
        const existing = scene.scene_rushes ?? [];
        const orderIds =
          payload.rush_ids ?? payload.rushes?.map((r) => r.rush_id) ?? [];
        const byId = new Map(existing.map((r) => [r.rush_id, r]));
        const reordered: SceneRush[] = [];
        for (const id of orderIds) {
          const found = byId.get(id);
          if (found) {
            reordered.push(found);
            byId.delete(id);
          }
        }
        for (const leftover of byId.values()) {
          reordered.push(leftover);
        }
        const numbered = reordered.map((r, idx) => ({ ...r, order: idx + 1 }));
        commitFixtureDetail(selectedEpisodeId, {
          ...current,
          scenes: current.scenes.map((sc) =>
            sc.scene_id === sceneId ? { ...sc, scene_rushes: numbered } : sc,
          ),
        });
        return numbered;
      }
      const res = await apiReorderSceneRushes(
        selectedProjectId,
        selectedEpisodeId,
        sceneId,
        payload,
      );
      await refreshDetailFromPc();
      return res.scene_rushes ?? [];
    },
    [
      commitFixtureDetail,
      episodeDetail,
      fixtureDetailsMap,
      isFixture,
      refreshDetailFromPc,
      selectedEpisodeId,
      selectedProjectId,
    ],
  );

  const updateSceneRushAction = useCallback(
    async (
      sceneId: string,
      rushId: string,
      payload: UpdateSceneRushPayload,
    ): Promise<SceneRush[]> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return [];
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return [];
        }
        let updatedRushes: SceneRush[] = [];
        const nextScenes = current.scenes.map((sc) => {
          if (sc.scene_id !== sceneId) {
            return sc;
          }
          updatedRushes = (sc.scene_rushes ?? []).map((r) =>
            r.rush_id === rushId
              ? {
                  ...r,
                  ...(payload.label_fr !== undefined ? { label_fr: payload.label_fr } : {}),
                  ...(payload.clip_ids !== undefined ? { clip_ids: payload.clip_ids } : {}),
                }
              : r,
          );
          return { ...sc, scene_rushes: updatedRushes };
        });
        commitFixtureDetail(selectedEpisodeId, { ...current, scenes: nextScenes });
        return updatedRushes;
      }
      const res = await apiUpdateSceneRush(
        selectedProjectId,
        selectedEpisodeId,
        sceneId,
        rushId,
        payload,
      );
      await refreshDetailFromPc();
      return res.scene_rushes ?? [];
    },
    [
      commitFixtureDetail,
      episodeDetail,
      fixtureDetailsMap,
      isFixture,
      refreshDetailFromPc,
      selectedEpisodeId,
      selectedProjectId,
    ],
  );

  const deleteSceneRushAction = useCallback(
    async (sceneId: string, rushId: string): Promise<SceneRush[]> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return [];
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return [];
        }
        let nextRushes: SceneRush[] = [];
        const nextScenes = current.scenes.map((sc) => {
          if (sc.scene_id !== sceneId) {
            return sc;
          }
          nextRushes = (sc.scene_rushes ?? [])
            .filter((r) => r.rush_id !== rushId)
            .map((r, idx) => ({ ...r, order: idx + 1 }));
          const totalDur = nextRushes.reduce((acc, r) => acc + (r.duration_sec ?? 0), 0);
          return {
            ...sc,
            scene_rushes: nextRushes,
            scene_rushes_total_duration_sec: totalDur,
          };
        });
        const nextDetail: EpisodeDetailResponse = { ...current, scenes: nextScenes };
        commitFixtureDetail(selectedEpisodeId, nextDetail);
        syncFixtureSceneBlocking(selectedEpisodeId, nextDetail);
        return nextRushes;
      }
      const res = await apiDeleteSceneRush(
        selectedProjectId,
        selectedEpisodeId,
        sceneId,
        rushId,
      );
      await refreshDetailFromPc();
      return res.scene_rushes ?? [];
    },
    [
      commitFixtureDetail,
      episodeDetail,
      fixtureDetailsMap,
      isFixture,
      refreshDetailFromPc,
      selectedEpisodeId,
      selectedProjectId,
      syncFixtureSceneBlocking,
    ],
  );

  const exportSceneIngredientsPackAction = useCallback(
    async (sceneId: string): Promise<ExportIngredientsPackResponse | null> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return null;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        const scene = current?.scenes.find((sc) => sc.scene_id === sceneId);
        const count = (scene?.ingredient_refs ?? []).filter((item) =>
          typeof item === "string" ? true : item.included !== false,
        ).length;
        return {
          exported: true,
          scene_id: sceneId,
          pack_rel_path: `04_RUSHS_PRETS_FLOW/packs/${sceneId}_ingredients_pack.zip`,
          ingredient_count: count,
        };
      }
      return apiExportSceneIngredientsPack(selectedProjectId, selectedEpisodeId, sceneId);
    },
    [episodeDetail, fixtureDetailsMap, isFixture, selectedEpisodeId, selectedProjectId],
  );

  const updateSceneVoiceRescueAction = useCallback(
    async (
      sceneId: string,
      payload: UpdateSceneVoiceRescuePayload,
    ): Promise<SceneVoiceRescueResponse | null> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return null;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (!current) {
          return null;
        }
        let nextVoiceRescue: VoiceRescue = {
          enabled: false,
          voice_rel_path: null,
          native_duck_db: -14,
        };
        if (payload instanceof FormData) {
          const enabledRaw = payload.get("enabled");
          const fileEntry = payload.get("file");
          const pathRaw = payload.get("voice_rel_path");
          const duckRaw = payload.get("native_duck_db");
          nextVoiceRescue = {
            enabled: enabledRaw === "true" || enabledRaw === "1",
            voice_rel_path:
              fileEntry instanceof File && fileEntry.name
                ? `03_AUDIO/voice_rescue/${sceneId}/${fileEntry.name}`
                : typeof pathRaw === "string" && pathRaw.trim()
                  ? pathRaw.trim()
                  : null,
            native_duck_db:
              typeof duckRaw === "string" && !Number.isNaN(Number(duckRaw))
                ? Number(duckRaw)
                : -14,
          };
        } else {
          nextVoiceRescue = {
            enabled: Boolean(payload.enabled),
            voice_rel_path: payload.voice_rel_path ?? null,
            native_duck_db: payload.native_duck_db ?? -14,
          };
        }
        commitFixtureDetail(selectedEpisodeId, {
          ...current,
          scenes: current.scenes.map((sc) =>
            sc.scene_id === sceneId ? { ...sc, voice_rescue: nextVoiceRescue } : sc,
          ),
        });
        return {
          updated: true,
          scene_id: sceneId,
          voice_rescue: nextVoiceRescue,
        };
      }
      const res = await apiUpdateSceneVoiceRescue(
        selectedProjectId,
        selectedEpisodeId,
        sceneId,
        payload,
      );
      await refreshDetailFromPc();
      return res;
    },
    [
      commitFixtureDetail,
      episodeDetail,
      fixtureDetailsMap,
      isFixture,
      refreshDetailFromPc,
      selectedEpisodeId,
      selectedProjectId,
    ],
  );

  const updateEpisodeCartonsAction = useCallback(
    async (payload: CartonsConfig): Promise<CartonsConfig | null> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return null;
      }
      if (isFixture) {
        const current = fixtureDetailsMap[selectedEpisodeId] ?? episodeDetail;
        if (current) {
          commitFixtureDetail(selectedEpisodeId, {
            ...current,
            cartons: payload,
          });
        }
        setFixtureFilmStatesMap((prevMap) => {
          const fs = prevMap[selectedEpisodeId] ?? filmState;
          if (!fs) {
            return prevMap;
          }
          const nextFs: FilmStateResponse = {
            ...fs,
            cartons: payload,
          };
          setFilmState(nextFs);
          return { ...prevMap, [selectedEpisodeId]: nextFs };
        });
        return payload;
      }
      const res = await apiUpdateEpisodeCartons(
        selectedProjectId,
        selectedEpisodeId,
        payload,
      );
      await refreshFilmAndClosureAction();
      return res.cartons ?? payload;
    },
    [
      commitFixtureDetail,
      episodeDetail,
      filmState,
      fixtureDetailsMap,
      isFixture,
      refreshFilmAndClosureAction,
      selectedEpisodeId,
      selectedProjectId,
    ],
  );

  const projects = projectsData?.projects ?? [];
  const selectedProject =
    projects.find((p) => p.project_id === selectedProjectId) ?? null;
  const episodes = episodesData?.episodes ?? [];

  const value: StudioStoreValue = {
    isFixture,
    connectionState,
    connectionMessage,
    asyncState,
    errorMessage,
    projects,
    showArchivedProjects,
    setShowArchivedProjects,
    selectedProjectId,
    selectedProject,
    episodes,
    episodesMeta: episodesData,
    selectedEpisodeId,
    episodeDetail,
    bible,
    draftUniverse,
    episodeStory,
    episodeReferences,
    episodeInspirations,
    episodeReferenceVariants,
    lastVoiceTest,
    validatedDraftBanner,
    dismissValidatedDraftBanner,
    lastSnapshotExport,
    preflight,
    jobs: jobsData.jobs,
    lastFailedJobAlert,
    dismissFailedJobAlert,
    reportFixtureFailedJobAction,
    driveFolderId,
    driveSession,
    driveSnapshotAt,
    driveError,
    isSettingsOpen,
    setSettingsOpen,
    selectProject,
    selectEpisode,
    retryLoad,
    retryLocalConnection,
    refreshPreflight,
    cancelActiveJob,
    saveDriveFolder,
    connectDrive,
    disconnectDrive,
    setFixtureAsyncState,
    setFixtureConnectionState,
    createDraftProject,
    saveDraftProject,
    removeDraftProject,
    generateMoodboardForDraft,
    selectDraftMoodboardIndex,
    validateDraftForProduction,
    createNewEpisode,
    listEpisodeImports,
    importEpisode,
    saveStoryDocument,
    translateFrToEn,
    generateReference,
    uploadReferenceImage,
    updateReference,
    deleteReference,
    validateReferenceAction,
    deleteReferenceVersionAction,
    addInspiration,
    deleteInspiration,
    runVoiceTest,
    toggleProjectArchived,
    triggerSyncBibleMirror,
    triggerExportDriveSnapshot,
    sfxLibrary,
    cameraMovements,
    createSceneAction,
    updateSceneAction,
    createClipAction,
    updateClipAction,
    discardClipAction,
    restoreClipAction,
    regenerateKeyframeAction,
    selectKeyframeVersionAction,
    generateClipKeyframeUnifiedAction,
    selectClipActiveKeyframeAction,
    validateClipKeyframeAction,
    deleteClipKeyframeVersionAction,
    uploadClipKeyframeAction,
    uploadClipEndKeyframeAction,
    generateClipEndKeyframeAction,
    selectClipEndKeyframeAction,
    validateClipEndKeyframeAction,
    deleteClipEndKeyframeVersionAction,
    extractKeyframeFromPreviousClipAction,
    trimClipVideoAction,
    retouchClipKeyframeAction,
    refreshEpisodeReferenceVariantsAction,
    createEpisodeReferenceVariantAction,
    regenerateVoiceAction,
    selectVoiceVersionAction,
    updateEpisodeVoiceCastingAction,
    generateMissingVoicesAction,
    duplicateEpisodeAction,
    loadWaveform,
    addSfxToLibraryAction,
    createEpisodeSfxAction,
    updateEpisodeSfxAction,
    deleteEpisodeSfxAction,
    createMusicSegmentAction,
    updateMusicSegmentAction,
    generateMusicTakeAction,
    deleteMusicSegmentAction,
    flowInbox,
    refreshFlowInboxAction,
    loadClipFlowCardAction,
    importClipRushAction,
    selectClipRushVersionAction,
    deleteClipRushVersionAction,
    deleteClipLipsyncVersionAction,
    renderClipKenBurnsAction,
    runClipLipsyncAction,
    acknowledgeClipLipsyncAction,
    importClipLipsyncAction,
    runEpisodeLipsyncBatchAction,
    runSceneMissingKeyframesBatch,
    selectClipLipsyncVersionAction,
    filmState,
    closureState,
    lastBibleClosureResult,
    lastRenderBlockedError,
    refreshFilmAndClosureAction,
    startRenderPreviewAction,
    startScenePreviewRenderAction,
    startRenderFinalAction,
    resolveFixtureBlockingClipsAction,
    clearRenderBlockedError,
    closeEpisodeWithBibleAction,
    closeEpisodeWithoutBibleAction,
    cleanupTempFilesAction,
    reopenEpisodeAction,
    patchMontagePlanAction,
    proposeMontagePlanAiAction,
    applyMontagePlanAiAction,
    undoMontagePlanAction,
    resetMontagePlanAction,
    updateProjectDefaultFabricationModeAction,
    updateEpisodeDefaultFabricationModeAction,
    resetEpisodeFabricationOverridesAction,
    updateSceneSettingsAction,
    generateScenePromptAction,
    uploadSceneRushAction,
    reorderSceneRushesAction,
    updateSceneRushAction,
    deleteSceneRushAction,
    exportSceneIngredientsPackAction,
    updateSceneVoiceRescueAction,
    updateEpisodeCartonsAction,
  };

  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
}

export function useStudioStore(): StudioStoreValue {
  const ctx = useContext(StudioContext);
  if (!ctx) {
    throw new Error("useStudioStore doit être utilisé à l'intérieur de StudioProvider.");
  }
  return ctx;
}
