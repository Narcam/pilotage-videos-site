import * as Dialog from "@radix-ui/react-dialog";
import { Archive, CheckCircle2, Copy, Mic, Play, RotateCcw, Sparkles, Square, Volume2, Wand2, X } from "lucide-react";
import { useEffect, useState } from "react";
import {
  LipsyncBatch409ErrorSchema,
  type DefaultFabricationMode,
  type EpisodeDetailResponse,
  type EpisodePlan,
} from "../../contracts/companionSchemas";
import { useStudioStore } from "../../hooks/useStudioStore";
import { CompanionHttpError } from "../../lib/companionClient";
import { VoiceCastingEditor } from "../audio/VoiceCastingEditor";
import { sanitizeMontageUiMessage } from "../histoire/refFormatters";
import { JobProgressCard } from "../JobProgressCard";
import { formatFabricationModeLabelFr } from "./FabricationModeControl";

interface ScenePlaybackStep {
  sceneId: string;
  clipCode: string;
  index: number;
  total: number;
}

interface MontageHeaderProps {
  episodeDetail: EpisodeDetailResponse;
  activeCount: number;
  discardedPlans: EpisodePlan[];
  readOnly: boolean;
  canPlayScene?: boolean;
  isScenePlaying?: boolean;
  scenePlaybackStep?: ScenePlaybackStep | null;
  onToggleScenePlay?: () => void;
  onSelectNextPendingLipsync?: () => void;
  aiDirectorOpen?: boolean;
  onToggleAiDirector?: () => void;
  onPreviewDiscarded: (plan: EpisodePlan) => void;
  onRestoredClip: (planId: string) => void;
}

export function MontageHeader({
  episodeDetail,
  activeCount,
  discardedPlans,
  readOnly,
  canPlayScene = false,
  isScenePlaying = false,
  scenePlaybackStep = null,
  onToggleScenePlay,
  onSelectNextPendingLipsync,
  aiDirectorOpen = false,
  onToggleAiDirector,
  onPreviewDiscarded,
  onRestoredClip,
}: MontageHeaderProps) {
  const {
    duplicateEpisodeAction,
    restoreClipAction,
    runEpisodeLipsyncBatchAction,
    generateMissingVoicesAction,
    updateEpisodeDefaultFabricationModeAction,
    resetEpisodeFabricationOverridesAction,
    cancelActiveJob,
    jobs,
    lastFailedJobAlert,
    dismissFailedJobAlert,
  } = useStudioStore();
  const [discardedOpen, setDiscardedOpen] = useState(false);
  const [duplicateOpen, setDuplicateOpen] = useState(false);
  const [castingOpen, setCastingOpen] = useState(false);
  const [trialLabel, setTrialLabel] = useState("Essai rythme alternatif");
  const [switchToTrial, setSwitchToTrial] = useState(true);
  const [busyAction, setBusyAction] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorDetails, setErrorDetails] = useState<string[]>([]);
  const [trackedVoicesJobId, setTrackedVoicesJobId] = useState<string | null>(null);

  const readiness = episodeDetail.video_readiness;
  const pendingLipsyncCount = readiness.missing_lipsync + readiness.stale_lipsync;
  const eligibleLipsyncCount =
    episodeDetail.eligible_lipsync_count ??
    readiness.eligible_lipsync_count ??
    pendingLipsyncCount;
  const missingVoicesCount = episodeDetail.plans.filter((p) => {
    if (p.is_cut || p.statut_sync.toUpperCase() === "COUPE") {
      return false;
    }
    if (p.voice_status === "planned") {
      return true;
    }
    if (p.voice_status === "generated" || p.voice_status === "muted") {
      return false;
    }
    const hasSpoken = Boolean(
      p.dialogue?.trim() || p.voix_off?.trim() || p.dialogues.length > 0,
    );
    return hasSpoken && p.audio_rel_paths.length === 0 && !p.voice_url;
  }).length;
  const activeVoicesBatchJob = jobs.find(
    (j) =>
      j.action === "generate_missing_voices" &&
      j.metadata?.episode_id === episodeDetail.episode_id &&
      (j.status === "QUEUED" || j.status === "RUNNING"),
  );
  const activeBatchJob = jobs.find(
    (j) =>
      j.action === "lipsync_local" &&
      j.metadata?.mode === "batch" &&
      j.metadata?.episode_id === episodeDetail.episode_id &&
      (j.status === "QUEUED" || j.status === "RUNNING"),
  );
  const activeKeyframesBatchJob = jobs.find(
    (j) =>
      j.action === "scene_keyframes_batch" &&
      j.metadata?.episode_id === episodeDetail.episode_id &&
      (j.status === "QUEUED" || j.status === "RUNNING"),
  );
  const keyframesBatchSceneId =
    typeof activeKeyframesBatchJob?.metadata?.scene_id === "string"
      ? activeKeyframesBatchJob.metadata.scene_id
      : null;

  useEffect(() => {
    if (!trackedVoicesJobId) {
      return;
    }
    const trackedJob = jobs.find((j) => j.job_id === trackedVoicesJobId);
    if (!trackedJob) {
      return;
    }
    if (trackedJob.status === "SUCCEEDED") {
      setTrackedVoicesJobId(null);
      setFeedback("Voix générées et synchronisées.");
    } else if (trackedJob.status === "FAILED") {
      setTrackedVoicesJobId(null);
      setFeedback(null);
      setErrorMsg(
        trackedJob.error?.trim()
          ? sanitizeMontageUiMessage(trackedJob.error)
          : "La génération des voix manquantes a échoué.",
      );
    } else if (trackedJob.status === "CANCELLED") {
      setTrackedVoicesJobId(null);
      setFeedback(null);
    }
  }, [jobs, trackedVoicesJobId]);

  const handleGenerateMissingVoices = async () => {
    if (readOnly || missingVoicesCount === 0) {
      return;
    }
    setBusyAction(true);
    setErrorMsg(null);
    setErrorDetails([]);
    setFeedback(null);
    try {
      const job = await generateMissingVoicesAction();
      if (job) {
        if (job.status === "SUCCEEDED") {
          setTrackedVoicesJobId(null);
          setFeedback("Voix générées et synchronisées.");
        } else if (job.status === "FAILED") {
          setTrackedVoicesJobId(null);
          setFeedback(null);
          setErrorMsg(
            job.error?.trim()
              ? sanitizeMontageUiMessage(job.error)
              : "La génération des voix manquantes a échoué.",
          );
        } else if (job.status === "CANCELLED") {
          setTrackedVoicesJobId(null);
          setFeedback(null);
        } else {
          setTrackedVoicesJobId(job.job_id);
          setFeedback(
            `Génération de ${missingVoicesCount} voix manquante${missingVoicesCount > 1 ? "s" : ""} lancée`,
          );
        }
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error && err.message.trim()
          ? sanitizeMontageUiMessage(err.message)
          : "Impossible de lancer la génération des voix manquantes.",
      );
    } finally {
      setBusyAction(false);
    }
  };

  const handleBatchLipsync = async () => {
    if (readOnly) {
      return;
    }
    setBusyAction(true);
    setErrorMsg(null);
    setErrorDetails([]);
    setFeedback(null);
    try {
      const job = await runEpisodeLipsyncBatchAction();
      if (job) {
        const rawCodes = job.metadata?.eligible_clip_codes;
        const eligibleCodes = Array.isArray(rawCodes)
          ? rawCodes.filter((c): c is string => typeof c === "string" && c.trim().length > 0)
          : [];
        const rawCount = job.metadata?.target_count;
        const count =
          eligibleCodes.length > 0
            ? eligibleCodes.length
            : typeof rawCount === "number" && rawCount > 0
              ? rawCount
              : pendingLipsyncCount;
        setFeedback(
          `${count} plan${count > 1 ? "s" : ""} en cours de synchronisation${eligibleCodes.length > 0 ? ` (${eligibleCodes.join(", ")})` : ""}`,
        );
      } else {
        setErrorMsg("Aucun plan éligible à synchroniser pour le moment.");
      }
    } catch (err) {
      if (err instanceof CompanionHttpError && err.details) {
        const parsed = LipsyncBatch409ErrorSchema.safeParse(err.details);
        if (parsed.success && parsed.data.skipped_reasons) {
          const allDetails = Object.entries(parsed.data.skipped_reasons)
            .filter(([, reason]) => Boolean(reason?.trim()))
            .map(([code, reason]) => `${code} : ${sanitizeMontageUiMessage(reason)}`);
          const relevantDetails = allDetails.filter(
            (item) =>
              !item.includes("non requise") && !item.includes("Clip écarté") && !item.includes("Clip coupé"),
          );
          setErrorDetails(relevantDetails.length > 0 ? relevantDetails : allDetails);
        }
      }
      setErrorMsg(
        err instanceof Error && err.message.trim()
          ? sanitizeMontageUiMessage(err.message)
          : "Ajoutez d'abord la vidéo source et la voix des clips à synchroniser.",
      );
    } finally {
      setBusyAction(false);
    }
  };

  const handleRestore = async (plan: EpisodePlan) => {
    if (readOnly) {
      return;
    }
    setBusyAction(true);
    setErrorMsg(null);
    try {
      await restoreClipAction(plan.plan_id);
      onRestoredClip(plan.plan_id);
      setDiscardedOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Impossible de réintégrer ce clip.");
    } finally {
      setBusyAction(false);
    }
  };

  const handleDuplicate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (readOnly) {
      return;
    }
    setBusyAction(true);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const res = await duplicateEpisodeAction({
        trial_label: trialLabel.trim() || "Nouvel essai",
        switchToTrial,
      });
      setDuplicateOpen(false);
      if (res) {
        setFeedback(`Nouvel essai créé : ${res.trial_label}`);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Impossible de dupliquer cet épisode.");
    } finally {
      setBusyAction(false);
    }
  };

  const sceneCount = episodeDetail.scenes.length;
  const projectDefaultFabrication: DefaultFabricationMode =
    episodeDetail.project_default_fabrication_mode ?? "ANIMATION_FLOW";
  const effectiveEpisodeFabrication: DefaultFabricationMode =
    episodeDetail.default_fabrication_mode ?? projectDefaultFabrication;
  const isSceneCompleteMode = effectiveEpisodeFabrication === "SCENE_COMPLETE_IA";
  const episodeOverrideCount = episodeDetail.plans.filter(
    (p) => !p.is_cut && p.fabrication_override != null,
  ).length;
  const disabledActionNotes: string[] = [];
  if (!isSceneCompleteMode && !readOnly && !activeVoicesBatchJob && missingVoicesCount === 0) {
    disabledActionNotes.push("Toutes les voix parlées sont déjà générées.");
  }
  if (
    !isSceneCompleteMode &&
    !readOnly &&
    !activeBatchJob &&
    pendingLipsyncCount > 0 &&
    eligibleLipsyncCount === 0
  ) {
    disabledActionNotes.push(
      "Ajoutez d'abord la vidéo source et la voix des clips à synchroniser.",
    );
  }

  return (
    <header className="flex min-w-0 max-w-full flex-wrap items-center justify-between gap-3 overflow-x-hidden border-b border-[#2C2C34] bg-[#121212] px-4 py-3">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="truncate text-base font-bold text-[#F2F2F2]">
            {episodeDetail.title}
          </h1>
          {episodeDetail.trial_label && (
            <span className="rounded-full border border-[#A78BFA] bg-[#1B1B20] px-2.5 py-0.5 text-xs font-semibold text-[#A78BFA]">
              Essai · {episodeDetail.trial_label}
            </span>
          )}
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#A3A3AD]">
          <span>{sceneCount} scène{sceneCount > 1 ? "s" : ""}</span>
          <span aria-hidden="true"> · </span>
          <span className="font-semibold text-[#F2F2F2]">{activeCount} clips actifs</span>
          <span aria-hidden="true"> · </span>
          <span className="font-semibold tabular-nums text-[#38BDF8]">
            Vidéos prêtes : {readiness.ready_clips} / {readiness.active_clips}
          </span>
          {isSceneCompleteMode ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#38BDF8]/15 px-2 py-0.5 text-[11px] font-bold text-[#38BDF8]">
              <span>Mode Scène complète IA</span>
            </span>
          ) : readiness.ready_for_assembly ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#34D399]/15 px-2 py-0.5 text-[11px] font-bold text-[#34D399]">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              <span>Toutes les vidéos sont prêtes</span>
            </span>
          ) : (
            <>
              {readiness.missing_rushes > 0 && (
                <span className="rounded-full bg-[#F59E0B]/20 px-2 py-0.5 text-[11px] font-bold text-[#F59E0B]">
                  {readiness.missing_rushes} vidéo{readiness.missing_rushes > 1 ? "s" : ""} manquante{readiness.missing_rushes > 1 ? "s" : ""}
                </span>
              )}
              {readiness.stale_rushes > 0 && (
                <span className="rounded-full bg-[#FB7185]/20 px-2 py-0.5 text-[11px] font-bold text-[#FB7185]">
                  {readiness.stale_rushes} à rafraîchir
                </span>
              )}
              {pendingLipsyncCount > 0 && (
                <button
                  type="button"
                  onClick={onSelectNextPendingLipsync}
                  title="Sélectionner le prochain clip à synchroniser"
                  className="inline-flex min-h-[44px] items-center rounded-full border border-[#A78BFA]/40 bg-[#A78BFA]/20 px-2.5 py-0.5 text-[11px] font-bold text-[#C4B5FD] hover:bg-[#A78BFA]/30 md:min-h-0"
                >
                  {pendingLipsyncCount} synchro{pendingLipsyncCount > 1 ? "s" : ""} visage à faire
                </button>
              )}
            </>
          )}
        </div>
        {feedback && !discardedOpen && !duplicateOpen && (
          <p
            className="mt-1.5 inline-flex items-center gap-1.5 rounded border border-[#34D399] bg-[#1B1B20] px-2.5 py-1 text-xs font-semibold text-[#34D399]"
            role="status"
          >
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{feedback}</span>
          </p>
        )}
        {lastFailedJobAlert && !discardedOpen && !duplicateOpen && (
          <div
            className="mt-1.5 flex items-center justify-between gap-2 rounded border border-[#FB7185] bg-[#261318] px-2.5 py-1.5 text-xs text-[#FB7185]"
            role="alert"
          >
            <p className="font-semibold">
              {lastFailedJobAlert.clipCode ? `${lastFailedJobAlert.clipCode} — ` : ""}
              {lastFailedJobAlert.message}
            </p>
            <button
              type="button"
              aria-label="Fermer l'alerte d'erreur"
              onClick={dismissFailedJobAlert}
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center gap-1 rounded border border-[#FB7185]/60 px-2 font-bold text-[#FB7185] hover:bg-[#3A1B22] md:h-7 md:min-h-0 md:min-w-0"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Fermer</span>
            </button>
          </div>
        )}
        {isScenePlaying && scenePlaybackStep && !discardedOpen && !duplicateOpen && (
          <p
            className="mt-1.5 inline-flex items-center gap-1.5 rounded border border-[#34D399] bg-[#1B1B20] px-2.5 py-1 text-xs font-semibold text-[#34D399]"
            role="status"
          >
            <Play className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              En lecture · {scenePlaybackStep.sceneId} · {scenePlaybackStep.clipCode} ({scenePlaybackStep.index + 1} / {scenePlaybackStep.total})
            </span>
          </p>
        )}
        {errorMsg &&
          !(lastFailedJobAlert && lastFailedJobAlert.action === "generate_missing_voices") &&
          !discardedOpen &&
          !duplicateOpen && (
          <div
            className="mt-1.5 rounded border border-[#FB7185] bg-[#261318] px-2.5 py-1.5 text-xs text-[#FB7185]"
            role="alert"
          >
            <p className="font-semibold">{errorMsg}</p>
            {errorDetails.length > 0 && (
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[11px] text-[#F2F2F2]">
                {errorDetails.map((detail) => (
                  <li key={detail}>{detail}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
          {!readOnly && (
            <label
              htmlFor="episode-default-fabrication-mode"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[#2C2C34] bg-[#1B1B20] px-2.5 text-xs text-[#A3A3AD] md:h-9 md:min-h-0"
            >
              <span className="shrink-0 font-semibold">Fabrication épisode :</span>
              <select
                id="episode-default-fabrication-mode"
                aria-label="Mode de fabrication par défaut de l'épisode"
                disabled={busyAction}
                value={episodeDetail.default_fabrication_mode ?? "__inherit__"}
                onChange={(e) => {
                  const val = e.target.value;
                  const nextMode: DefaultFabricationMode | null =
                    val === "__inherit__" ? null : (val as DefaultFabricationMode);
                  setBusyAction(true);
                  setErrorMsg(null);
                  void updateEpisodeDefaultFabricationModeAction(nextMode)
                    .then(() => {
                      setFeedback(
                        nextMode === null
                          ? "Fabrication de l'épisode alignée sur le réglage du projet."
                          : `Fabrication par défaut de l'épisode : ${formatFabricationModeLabelFr(nextMode)}.`,
                      );
                    })
                    .catch((err: unknown) => {
                      setErrorMsg(
                        err instanceof Error
                          ? sanitizeMontageUiMessage(err.message)
                          : "Impossible de modifier le mode de fabrication de l'épisode.",
                      );
                    })
                    .finally(() => setBusyAction(false));
                }}
                className="bg-transparent text-xs font-semibold text-[#F2F2F2] focus:outline-none disabled:opacity-45"
              >
                <option value="__inherit__" className="bg-[#1B1B20]">
                  Hériter du projet ({formatFabricationModeLabelFr(projectDefaultFabrication)})
                </option>
                <option value="ANIMATION_FLOW" className="bg-[#1B1B20]">
                  Animation Google Flow
                </option>
                <option value="KEN_BURNS_2D" className="bg-[#1B1B20]">
                  Image animée (Ken Burns)
                </option>
                <option value="SCENE_COMPLETE_IA" className="bg-[#1B1B20]">
                  Scène complète (IA native)
                </option>
              </select>
            </label>
          )}
          {!readOnly && episodeOverrideCount > 0 && (
            <button
              type="button"
              disabled={busyAction}
              onClick={() => {
                setBusyAction(true);
                setErrorMsg(null);
                void resetEpisodeFabricationOverridesAction()
                  .then(() => {
                    setFeedback("Tous les débrayages de fabrication de l'épisode ont été réinitialisés.");
                  })
                  .catch((err: unknown) => {
                    setErrorMsg(
                      err instanceof Error
                        ? sanitizeMontageUiMessage(err.message)
                        : "Impossible de réinitialiser les débrayages de fabrication.",
                    );
                  })
                  .finally(() => setBusyAction(false));
              }}
              className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md border border-[#F59E0B]/70 bg-[#1B1B20] px-3 text-xs font-bold text-[#F59E0B] hover:bg-[#24242A] disabled:opacity-45 md:h-9 md:min-h-0 md:min-w-0"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Réinitialiser les débrayages ({episodeOverrideCount})</span>
            </button>
          )}
          {onToggleScenePlay && (
          <button
            type="button"
            disabled={!isScenePlaying && !canPlayScene}
            aria-pressed={isScenePlaying}
            onClick={onToggleScenePlay}
            className={`inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md border px-3 text-xs font-bold transition-colors disabled:opacity-40 md:h-9 md:min-h-0 md:min-w-0 ${
              isScenePlaying
                ? "border-[#34D399] bg-[#34D399] text-[#121212]"
                : "border-[#34D399] bg-[#1B1B20] text-[#34D399] hover:bg-[#24242A]"
            }`}
          >
            {isScenePlaying ? (
              <>
                <Square className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Arrêter la scène</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Écouter la scène</span>
              </>
            )}
          </button>
        )}

        {!isSceneCompleteMode && !readOnly && activeBatchJob && (
          <JobProgressCard
            job={activeBatchJob}
            title="Synchronisation en cours…"
            accent="violet"
            onCancel={(jobId) => void cancelActiveJob(jobId)}
          />
        )}

        {!readOnly && activeKeyframesBatchJob && (
          <JobProgressCard
            job={activeKeyframesBatchJob}
            title={
              keyframesBatchSceneId
                ? `Génération des images clés (${keyframesBatchSceneId})…`
                : "Génération des images clés de la scène…"
            }
            accent="amber"
            onCancel={(jobId) => void cancelActiveJob(jobId)}
          />
        )}

        {!isSceneCompleteMode && !readOnly && activeVoicesBatchJob && (
          <JobProgressCard
            job={activeVoicesBatchJob}
            title="Génération des voix manquantes…"
            accent="sky"
            onCancel={(jobId) => void cancelActiveJob(jobId)}
          />
        )}

        {!isSceneCompleteMode && !readOnly && !activeVoicesBatchJob && (
          <button
            type="button"
            disabled={busyAction || missingVoicesCount === 0}
            aria-describedby={
              missingVoicesCount === 0 ? "montage-header-actions-notes" : undefined
            }
            title={
              missingVoicesCount === 0
                ? "Toutes les voix parlées sont déjà générées."
                : `Générer ${missingVoicesCount} voix manquante(s)`
            }
            onClick={() => void handleGenerateMissingVoices()}
            className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md border border-[#34D399] bg-[#1B1B20] px-3 text-xs font-bold text-[#34D399] hover:bg-[#24242A] disabled:opacity-45 md:h-9 md:min-h-0 md:min-w-0"
          >
            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {missingVoicesCount > 0
                ? `Générer les voix manquantes (${missingVoicesCount})`
                : "Générer les voix manquantes"}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setCastingOpen(true)}
          className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md border border-[#38BDF8] bg-[#1B1B20] px-3 text-xs font-bold text-[#38BDF8] hover:bg-[#24242A] md:h-9 md:min-h-0 md:min-w-0"
        >
          <Mic className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Casting vocal</span>
        </button>

        {!readOnly && onToggleAiDirector && (
          <button
            type="button"
            aria-expanded={aiDirectorOpen}
            onClick={onToggleAiDirector}
            className={`inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md border px-3 text-xs font-bold transition-colors md:h-9 md:min-h-0 md:min-w-0 ${
              aiDirectorOpen
                ? "border-[#A78BFA] bg-[#A78BFA] text-[#121212]"
                : "border-[#A78BFA] bg-[#1B1B20] text-[#A78BFA] hover:bg-[#24242A]"
            }`}
          >
            <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Consigne au monteur IA</span>
          </button>
        )}

        {!isSceneCompleteMode && !readOnly && !activeBatchJob && pendingLipsyncCount > 0 && (
          <button
            type="button"
            disabled={busyAction || eligibleLipsyncCount === 0}
            aria-describedby={
              eligibleLipsyncCount === 0 ? "montage-header-actions-notes" : undefined
            }
            title={
              eligibleLipsyncCount === 0
                ? "Ajoutez d'abord la vidéo source et la voix des clips à synchroniser."
                : "Synchroniser les visages prêts sur l'épisode"
            }
            onClick={() => void handleBatchLipsync()}
            className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md bg-[#A78BFA] px-3 text-xs font-bold text-[#121212] hover:opacity-90 disabled:opacity-50 md:h-9 md:min-h-0 md:min-w-0"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {pendingLipsyncCount === 1
                ? "Synchroniser 1 visage à faire"
                : `Synchroniser les ${pendingLipsyncCount} visages à faire`}
            </span>
          </button>
        )}

        {discardedPlans.length > 0 && (
          <button
            type="button"
            onClick={() => setDiscardedOpen(true)}
            className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md border border-[#A78BFA] bg-[#1B1B20] px-3 text-xs font-bold text-[#F2F2F2] hover:bg-[#24242A] md:h-9 md:min-h-0 md:min-w-0"
          >
            <Archive className="h-3.5 w-3.5 text-[#A78BFA]" aria-hidden="true" />
            <span>Clips écartés ({discardedPlans.length})</span>
          </button>
        )}

        {!readOnly && (
          <button
            type="button"
            onClick={() => {
              setErrorMsg(null);
              setDuplicateOpen(true);
            }}
            className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-3 text-xs font-bold text-[#F2F2F2] hover:bg-[#24242A] md:h-9 md:min-h-0 md:min-w-0"
          >
            <Copy className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
            <span>Dupliquer en nouvel essai</span>
          </button>
        )}
      </div>

      {disabledActionNotes.length > 0 && (
        <p
          id="montage-header-actions-notes"
          className="w-full basis-full border-t border-[#2C2C34]/70 pt-2 text-left text-[11px] text-[#A3A3AD]"
        >
          {disabledActionNotes.join(" · ")}
        </p>
      )}

      {/* Modale Clips écartés */}
      <Dialog.Root open={discardedOpen} onOpenChange={setDiscardedOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-black/70" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[85vh] w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-5 text-[#F2F2F2] shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-[#2C2C34] pb-3">
              <div>
                <Dialog.Title className="text-base font-bold text-[#F2F2F2]">
                  Clips écartés ({discardedPlans.length})
                </Dialog.Title>
                <Dialog.Description className="text-xs text-[#A3A3AD]">
                  Conservés hors du montage actif sans perte de médias ni de repères.
                </Dialog.Description>
              </div>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Fermer les clips écartés"
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-md border border-[#7A7A7A] bg-[#24242A] md:h-8 md:w-8 md:min-h-0 md:min-w-0"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </Dialog.Close>
            </div>

            {errorMsg && (
              <p className="mt-3 rounded border border-[#FB7185] bg-[#121212] p-2 text-xs text-[#FB7185]" role="alert">
                {errorMsg}
              </p>
            )}

            <ul className="mt-4 flex flex-col gap-2.5">
              {discardedPlans.map((plan) => (
                <li
                  key={plan.plan_id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#2C2C34] bg-[#121212] p-3 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-[#F2F2F2]">
                      {plan.clip_code} · Clip {plan.index_1based} ({plan.scene_id})
                    </p>
                    <p className="mt-1 text-[#A3A3AD]">{plan.description_visuelle}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onPreviewDiscarded(plan);
                        setDiscardedOpen(false);
                      }}
                      className="min-h-[44px] min-w-[44px] shrink-0 rounded-md border border-[#7A7A7A] bg-[#24242A] px-3 py-1.5 font-semibold text-[#F2F2F2] hover:bg-[#2C2C34] md:min-h-0 md:min-w-0"
                    >
                      Prévisualiser
                    </button>
                    {!readOnly && (
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() => void handleRestore(plan)}
                        className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center gap-1 rounded-md bg-[#34D399] px-3 py-1.5 font-bold text-[#121212] hover:opacity-90 disabled:opacity-50 md:min-h-0 md:min-w-0"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Réintégrer à sa place d'origine</span>
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Modale Dupliquer en nouvel essai */}
      <Dialog.Root open={duplicateOpen} onOpenChange={setDuplicateOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-black/70" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-5 text-[#F2F2F2] shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-[#2C2C34] pb-3">
              <div>
                <Dialog.Title className="text-base font-bold text-[#F2F2F2]">
                  Dupliquer en nouvel essai
                </Dialog.Title>
                <Dialog.Description className="text-xs text-[#A3A3AD]">
                  Crée une copie légère de travail (récit, découpage et références) sans modifier l'épisode source.
                </Dialog.Description>
              </div>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Fermer la duplication"
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-md border border-[#7A7A7A] bg-[#24242A] md:h-8 md:w-8 md:min-h-0 md:min-w-0"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </Dialog.Close>
            </div>

            <form onSubmit={(e) => void handleDuplicate(e)} className="mt-4 flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label htmlFor="trial-label-input" className="text-xs font-semibold text-[#F2F2F2]">
                  Nom de l'essai
                </label>
                <input
                  id="trial-label-input"
                  type="text"
                  value={trialLabel}
                  onChange={(e) => setTrialLabel(e.target.value)}
                  className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#121212] px-3 py-2 text-xs text-[#F2F2F2] md:min-h-0"
                  placeholder="Ex. Rythme plus nerveux"
                />
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={switchToTrial}
                onClick={() => setSwitchToTrial((prev) => !prev)}
                className="flex min-h-[44px] min-w-[44px] w-full items-center gap-3 rounded-md px-1 py-1.5 text-left text-xs text-[#F2F2F2] hover:bg-[#24242A] md:min-h-0"
              >
                <span
                  aria-hidden="true"
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
                    switchToTrial
                      ? "border-[#F59E0B] bg-[#F59E0B]"
                      : "border-[#7A7A7A] bg-[#121212]"
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 rounded-full transition-transform ${
                      switchToTrial
                        ? "translate-x-4 bg-[#121212]"
                        : "translate-x-0.5 bg-[#A3A3AD]"
                    }`}
                  />
                </span>
                <span>Basculer immédiatement sur ce nouvel essai</span>
              </button>

              {errorMsg && (
                <p className="text-xs text-[#FB7185]" role="alert">
                  {errorMsg}
                </p>
              )}

              <div className="mt-2 flex justify-end gap-2">
                <Dialog.Close asChild>
                  <button
                    type="button"
                    className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#24242A] px-3 text-xs font-semibold text-[#F2F2F2] md:h-9 md:min-h-0"
                  >
                    Annuler
                  </button>
                </Dialog.Close>
                <button
                  type="submit"
                  disabled={busyAction}
                  className="min-h-[44px] rounded-md bg-[#F59E0B] px-4 text-xs font-bold text-[#121212] hover:opacity-90 disabled:opacity-50 md:h-9 md:min-h-0"
                >
                  {busyAction ? "Duplication..." : "Créer ce nouvel essai"}
                </button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Modale Casting vocal fusionné */}
      <Dialog.Root open={castingOpen} onOpenChange={setCastingOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-black/70" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[85vh] w-[calc(100vw-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-5 text-[#F2F2F2] shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-[#2C2C34] pb-3">
              <div>
                <Dialog.Title className="text-base font-bold text-[#F2F2F2]">
                  Casting vocal fusionné
                </Dialog.Title>
                <Dialog.Description className="text-xs text-[#A3A3AD]">
                  Voix officielles de la Bible (verrouillées) et voix personnalisables pour cet épisode.
                </Dialog.Description>
              </div>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Fermer le casting vocal"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-[#7A7A7A] bg-[#24242A] text-[#F2F2F2] md:h-8 md:w-8 md:min-h-0 md:min-w-0"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </Dialog.Close>
            </div>
            <div className="mt-4">
              <VoiceCastingEditor readOnly={readOnly} compact />
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </header>
  );
}
