import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clapperboard,
  Play,
  Sparkles,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import type {
  EpisodeDetailResponse,
  FilmStateResponse,
  Job,
  RenderFinal409Error,
} from "../../contracts/companionSchemas";
import { sanitizeJobErrorForDisplay, type FailedJobAlert } from "../../hooks/useStudioStore";
import { isRenderFinalBlockedError, type RenderOptionsPayload } from "../../lib/companionClient";
import {
  compactMontagePlanWarnings,
  sanitizeMontagePlanText,
} from "../../lib/montagePlanLabels";
import { JobProgressCard } from "../JobProgressCard";
import {
  formatBlockingReasonFr,
  getLatestRenderSuccessMs,
  isRenderJobAction,
  resolveActiveFailedRenderJob,
} from "./filmFormatters";

interface FilmAssemblySectionProps {
  filmState: FilmStateResponse | null;
  episodeDetail?: Pick<
    EpisodeDetailResponse,
    "assembly_blockers_fr" | "default_fabrication_mode" | "project_default_fabrication_mode"
  > | null;
  assemblyBlockersFr?: string[];
  jobs: Job[];
  isFixture: boolean;
  localMediaMissing: boolean;
  intentionMontageFr?: string;
  montagePlanWarnings?: string[];
  lastRenderBlockedError: RenderFinal409Error | null;
  lastFailedJobAlert?: FailedJobAlert | null;
  onStartPreview: (options?: RenderOptionsPayload) => Promise<Job | null>;
  onStartScenePreview?: (
    sceneId: string,
    options?: Omit<RenderOptionsPayload, "scene_id">,
  ) => Promise<Job | null>;
  onStartFinal: (options?: RenderOptionsPayload) => Promise<Job | null>;
  onCancelJob: (jobId: string) => Promise<void>;
  onResolveFixtureBlocking: () => void;
  onClearBlockedError: () => void;
}

export function FilmAssemblySection({
  filmState,
  episodeDetail = null,
  assemblyBlockersFr,
  jobs,
  isFixture,
  localMediaMissing,
  intentionMontageFr,
  montagePlanWarnings = [],
  lastRenderBlockedError,
  lastFailedJobAlert = null,
  onStartPreview,
  onStartScenePreview,
  onStartFinal,
  onCancelJob,
  onResolveFixtureBlocking,
  onClearBlockedError,
}: FilmAssemblySectionProps) {
  const navigate = useNavigate();
  const [busyAction, setBusyAction] = useState<"preview" | "scene_preview" | "final" | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [dismissedFailedJobIds, setDismissedFailedJobIds] = useState<Set<string>>(
    () => new Set(),
  );
  const prevSuccessMsRef = useRef<number | null>(null);
  const chapters = filmState?.chapters ?? [];
  const [selectedSceneId, setSelectedSceneId] = useState<string>(chapters[0]?.scene_id ?? "");
  const [includeMusic, setIncludeMusic] = useState(true);
  const isSceneCompleteMode =
    (filmState?.default_fabrication_mode ??
      episodeDetail?.default_fabrication_mode ??
      episodeDetail?.project_default_fabrication_mode) === "SCENE_COMPLETE_IA";
  const blockingScenes = (filmState?.blocking_scene_complete ?? []).map((item) =>
    typeof item === "string"
      ? { scene_id: item, label: `Scène ${item} sans rush vidéo.` }
      : {
          scene_id: item.scene_id,
          label:
            item.reason_fr ??
            `La scène ${item.scene_id}${item.titre ? ` (${item.titre})` : ""} n'a pas encore de rush vidéo.`,
        },
  );

  useEffect(() => {
    if (chapters.length === 0) {
      setSelectedSceneId("");
      return;
    }
    setSelectedSceneId((prev) =>
      chapters.some((ch) => ch.scene_id === prev) ? prev : (chapters[0]?.scene_id ?? ""),
    );
  }, [chapters]);

  const animaticSummary = filmState?.animatic_preview_summary;
  const animaticCount = animaticSummary?.animatic_clips_count ?? 0;
  const animaticCodes = animaticSummary?.animatic_clip_codes ?? [];
  const missingBothCount = animaticSummary?.missing_both_clip_codes?.length ?? 0;

  const activePreviewJob = jobs.find(
    (j) =>
      (j.action === "render_preview" || j.action === "render_scene_preview") &&
      (j.status === "QUEUED" || j.status === "RUNNING"),
  );
  const activeFinalJob = jobs.find(
    (j) =>
      j.action === "render_final" &&
      (j.status === "QUEUED" || j.status === "RUNNING"),
  );
  const isJobRunning = Boolean(activePreviewJob || activeFinalJob);
  const latestSuccessMs = getLatestRenderSuccessMs(jobs, filmState);
  const latestFailedRenderJob = resolveActiveFailedRenderJob(
    jobs,
    filmState,
    dismissedFailedJobIds,
  );
  const hasFailedRenderAlert = Boolean(
    lastFailedJobAlert && isRenderJobAction(lastFailedJobAlert.action),
  );

  useEffect(() => {
    if (
      latestSuccessMs !== null &&
      prevSuccessMsRef.current !== null &&
      latestSuccessMs > prevSuccessMsRef.current
    ) {
      setErrorMessage(null);
    }
    prevSuccessMsRef.current = latestSuccessMs;
  }, [latestSuccessMs]);

  useEffect(() => {
    if (latestFailedRenderJob || hasFailedRenderAlert || lastRenderBlockedError) {
      setStatusMessage(null);
    }
  }, [hasFailedRenderAlert, lastRenderBlockedError, latestFailedRenderJob]);

  const blockingClips =
    lastRenderBlockedError?.blocking_clips ?? filmState?.blocking_lipsync_clips ?? [];
  const assemblyBlockers = (
    assemblyBlockersFr ??
    episodeDetail?.assembly_blockers_fr ??
    []
  ).filter((item) => item.trim().length > 0);

  const handleLaunchPreview = async () => {
    setBusyAction("preview");
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await onStartPreview(includeMusic ? {} : { no_music: true });
      setStatusMessage("Création de l'aperçu rapide lancée.");
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Impossible de lancer l'aperçu rapide.",
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleLaunchScenePreview = async () => {
    if (!onStartScenePreview || !selectedSceneId) {
      return;
    }
    setBusyAction("scene_preview");
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await onStartScenePreview(selectedSceneId, includeMusic ? {} : { no_music: true });
      setStatusMessage(`Aperçu de la scène ${selectedSceneId} lancé.`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Impossible de lancer l'aperçu de cette scène.",
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleLaunchFinal = async () => {
    setBusyAction("final");
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await onStartFinal(includeMusic ? {} : { no_music: true });
      setStatusMessage("Assemblage du film final lancé.");
    } catch (err) {
      if (isRenderFinalBlockedError(err)) {
        setErrorMessage(null);
      } else {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Impossible de lancer l'assemblage final.",
        );
      }
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <article
      aria-label="Assemblage du film"
      className="flex min-w-0 flex-col gap-4 rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Clapperboard className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
          <h2 className="text-base font-bold text-[#F2F2F2]">Assemblage</h2>
        </div>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
            assemblyBlockers.length > 0
              ? "bg-[#FB7185]/20 text-[#FB7185]"
              : isSceneCompleteMode
                ? blockingScenes.length > 0
                  ? "bg-[#F59E0B]/20 text-[#F59E0B]"
                  : "bg-[#34D399]/20 text-[#34D399]"
                : blockingClips.length === 0
                  ? "bg-[#34D399]/20 text-[#34D399]"
                  : "bg-[#F59E0B]/20 text-[#F59E0B]"
          }`}
        >
          {assemblyBlockers.length > 0
            ? `Bloqueurs qualité (${assemblyBlockers.length})`
            : isSceneCompleteMode
              ? blockingScenes.length > 0
                ? `${blockingScenes.length} scène(s) sans rush`
                : "Prêt pour le film final"
              : blockingClips.length === 0
                ? "Prêt pour le film final"
                : `${blockingClips.length} plan(s) à synchroniser`}
        </span>
      </div>

      {localMediaMissing && (
        <p className="rounded-lg border border-[#38BDF8] bg-[#121212] p-3 text-xs text-[#F2F2F2]">
          Les médias de travail de cet épisode ne sont plus sur ce poste.
          Récupérez les fichiers ou consultez les rendus archivés.
        </p>
      )}

      {(Boolean(intentionMontageFr?.trim()) || montagePlanWarnings.length > 0) && (
        <div className="flex flex-col gap-1.5 rounded-lg border border-[#2C2C34] bg-[#121212] p-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-[#F2F2F2]">Plan de montage</span>
            <button
              type="button"
              onClick={() => navigate("/montage")}
              className="text-[11px] font-semibold text-[#A78BFA] hover:underline"
            >
              Ajuster dans Montage
            </button>
          </div>
          {intentionMontageFr?.trim() && (
            <p className="text-[#A3A3AD]">{sanitizeMontagePlanText(intentionMontageFr)}</p>
          )}
          {compactMontagePlanWarnings(montagePlanWarnings).map((w) => (
            <p key={w} className="text-[11px] text-[#F59E0B]">
              {sanitizeMontagePlanText(w)}
            </p>
          ))}
        </div>
      )}

      {assemblyBlockers.length > 0 && (
        <div
          role="alert"
          aria-label="Bloqueurs qualité avant assemblage final"
          className="flex flex-col gap-2 rounded-lg border border-[#FB7185]/70 bg-[#261318] p-3.5 text-xs text-[#F2F2F2]"
        >
          <div className="flex items-center gap-2 font-bold text-[#FB7185]">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Bloqueurs qualité avant assemblage final ({assemblyBlockers.length})</span>
          </div>
          <ul className="flex list-disc flex-col gap-1 pl-5 text-[#F2F2F2]">
            {assemblyBlockers.map((blocker) => (
              <li key={blocker}>{blocker}</li>
            ))}
          </ul>
        </div>
      )}

      <label className="inline-flex items-center gap-2 text-xs text-[#F2F2F2]">
        <input
          type="checkbox"
          checked={includeMusic}
          onChange={(e) => setIncludeMusic(e.target.checked)}
          className="h-4 w-4 accent-[#A78BFA]"
        />
        <span>Inclure la musique multi-scènes au montage</span>
      </label>

      {isSceneCompleteMode && blockingScenes.length > 0 && (
        <div
          role="alert"
          aria-label="Scènes actives sans rush vidéo"
          className="flex flex-col gap-2 rounded-lg border border-[#F59E0B]/70 bg-[#261E10] p-3.5 text-xs text-[#F2F2F2]"
        >
          <div className="flex items-center gap-2 font-bold text-[#FCD34D]">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Scènes sans rush vidéo ({blockingScenes.length})</span>
          </div>
          <ul className="flex list-disc flex-col gap-1 pl-5 text-[#F2F2F2]">
            {blockingScenes.map((sc) => (
              <li key={sc.scene_id}>{sc.label}</li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => navigate("/montage")}
            className="inline-flex min-h-[34px] self-start items-center gap-1.5 rounded-md bg-[#38BDF8] px-3 py-1.5 text-xs font-bold text-[#121212] hover:opacity-90"
          >
            <span>Ouvrir dans Montage</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          disabled={localMediaMissing || busyAction !== null || isJobRunning}
          onClick={() => void handleLaunchPreview()}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-lg border border-[#7A7A7A] bg-[#121212] px-4 py-2 text-xs font-bold text-[#F2F2F2] hover:border-[#38BDF8] hover:bg-[#24242A] disabled:opacity-45 md:min-h-[38px] md:min-w-0"
        >
          <Play className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
          <span>Créer un aperçu rapide</span>
        </button>

        <button
          type="button"
          disabled={
            localMediaMissing ||
            busyAction !== null ||
            isJobRunning ||
            assemblyBlockers.length > 0 ||
            (isSceneCompleteMode
              ? blockingScenes.length > 0
              : animaticCount > 0 || missingBothCount > 0)
          }
          onClick={() => void handleLaunchFinal()}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-lg bg-[#F59E0B] px-4 py-2 text-xs font-bold text-[#121212] hover:opacity-90 disabled:opacity-45 md:min-h-[38px] md:min-w-0"
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Assembler le film final</span>
        </button>
      </div>

      {!isSceneCompleteMode && animaticCount > 0 && (
        <p
          role="note"
          aria-label="Repli animatique pour l'aperçu rapide"
          className="rounded-lg border border-[#38BDF8]/50 bg-[#121212] px-3 py-2 text-xs text-[#F2F2F2]"
        >
          {animaticCount} plan(s) sans vidéo seront assemblés en animatique à partir de leur
          image clé, avec les vraies voix, la musique et les bruitages.
          {animaticCodes.length > 0 ? ` (${animaticCodes.join(", ")})` : ""}
        </p>
      )}

      {onStartScenePreview && chapters.length > 0 && (
        <div
          aria-label="Aperçu d'une scène"
          className="flex flex-wrap items-end gap-2 rounded-lg border border-[#2C2C34] bg-[#121212] p-3 text-xs"
        >
          <div className="flex min-w-[180px] flex-1 flex-col gap-1">
            <label
              htmlFor="film-scene-preview-select"
              className="text-[11px] font-semibold text-[#A3A3AD]"
            >
              Aperçu d&apos;une scène
            </label>
            <select
              id="film-scene-preview-select"
              aria-label="Scène à prévisualiser"
              value={selectedSceneId}
              onChange={(e) => setSelectedSceneId(e.target.value)}
              className="min-h-[44px] w-full rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2.5 text-xs font-medium text-[#F2F2F2] md:h-9 md:min-h-0"
            >
              {chapters.map((ch) => (
                <option key={ch.scene_id} value={ch.scene_id}>
                  {ch.scene_id} · {ch.titre}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            disabled={
              localMediaMissing ||
              busyAction !== null ||
              isJobRunning ||
              !selectedSceneId
            }
            onClick={() => void handleLaunchScenePreview()}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-3 py-2 text-xs font-semibold text-[#F2F2F2] hover:border-[#38BDF8] hover:bg-[#24242A] disabled:opacity-45 md:h-9 md:min-h-0 md:min-w-0"
          >
            <Play className="h-3 w-3 text-[#38BDF8]" aria-hidden="true" />
            <span>Aperçu de la scène</span>
          </button>
        </div>
      )}

      {activePreviewJob && (
        <JobProgressCard
          job={activePreviewJob}
          title="Création de l'aperçu rapide en cours…"
          accent="sky"
          onCancel={(jobId) => void onCancelJob(jobId)}
        />
      )}

      {activeFinalJob && (
        <JobProgressCard
          job={activeFinalJob}
          title="Assemblage du film final en cours…"
          accent="amber"
          onCancel={(jobId) => void onCancelJob(jobId)}
        />
      )}

      {statusMessage &&
        !isJobRunning &&
        !latestFailedRenderJob &&
        !hasFailedRenderAlert &&
        !lastRenderBlockedError && (
          <p
            role="status"
            className="flex items-center gap-2 rounded-lg border border-[#34D399] bg-[#121212] px-3 py-2 text-xs font-semibold text-[#34D399]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{statusMessage}</span>
          </p>
        )}

      {latestFailedRenderJob && !hasFailedRenderAlert && (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 rounded-lg border border-[#FB7185] bg-[#261318] px-3 py-2.5 text-xs font-semibold text-[#FB7185]"
        >
          <span>
            {sanitizeJobErrorForDisplay(
              latestFailedRenderJob.error,
              latestFailedRenderJob.action,
            )}
          </span>
          <button
            type="button"
            aria-label="Fermer l'alerte d'erreur"
            onClick={() =>
              setDismissedFailedJobIds((prev) => {
                const next = new Set(prev);
                next.add(latestFailedRenderJob.job_id);
                return next;
              })
            }
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center gap-1 rounded border border-[#FB7185]/60 px-2.5 font-bold text-[#FB7185] hover:bg-[#3A1B22] md:h-7 md:min-h-0 md:min-w-0"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Fermer</span>
          </button>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 rounded-lg border border-[#FB7185] bg-[#121212] px-3 py-2 text-xs text-[#FB7185]"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            aria-label="Fermer l'erreur"
            onClick={() => setErrorMessage(null)}
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center gap-1 rounded border border-[#FB7185]/60 px-2.5 font-bold text-[#FB7185] hover:bg-[#3A1B22] md:h-7 md:min-h-0 md:min-w-0"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Fermer</span>
          </button>
        </div>
      )}

      {!isSceneCompleteMode && (lastRenderBlockedError || blockingClips.length > 0) && (
        <div
          role={lastRenderBlockedError ? "alert" : "region"}
          aria-label="Synchronisation du visage requise avant le film final"
          className="flex flex-col gap-3 rounded-lg border border-[#FB7185]/70 bg-[#121212] p-3.5 text-xs"
        >
          <div className="flex items-start gap-2 text-[#FB7185]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div className="flex min-w-0 flex-col gap-1">
              <p className="font-bold text-[#F2F2F2]">
                Synchronisation du visage requise avant le film final
              </p>
              <p className="text-[#A3A3AD]">
                {lastRenderBlockedError
                  ? "L'assemblage final a été bloqué car un ou plusieurs plans parlants doivent être synchronisés. L'aperçu rapide reste disponible."
                  : "Synchronisez ces plans parlants dans Montage avant de lancer l'assemblage final."}
              </p>
            </div>
          </div>

          <ul className="flex flex-col gap-1.5">
            {blockingClips.map((clip) => (
              <li
                key={`${clip.clip_code}-${clip.plan_id}`}
                className="flex flex-col gap-0.5 rounded border border-[#2C2C34] bg-[#1B1B20] px-3 py-2"
              >
                <span className="font-bold text-[#F59E0B]">
                  Plan {clip.clip_code}
                </span>
                <span className="text-[#A3A3AD]">{formatBlockingReasonFr(clip)}</span>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate("/montage")}
              className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md bg-[#38BDF8] px-3 py-1.5 text-xs font-bold text-[#121212] hover:opacity-90 md:min-h-[34px] md:min-w-0"
            >
              <span>Ouvrir dans Montage</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            {isFixture && (
              <button
                type="button"
                onClick={onResolveFixtureBlocking}
                className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-3 py-1.5 text-xs font-semibold text-[#F2F2F2] hover:bg-[#24242A] md:min-h-[34px] md:min-w-0"
              >
                <span>Marquer les visages synchronisés (test)</span>
              </button>
            )}

            {lastRenderBlockedError && (
              <button
                type="button"
                onClick={onClearBlockedError}
                className="inline-flex min-h-[44px] min-w-[44px] items-center rounded-md px-2.5 py-1.5 text-xs text-[#A3A3AD] hover:text-[#F2F2F2] md:min-h-[34px] md:min-w-0"
              >
                Fermer l&apos;alerte
              </button>
            )}
          </div>
        </div>
      )}
    </article>
  );
}
