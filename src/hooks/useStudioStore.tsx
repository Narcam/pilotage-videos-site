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
  BibleSummaryResponse,
  CompanionProject,
  EpisodeDetailResponse,
  EpisodesResponse,
  EpisodeSummary,
  Job,
  JobsListResponse,
  PreflightResponse,
  ProjectsResponse,
  VideoSnapshot,
} from "../contracts/companionSchemas";
import {
  cancelJob as apiCancelJob,
  fetchBibleSummary,
  fetchEpisodeDetail,
  fetchEpisodes,
  fetchJobs,
  fetchPreflight,
  fetchProjects,
  probeCompanionHealth,
  startPreflightJob,
  type ConnectionState,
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
  EP01_ID,
  FIXTURE_BIBLES,
  FIXTURE_EPISODES_BY_PROJECT,
  FIXTURE_EPISODE_DETAILS,
  FIXTURE_JOBS,
  FIXTURE_PREFLIGHT,
  FIXTURE_PROJECTS,
  isFixtureModeEnabled,
} from "../lib/fixtureData";

export type AsyncViewState = "loading" | "ready" | "empty" | "error";

export interface StudioStoreValue {
  isFixture: boolean;
  connectionState: ConnectionState;
  connectionMessage: string | null;
  asyncState: AsyncViewState;
  errorMessage: string | null;
  projects: CompanionProject[];
  selectedProjectId: string;
  selectedProject: CompanionProject | null;
  episodes: EpisodeSummary[];
  episodesMeta: EpisodesResponse | null;
  selectedEpisodeId: string;
  episodeDetail: EpisodeDetailResponse | null;
  bible: BibleSummaryResponse | null;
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
}

const StudioContext = createContext<StudioStoreValue | null>(null);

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

  const loadProjectBundleFromPc = useCallback(
    async (projectId: string, preferredEpisodeId?: string) => {
      const [eps, bibleRes] = await Promise.all([
        fetchEpisodes(projectId),
        fetchBibleSummary(projectId),
      ]);
      setEpisodesData(eps);
      setBible(bibleRes);

      const chosenEp =
        (preferredEpisodeId &&
          eps.episodes.find((e) => e.episode_id === preferredEpisodeId)?.episode_id) ||
        eps.episodes[0]?.episode_id ||
        "";
      setSelectedEpisodeId(chosenEp);
      if (chosenEp && !eps.is_draft) {
        const detail = await fetchEpisodeDetail(projectId, chosenEp);
        setEpisodeDetail(detail);
      } else {
        setEpisodeDetail(null);
      }
    },
    [],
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
        await loadProjectBundleFromPc(activeProject);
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
    } else {
      // LNA permission required: allow user to trigger grant OR switch to Drive
      if (validSession && driveFolderId) {
        await loadFromDrive(driveFolderId, validSession);
      } else {
        setAsyncState("empty");
      }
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

  const selectProject = useCallback(
    (projectId: string) => {
      setSelectedProjectId(projectId);
      if (isFixture) {
        const eps = FIXTURE_EPISODES_BY_PROJECT[projectId] ?? null;
        setEpisodesData(eps);
        setBible(FIXTURE_BIBLES[projectId] ?? null);
        const firstEp = eps?.episodes[0]?.episode_id ?? "";
        setSelectedEpisodeId(firstEp);
        setEpisodeDetail(firstEp ? FIXTURE_EPISODE_DETAILS[firstEp] ?? null : null);
        return;
      }

      if (connectionState === "connected_pc") {
        setAsyncState("loading");
        void loadProjectBundleFromPc(projectId)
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
    [connectionState, driveSnapshot, isFixture, loadProjectBundleFromPc],
  );

  const selectEpisode = useCallback(
    (episodeId: string) => {
      setSelectedEpisodeId(episodeId);
      if (isFixture) {
        setEpisodeDetail(FIXTURE_EPISODE_DETAILS[episodeId] ?? null);
        return;
      }

      if (connectionState === "connected_pc" && selectedProjectId) {
        setAsyncState("loading");
        void fetchEpisodeDetail(selectedProjectId, episodeId)
          .then((detail) => {
            setEpisodeDetail(detail);
            setAsyncState("ready");
          })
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
      }
    },
    [connectionState, driveSnapshot, isFixture, selectedProjectId],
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
    selectedProjectId,
    selectedProject,
    episodes,
    episodesMeta: episodesData,
    selectedEpisodeId,
    episodeDetail,
    bible,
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
