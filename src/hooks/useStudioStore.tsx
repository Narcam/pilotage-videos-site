import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type {
  AtelierExportsListResponse,
  BibleSummaryResponse,
  CompanionProject,
  CompileFrToEnResponse,
  CreateEpisodeResponse,
  DraftUniverse,
  EpisodeDetailResponse,
  EpisodeReference,
  EpisodesResponse,
  EpisodeStoryResponse,
  EpisodeSummary,
  Job,
  JobsListResponse,
  PreflightResponse,
  ProjectsResponse,
  ValidateDraftUniverseResponse,
  VideoSnapshot,
  VoiceTestResponse,
} from "../contracts/companionSchemas";
import {
  cancelJob as apiCancelJob,
  CompanionHttpError,
  compileFrToEn as apiCompileFrToEn,
  createDraftUniverse as apiCreateDraftUniverse,
  createEpisode as apiCreateEpisode,
  deleteDraftUniverse as apiDeleteDraftUniverse,
  exportDriveSnapshot as apiExportDriveSnapshot,
  fetchBibleSummary,
  fetchEpisodeDetail,
  fetchEpisodes,
  fetchJobs,
  fetchPreflight,
  fetchProjects,
  generateDraftMoodboard as apiGenerateDraftMoodboard,
  generateEpisodeReference as apiGenerateEpisodeReference,
  generateVoiceTest as apiGenerateVoiceTest,
  getDraftUniverse as apiGetDraftUniverse,
  getEpisodeStory as apiGetEpisodeStory,
  importAtelierExport as apiImportAtelierExport,
  listAtelierExports as apiListAtelierExports,
  listEpisodeReferences as apiListEpisodeReferences,
  probeCompanionHealth,
  saveEpisodeStory as apiSaveEpisodeStory,
  setProjectArchived as apiSetProjectArchived,
  startPreflightJob,
  syncBibleMirror as apiSyncBibleMirror,
  updateDraftUniverse as apiUpdateDraftUniverse,
  updateEpisodeReference as apiUpdateEpisodeReference,
  validateDraftUniverse as apiValidateDraftUniverse,
  type ConnectionState,
  type CreateDraftUniversePayload,
  type CreateEpisodePayload,
  type GenerateEpisodeReferencePayload,
  type GenerateVoiceTestPayload,
  type UpdateDraftUniversePayload,
} from "../lib/companionClient";
import {
  snapshotToBibleSummary,
  snapshotToEpisodeDetailResponse,
  snapshotToEpisodesResponse,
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
  compileFixtureFrToEn,
  createCinemaPlaceholderSvg,
  createLandscapePlaceholderSvg,
  EP01_ID,
  FIXTURE_ATELIER_EXPORTS,
  FIXTURE_BIBLES,
  FIXTURE_DRAFT_UNIVERSES,
  FIXTURE_EPISODE_DETAILS,
  FIXTURE_EPISODE_REFERENCES,
  FIXTURE_EPISODE_STORIES,
  FIXTURE_EPISODES_BY_PROJECT,
  FIXTURE_JOBS,
  FIXTURE_PREFLIGHT,
  FIXTURE_PROJECTS,
  isFixtureModeEnabled,
  slugifyUniverseName,
} from "../lib/fixtureData";

export type AsyncViewState = "loading" | "ready" | "empty" | "error";

export interface SnapshotExportNotice {
  generated_at: string;
  project_count: number;
  episode_count: number;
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
  atelierExports: AtelierExportsListResponse | null;
  episodeStory: EpisodeStoryResponse | null;
  episodeReferences: EpisodeReference[];
  lastVoiceTest: VoiceTestResponse | null;
  validatedDraftBanner: ValidateDraftUniverseResponse | null;
  dismissValidatedDraftBanner: () => void;
  lastSnapshotExport: SnapshotExportNotice | null;
  preflight: PreflightResponse | null;
  jobs: Job[];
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
  importFromAtelier: (relPath: string) => Promise<void>;
  saveStoryDocument: (docKey: string, content: string) => Promise<void>;
  translateFrToEn: (
    textFr: string,
    styleContext?: string,
    target?: string,
  ) => Promise<CompileFrToEnResponse>;
  generateReference: (input: GenerateEpisodeReferencePayload) => Promise<EpisodeReference>;
  updateReference: (
    refId: string,
    patch: { active_version?: number; active_index?: number; validated?: boolean },
  ) => Promise<EpisodeReference>;
  runVoiceTest: (input: GenerateVoiceTestPayload) => Promise<VoiceTestResponse>;
  toggleProjectArchived: (projectId: string, archived: boolean) => Promise<void>;
  triggerSyncBibleMirror: (projectId: string) => Promise<Job | null>;
  triggerExportDriveSnapshot: () => Promise<SnapshotExportNotice | null>;
}

const StudioContext = createContext<StudioStoreValue | null>(null);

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
    visual_refs: { personnages: [], decors: [] },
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

  const [projectsData, setProjectsData] = useState<ProjectsResponse | null>(
    isFixture ? FIXTURE_PROJECTS : null,
  );
  const [showArchivedProjects, setShowArchivedProjects] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    isFixture ? "chasse-brume" : "",
  );
  const [episodesData, setEpisodesData] = useState<EpisodesResponse | null>(
    isFixture ? FIXTURE_EPISODES_BY_PROJECT["chasse-brume"] ?? null : null,
  );
  const [selectedEpisodeId, setSelectedEpisodeId] = useState<string>(
    isFixture ? EP01_ID : "",
  );
  const [episodeDetail, setEpisodeDetail] = useState<EpisodeDetailResponse | null>(
    isFixture ? FIXTURE_EPISODE_DETAILS[EP01_ID] ?? null : null,
  );
  const [bible, setBible] = useState<BibleSummaryResponse | null>(
    isFixture ? FIXTURE_BIBLES["chasse-brume"] ?? null : null,
  );

  // J2b state
  const [draftUniverse, setDraftUniverse] = useState<DraftUniverse | null>(null);
  const [atelierExports, setAtelierExports] = useState<AtelierExportsListResponse | null>(
    isFixture ? FIXTURE_ATELIER_EXPORTS["chasse-brume"] ?? null : null,
  );
  const [episodeStory, setEpisodeStory] = useState<EpisodeStoryResponse | null>(
    isFixture ? FIXTURE_EPISODE_STORIES[EP01_ID] ?? null : null,
  );
  const [episodeReferences, setEpisodeReferences] = useState<EpisodeReference[]>(
    isFixture ? FIXTURE_EPISODE_REFERENCES[EP01_ID] ?? [] : [],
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
  const [fixtureExportsMap] = useState<
    Record<string, AtelierExportsListResponse>
  >(() => ({ ...FIXTURE_ATELIER_EXPORTS }));
  const [fixtureStoriesMap, setFixtureStoriesMap] = useState<
    Record<string, EpisodeStoryResponse>
  >(() => ({ ...FIXTURE_EPISODE_STORIES }));
  const [fixtureRefsMap, setFixtureRefsMap] = useState<Record<string, EpisodeReference[]>>(
    () => ({ ...FIXTURE_EPISODE_REFERENCES }),
  );

  const [preflight, setPreflight] = useState<PreflightResponse | null>(
    isFixture ? FIXTURE_PREFLIGHT : null,
  );
  const [jobsData, setJobsData] = useState<JobsListResponse>(
    isFixture ? FIXTURE_JOBS : { jobs: [] },
  );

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
      const [detail, story, refs] = await Promise.all([
        fetchEpisodeDetail(projectId, episodeId),
        apiGetEpisodeStory(projectId, episodeId).catch(() => null),
        apiListEpisodeReferences(projectId, episodeId).catch(() => ({
          project_id: projectId,
          episode_id: episodeId,
          references: [],
        })),
      ]);
      setEpisodeDetail(detail);
      setEpisodeStory(story);
      setEpisodeReferences(refs.references);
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
        setAtelierExports(null);
        setSelectedEpisodeId("");
        setEpisodeDetail(null);
        setEpisodeStory(null);
        setEpisodeReferences([]);
        setLastVoiceTest(null);
        return;
      }

      setDraftUniverse(null);
      const exportsRes = await apiListAtelierExports(projectId).catch(() => null);
      setAtelierExports(exportsRes);

      const chosenEp =
        (preferredEpisodeId &&
          eps.episodes.find((e) => e.episode_id === preferredEpisodeId)?.episode_id) ||
        eps.episodes[0]?.episode_id ||
        "";
      setSelectedEpisodeId(chosenEp);
      if (chosenEp) {
        await loadEpisodeJ2BundleFromPc(projectId, chosenEp);
      } else {
        setEpisodeDetail(null);
        setEpisodeStory(null);
        setEpisodeReferences([]);
        setLastVoiceTest(null);
      }
    },
    [loadEpisodeJ2BundleFromPc],
  );

  const loadFromDrive = useCallback(
    async (folderId: string, session: DriveSession | null) => {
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
        const firstProj = projRes.projects[0]?.project_id ?? "";
        setSelectedProjectId(firstProj);
        setDraftUniverse(null);
        setAtelierExports(null);
        setEpisodeStory(null);
        setEpisodeReferences([]);
        setLastVoiceTest(null);
        if (!firstProj) {
          setEpisodesData(null);
          setEpisodeDetail(null);
          setBible(null);
          setAsyncState("empty");
          return;
        }
        const eps = snapshotToEpisodesResponse(snapshot, firstProj);
        setEpisodesData(eps);
        const firstEp = eps?.episodes[0]?.episode_id ?? "";
        setSelectedEpisodeId(firstEp);
        setEpisodeDetail(
          firstEp ? snapshotToEpisodeDetailResponse(snapshot, firstProj, firstEp) : null,
        );
        setBible(snapshotToBibleSummary(snapshot, firstProj));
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

  const bootstrapLive = useCallback(async () => {
    setAsyncState("loading");
    setErrorMessage(null);
    setConnectionMessage(null);

    const probe = await probeCompanionHealth();
    setConnectionState(probe.state);
    setConnectionMessage(probe.reason ?? null);

    if (probe.state === "connected_pc") {
      try {
        const [projRes, preflightRes, jobsRes] = await Promise.all([
          fetchProjects(),
          fetchPreflight(false),
          fetchJobs(),
        ]);
        setProjectsData(projRes);
        setPreflight(preflightRes);
        setJobsData(jobsRes);

        const activeProject =
          projRes.projects.find((p) => !p.archived)?.project_id ??
          projRes.projects[0]?.project_id ??
          "";
        setSelectedProjectId(activeProject);
        if (!activeProject) {
          setAsyncState("empty");
          return;
        }
        await loadProjectBundleFromPc(activeProject, undefined, projRes.projects);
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
      await loadFromDrive(driveFolderId, validSession);
    } else if (validSession && driveFolderId) {
      await loadFromDrive(driveFolderId, validSession);
    } else {
      setAsyncState("empty");
    }
  }, [driveFolderId, loadFromDrive, loadProjectBundleFromPc]);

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
      exportsMap: Record<string, AtelierExportsListResponse>,
      storiesMap: Record<string, EpisodeStoryResponse>,
      refsMap: Record<string, EpisodeReference[]>,
    ) => {
      setSelectedProjectId(projectId);
      const proj = projectsList.find((p) => p.project_id === projectId);
      if (proj?.is_draft) {
        setDraftUniverse(draftsMap[proj.slug] ?? null);
        setEpisodesData(episodesMap[projectId] ?? null);
        setBible(biblesMap[projectId] ?? null);
        setAtelierExports(null);
        setSelectedEpisodeId("");
        setEpisodeDetail(null);
        setEpisodeStory(null);
        setEpisodeReferences([]);
        setLastVoiceTest(null);
        return;
      }
      setDraftUniverse(null);
      const eps = episodesMap[projectId] ?? null;
      setEpisodesData(eps);
      setBible(biblesMap[projectId] ?? null);
      setAtelierExports(exportsMap[projectId] ?? null);
      const firstEp = eps?.episodes[0]?.episode_id ?? "";
      setSelectedEpisodeId(firstEp);
      setEpisodeDetail(firstEp ? detailsMap[firstEp] ?? null : null);
      setEpisodeStory(firstEp ? storiesMap[firstEp] ?? null : null);
      setEpisodeReferences(firstEp ? refsMap[firstEp] ?? [] : []);
      setLastVoiceTest(null);
    },
    [],
  );

  const selectProject = useCallback(
    (projectId: string) => {
      setSelectedProjectId(projectId);
      setValidatedDraftBanner(null);
      if (isFixture) {
        applyFixtureProjectSelection(
          projectId,
          projectsData?.projects ?? [],
          fixtureDraftsMap,
          fixtureEpisodesMap,
          fixtureDetailsMap,
          fixtureBiblesMap,
          fixtureExportsMap,
          fixtureStoriesMap,
          fixtureRefsMap,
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
        setAtelierExports(null);
        setEpisodeStory(null);
        setEpisodeReferences([]);
        setLastVoiceTest(null);
        const eps = snapshotToEpisodesResponse(driveSnapshot, projectId);
        setEpisodesData(eps);
        setBible(snapshotToBibleSummary(driveSnapshot, projectId));
        const firstEp = eps?.episodes[0]?.episode_id ?? "";
        setSelectedEpisodeId(firstEp);
        setEpisodeDetail(
          firstEp ? snapshotToEpisodeDetailResponse(driveSnapshot, projectId, firstEp) : null,
        );
      }
    },
    [
      applyFixtureProjectSelection,
      connectionState,
      driveSnapshot,
      fixtureBiblesMap,
      fixtureDetailsMap,
      fixtureDraftsMap,
      fixtureEpisodesMap,
      fixtureExportsMap,
      fixtureRefsMap,
      fixtureStoriesMap,
      isFixture,
      loadProjectBundleFromPc,
      projectsData?.projects,
    ],
  );

  const selectEpisode = useCallback(
    (episodeId: string) => {
      setSelectedEpisodeId(episodeId);
      setLastVoiceTest(null);
      if (isFixture) {
        setEpisodeDetail(fixtureDetailsMap[episodeId] ?? null);
        setEpisodeStory(fixtureStoriesMap[episodeId] ?? null);
        setEpisodeReferences(fixtureRefsMap[episodeId] ?? []);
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
        setEpisodeStory(null);
        setEpisodeReferences([]);
      }
    },
    [
      connectionState,
      driveSnapshot,
      fixtureDetailsMap,
      fixtureRefsMap,
      fixtureStoriesMap,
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
    await bootstrapLive();
  }, [bootstrapLive, isFixture]);

  const retryLocalConnection = useCallback(async () => {
    if (isFixture) {
      setConnectionState("connected_pc");
      setConnectionMessage(null);
      return;
    }
    await bootstrapLive();
  }, [bootstrapLive, isFixture]);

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

  const cancelActiveJob = useCallback(
    async (jobId: string) => {
      if (isFixture) {
        setJobsData((prev) => ({
          jobs: prev.jobs.map((job) =>
            job.job_id === jobId
              ? {
                  ...job,
                  status: "CANCELLED",
                  cancellable: false,
                  resumable: true,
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
    },
    [connectionState, isFixture],
  );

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
      setAtelierExports(null);
      setEpisodeStory(null);
      setEpisodeReferences([]);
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
          fixtureExportsMap,
          fixtureStoriesMap,
          fixtureRefsMap,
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
      fixtureDetailsMap,
      fixtureDraftsMap,
      fixtureEpisodesMap,
      fixtureExportsMap,
      fixtureRefsMap,
      fixtureStoriesMap,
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
            fixtureExportsMap,
            fixtureStoriesMap,
            fixtureRefsMap,
          );
        } else {
          setSelectedProjectId("");
          setDraftUniverse(null);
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
      }
    },
    [
      applyFixtureProjectSelection,
      fixtureBiblesMap,
      fixtureDetailsMap,
      fixtureDraftsMap,
      fixtureEpisodesMap,
      fixtureExportsMap,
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
            atelier_exports_dir: null,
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
          fixtureExportsMap,
          fixtureStoriesMap,
          fixtureRefsMap,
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
      fixtureDetailsMap,
      fixtureDraftsMap,
      fixtureEpisodesMap,
      fixtureExportsMap,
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
          ratio_image: proj.default_ratio,
          mode_generation_video: "MODE_ECONOMIE_PRO",
          can_assemble_final: false,
          missing_lipsync_plan_ids: [],
          stale_lipsync_plan_ids: [],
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

  const importFromAtelier = useCallback(
    async (relPath: string): Promise<void> => {
      if (!selectedProjectId || !selectedEpisodeId) {
        return;
      }
      if (isFixture) {
        const exportFile = atelierExports?.files.find((f) => f.rel_path === relPath);
        if (!exportFile) {
          throw new Error("Texte de l'Atelier introuvable.");
        }
        const currentStory = fixtureStoriesMap[selectedEpisodeId];
        if (!currentStory) {
          return;
        }
        const existingDoc = currentStory.documents.script_narratif;
        const nextDoc = {
          filename: "script_narratif.md",
          rel_path: "00_BRIEF_ET_LORE/script_narratif.md",
          readonly: false,
          exists: true,
          total_versions: (existingDoc?.total_versions ?? 0) + 1,
          content: exportFile.preview,
        };
        const updatedStory: EpisodeStoryResponse = {
          ...currentStory,
          documents: {
            ...currentStory.documents,
            script_narratif: nextDoc,
          },
        };
        setFixtureStoriesMap((prev) => ({ ...prev, [selectedEpisodeId]: updatedStory }));
        setEpisodeStory(updatedStory);
        return;
      }

      const res = await apiImportAtelierExport(selectedProjectId, selectedEpisodeId, {
        rel_path: relPath,
      });
      setEpisodeStory((prev) => {
        if (!prev) {
          return prev;
        }
        const currentDoc = prev.documents.script_narratif;
        return {
          ...prev,
          documents: {
            ...prev.documents,
            script_narratif: {
              filename: currentDoc?.filename ?? "script_narratif.md",
              rel_path: res.target_rel_path,
              readonly: false,
              exists: true,
              content: res.content,
              total_versions: res.version,
            },
          },
        };
      });
    },
    [atelierExports?.files, fixtureStoriesMap, isFixture, selectedEpisodeId, selectedProjectId],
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
          input.description_fr || (input.ref_type === "PERSO" ? "Personnage" : "Décor"),
          input.ref_type === "PERSO" ? "#F59E0B" : "#38BDF8",
        );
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
            description_fr: input.description_fr ?? "",
          },
          media_url: imgUrl,
        };
        const updatedRef: EpisodeReference = existing
          ? {
              ...existing,
              media_url: imgUrl,
              active_version: nextVer,
              active_index: existing.versions.length,
              total_versions: nextVer,
              versions: [...existing.versions, verEntry],
            }
          : {
              ref_id: refId,
              ref_type: input.ref_type,
              rel_path: `00_BRIEF_ET_LORE/references/${refId}.png`,
              media_url: imgUrl,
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
        if (typeof patch.active_index === "number" && target.versions.length > 0) {
          nextIndex = Math.max(0, Math.min(patch.active_index, target.versions.length - 1));
          const chosen = target.versions[nextIndex];
          nextVersion = chosen?.version ?? nextVersion;
          nextMediaUrl = chosen?.media_url ?? nextMediaUrl;
        }
        const updatedRef: EpisodeReference = {
          ...target,
          active_index: nextIndex,
          active_version: nextVersion,
          media_url: nextMediaUrl,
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
    atelierExports,
    episodeStory,
    episodeReferences,
    lastVoiceTest,
    validatedDraftBanner,
    dismissValidatedDraftBanner,
    lastSnapshotExport,
    preflight,
    jobs: jobsData.jobs,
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
    importFromAtelier,
    saveStoryDocument,
    translateFrToEn,
    generateReference,
    updateReference,
    runVoiceTest,
    toggleProjectArchived,
    triggerSyncBibleMirror,
    triggerExportDriveSnapshot,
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
