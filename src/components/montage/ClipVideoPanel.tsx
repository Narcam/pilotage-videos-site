import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Film,
  FolderDown,
  Image as ImageIcon,
  RefreshCw,
  RotateCcw,
  Scissors,
  Sparkles,
  Trash2,
  Upload,
  Video,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { EpisodePlan, FlowCardResponse } from "../../contracts/companionSchemas";
import { useStudioStore } from "../../hooks/useStudioStore";
import {
  CompanionHttpError,
  resolveClipKeyframeMediaUrl,
  resolveCompanionMediaUrl,
  type KenBurnsMotion,
} from "../../lib/companionClient";
import { buildFixtureFlowCard } from "../../lib/fixtureData";
import {
  formatFlowInboxItemLabel,
  sanitizeMontageUiMessage,
} from "../histoire/refFormatters";
import { JobProgressCard } from "../JobProgressCard";
import {
  formatBoundedTrimLabel,
  MediaImagePreview,
  MediaVideoPreview,
} from "../MediaPreview";
import { FlowCardPanel } from "./FlowCardPanel";
import { FlowGuideAccordion } from "./FlowGuideAccordion";

export type VideoCompareMode = "after" | "before" | "split";

type ErrorScope = "top" | "trim" | "lipsync";

const VOICE_END_MARGIN_SEC = 0.18;

interface ClipVideoPanelProps {
  projectId: string;
  episodeId: string;
  plan: EpisodePlan;
  aspectRatio: string;
  readOnly: boolean;
  canLoadCompanionMedia: boolean;
  compareMode?: VideoCompareMode;
  onCompareModeChange?: (mode: VideoCompareMode) => void;
}

const MOTION_OPTIONS: Array<{ value: KenBurnsMotion; label: string }> = [
  { value: "zoom_in", label: "Zoom avant doux" },
  { value: "zoom_out", label: "Zoom arrière doux" },
  { value: "pan_left", label: "Travelling gauche" },
  { value: "pan_right", label: "Travelling droite" },
];

function formatFaceSideFr(faceSide: string | null | undefined): string {
  if (faceSide === "left") {
    return "Gauche";
  }
  if (faceSide === "right") {
    return "Droite";
  }
  return "Centre";
}

function formatSecFr(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  const hasHundredths = Math.abs(rounded * 10 - Math.round(rounded * 10)) > 1e-6;
  return rounded.toFixed(hasHundredths ? 2 : 1).replace(".", ",");
}

function formatFileSizeFr(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
  }
  if (bytes >= 1024) {
    return `${Math.round(bytes / 1024)} Ko`;
  }
  return `${bytes} o`;
}

async function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Impossible de lire ce fichier vidéo."));
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIdx = result.indexOf(",");
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.readAsDataURL(file);
  });
}

export function ClipVideoPanel({
  projectId,
  episodeId,
  plan,
  aspectRatio,
  readOnly,
  canLoadCompanionMedia,
  compareMode: controlledMode,
  onCompareModeChange,
}: ClipVideoPanelProps) {
  const {
    isFixture,
    episodeDetail,
    flowInbox,
    episodeReferences,
    episodeReferenceVariants,
    episodeInspirations,
    jobs,
    refreshFlowInboxAction,
    loadClipFlowCardAction,
    updateClipAction,
    importClipRushAction,
    selectClipRushVersionAction,
    deleteClipRushVersionAction,
    deleteClipLipsyncVersionAction,
    renderClipKenBurnsAction,
    runClipLipsyncAction,
    acknowledgeClipLipsyncAction,
    importClipLipsyncAction,
    selectClipLipsyncVersionAction,
    extractKeyframeFromPreviousClipAction,
    trimClipVideoAction,
    cancelActiveJob,
  } = useStudioStore();

  const [localCompareMode, setLocalCompareMode] = useState<VideoCompareMode>("after");
  const compareMode = controlledMode ?? localCompareMode;
  const compareModeRef = useRef<VideoCompareMode>(compareMode);
  compareModeRef.current = compareMode;

  const setCompareMode = (mode: VideoCompareMode) => {
    setLocalCompareMode(mode);
    onCompareModeChange?.(mode);
  };

  const switchCompareToBefore = () => {
    if (compareModeRef.current === "after") {
      setCompareMode("before");
    }
  };

  const switchCompareToAfter = () => {
    if (compareModeRef.current === "before") {
      setCompareMode("after");
    }
  };

  const [remoteFlowCard, setRemoteFlowCard] = useState<FlowCardResponse | null>(null);
  const [motion, setMotion] = useState<KenBurnsMotion>("zoom_in");
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorState, setErrorState] = useState<{
    scope: ErrorScope;
    message: string;
  } | null>(null);
  const [confirmDeleteRush, setConfirmDeleteRush] = useState(false);
  const [confirmDeleteLipsync, setConfirmDeleteLipsync] = useState(false);
  const [trimStartInput, setTrimStartInput] = useState<string>("0");
  const [trimEndInput, setTrimEndInput] = useState<string>("4");
  const [trimOpen, setTrimOpen] = useState<boolean>(false);
  const [voiceOffsetInput, setVoiceOffsetInput] = useState<string>(
    String(plan.voice_offset_sec ?? 0),
  );

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lipsyncFileInputRef = useRef<HTMLInputElement | null>(null);

  const fixtureFlowCard = useMemo(() => {
    if (!isFixture || readOnly || plan.niveau_fabrication === "KEN_BURNS_2D") {
      return null;
    }
    return buildFixtureFlowCard(plan, projectId, episodeId, aspectRatio.replace(/\s*\/\s*/, ":"), {
      episodeReferences,
      episodeVariants: episodeReferenceVariants,
      episodeInspirations,
      allPlans: episodeDetail?.plans,
    });
  }, [
    aspectRatio,
    episodeDetail?.plans,
    episodeId,
    episodeInspirations,
    episodeReferenceVariants,
    episodeReferences,
    isFixture,
    plan,
    projectId,
    readOnly,
  ]);

  const flowCard = isFixture ? fixtureFlowCard : remoteFlowCard;

  useEffect(() => {
    setCopiedPrompt(false);
    setStatusMsg(null);
    setErrorState(null);
    setTrimOpen(false);
    if (!plan.has_before_after && compareMode !== "after") {
      setCompareMode("after");
    }
  }, [plan.plan_id, plan.has_before_after]);

  useEffect(() => {
    setVoiceOffsetInput(String(plan.voice_offset_sec ?? 0));
  }, [plan.plan_id, plan.voice_offset_sec]);

  useEffect(() => {
    if (isFixture || readOnly || plan.niveau_fabrication === "KEN_BURNS_2D") {
      setRemoteFlowCard(null);
      return;
    }
    let cancelled = false;
    void loadClipFlowCardAction(plan.plan_id)
      .then((card) => {
        if (!cancelled) {
          setRemoteFlowCard(card);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setRemoteFlowCard(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [
    isFixture,
    loadClipFlowCardAction,
    plan.description_fr,
    plan.description_visuelle,
    plan.duree_cible_sec,
    plan.duree_estimee_sec,
    plan.niveau_fabrication,
    plan.plan_id,
    plan.prompt_image_en,
    plan.prompt_video_en,
    plan.flow_extra_reference_ids,
    plan.flow_extra_inspiration_ids,
    plan.use_next_clip_end_frame,
    plan.keyframe_validated,
    plan.validated_keyframe_version_id,
    plan.active_keyframe_version_id,
    plan.keyframe_media_url,
    plan.versions?.keyframe?.sha256,
    plan.has_end_keyframe,
    plan.end_keyframe_media_url,
    plan.end_keyframe_validated,
    plan.active_end_keyframe_version_id,
    plan.versions?.end_keyframe?.sha256,
    readOnly,
  ]);

  const rushSlot = plan.versions?.rush;
  const rushTotal = rushSlot?.total_versions ?? (plan.has_flow_rush ? 1 : 0);
  const rushIndex = rushSlot?.active_index ?? 0;
  const [previewRushIndex, setPreviewRushIndex] = useState(rushIndex);

  useEffect(() => {
    setPreviewRushIndex(rushIndex);
  }, [plan.plan_id, rushIndex, rushTotal]);

  const safePreviewRushIndex = rushTotal > 0 ? Math.max(0, Math.min(previewRushIndex, rushTotal - 1)) : 0;
  const activeRushEntry = rushSlot?.versions[safePreviewRushIndex] ?? rushSlot?.versions[rushIndex] ?? null;
  const isPreviewRushActive = safePreviewRushIndex === rushIndex;

  const lipsyncSlot = plan.versions?.lipsync;
  const lipsyncTotal = lipsyncSlot?.total_versions ?? (plan.has_lipsync ? 1 : 0);
  const lipsyncIndex = lipsyncSlot?.active_index ?? 0;
  const activeLipsyncEntry = lipsyncSlot?.versions[lipsyncIndex] ?? null;

  useEffect(() => {
    setConfirmDeleteRush(false);
  }, [plan.plan_id, rushIndex]);

  useEffect(() => {
    const startVal = plan.trim_start_sec ?? 0;
    const endVal =
      plan.trim_end_sec ??
      plan.duree_rush_reelle_sec ??
      plan.duree_cible_sec ??
      plan.duree_estimee_sec ??
      4;
    setTrimStartInput(String(Number(startVal.toFixed(2))));
    setTrimEndInput(String(Number(endVal.toFixed(2))));
  }, [
    plan.plan_id,
    plan.trim_start_sec,
    plan.trim_end_sec,
    plan.duree_rush_reelle_sec,
    rushSlot?.active_version,
  ]);

  const keyframeSrc = resolveClipKeyframeMediaUrl(plan, projectId, episodeId, {
    isFixture,
    canLoadCompanionMedia: true,
  });

  const flowRushSrc = canLoadCompanionMedia
    ? resolveCompanionMediaUrl(
        (!isPreviewRushActive && activeRushEntry?.media_url) ||
          plan.video_source_url ||
          plan.flow_rush_media_url ||
          plan.flow_rush_rel_path,
        projectId,
        episodeId,
      )
    : null;
  const lipsyncSrc = canLoadCompanionMedia
    ? resolveCompanionMediaUrl(
        plan.lipsync_url ?? plan.lipsync_media_url ?? plan.lipsync_rel_path,
        projectId,
        episodeId,
      )
    : null;

  const activeKenBurnsJob = jobs.find(
    (j) =>
      j.action === "ken_burns_2d" &&
      j.metadata?.plan_id === plan.plan_id &&
      (j.status === "QUEUED" || j.status === "RUNNING"),
  );
  const activeLipsyncJob = jobs.find(
    (j) =>
      j.action === "lipsync_local" &&
      j.metadata?.plan_id === plan.plan_id &&
      (j.status === "QUEUED" || j.status === "RUNNING"),
  );

  const prevKenBurnsJobIdRef = useRef<string | null>(null);
  const prevLipsyncJobIdRef = useRef<string | null>(null);

  useEffect(() => {
    prevKenBurnsJobIdRef.current = null;
    prevLipsyncJobIdRef.current = null;
  }, [plan.plan_id]);

  useEffect(() => {
    const prevKbId = prevKenBurnsJobIdRef.current;
    if (activeKenBurnsJob) {
      prevKenBurnsJobIdRef.current = activeKenBurnsJob.job_id;
    } else if (prevKbId) {
      const finishedKb = jobs.find((j) => j.job_id === prevKbId);
      if (finishedKb?.status === "SUCCEEDED") {
        prevKenBurnsJobIdRef.current = null;
        if (compareModeRef.current === "after") {
          setLocalCompareMode("before");
          onCompareModeChange?.("before");
        }
      } else if (finishedKb && finishedKb.status !== "QUEUED" && finishedKb.status !== "RUNNING") {
        prevKenBurnsJobIdRef.current = null;
      }
    }

    const prevLsId = prevLipsyncJobIdRef.current;
    if (activeLipsyncJob) {
      prevLipsyncJobIdRef.current = activeLipsyncJob.job_id;
    } else if (prevLsId) {
      const finishedLs = jobs.find((j) => j.job_id === prevLsId);
      if (finishedLs?.status === "SUCCEEDED") {
        prevLipsyncJobIdRef.current = null;
        if (compareModeRef.current === "before") {
          setLocalCompareMode("after");
          onCompareModeChange?.("after");
        }
      } else if (finishedLs && finishedLs.status !== "QUEUED" && finishedLs.status !== "RUNNING") {
        prevLipsyncJobIdRef.current = null;
      }
    }
  }, [activeKenBurnsJob, activeLipsyncJob, jobs, onCompareModeChange]);

  const runAction = async (
    key: string,
    fn: () => Promise<void>,
    successText?: string,
    errorScope: ErrorScope = "top",
  ) => {
    if (readOnly) {
      return;
    }
    setBusyKey(key);
    setErrorState(null);
    setStatusMsg(null);
    try {
      await fn();
      if (successText) {
        setStatusMsg(successText);
      }
    } catch (err) {
      if (err instanceof CompanionHttpError && err.status === 409) {
        const rawMsg = err.message?.trim()
          ? err.message
          : "Ajoutez d'abord la vidéo source et la voix de ce clip.";
        setErrorState({ scope: errorScope, message: sanitizeMontageUiMessage(rawMsg) });
      } else {
        const rawMsg = err instanceof Error ? err.message : "Action vidéo impossible sur ce clip.";
        setErrorState({ scope: errorScope, message: sanitizeMontageUiMessage(rawMsg) });
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleCopyPrompt = async (customText?: string) => {
    const textToCopy = customText ?? flowCard?.flow_prompt_en ?? flowCard?.prompt_en;
    if (!textToCopy) {
      return;
    }
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(textToCopy);
      }
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      setCopiedPrompt(true);
    }
  };

  const handleUploadFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || readOnly) {
      return;
    }
    await runAction(
      "upload-rush",
      async () => {
        const contentBase64 = isFixture ? "AAAA" : await readFileAsBase64(file);
        await importClipRushAction(plan.plan_id, {
          source: "upload",
          filename: file.name.endsWith(".mp4") ? file.name : `${file.name}.mp4`,
          content_base64: contentBase64,
        });
        switchCompareToBefore();
      },
      `Vidéo « ${formatFlowInboxItemLabel(file.name, plan.clip_code)} » importée`,
    );
  };

  const handleUploadLipsyncFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || readOnly) {
      return;
    }
    if (!file.name.toLowerCase().endsWith(".mp4")) {
      setStatusMsg(null);
      setErrorState({
        scope: "lipsync",
        message: "Veuillez sélectionner un fichier vidéo au format .mp4.",
      });
      return;
    }
    await runAction(
      "upload-lipsync",
      async () => {
        const contentBase64 = isFixture ? "AAAA" : await readFileAsBase64(file);
        await importClipLipsyncAction(plan.plan_id, {
          filename: file.name,
          content_base64: contentBase64,
        });
        switchCompareToAfter();
      },
      "Vidéo synchronisée importée et activée.",
      "lipsync",
    );
  };

  const hasSpokenVoice = Boolean(
    plan.lipsync_required ||
      (plan.duree_audio_reelle_sec ?? plan.duree_audio_sec ?? 0) > 0 ||
      plan.audio_rel_paths.length > 0 ||
      Boolean(plan.voice_url) ||
      (plan.dialogue && plan.dialogue.trim().length > 0) ||
      plan.dialogues.length > 0,
  );
  const isJCutActive =
    (plan.audio_lead_in_sec ?? 0) > 0 ||
    String(plan.chevauchement_sonore ?? "") === "j_cut" ||
    plan.chevauchement_sonore === "son_en_avance";
  const parsedVoiceOffset = Number(voiceOffsetInput.replace(",", "."));
  const voiceOffsetNum = Number.isFinite(parsedVoiceOffset)
    ? Math.round(Math.min(30, Math.max(0, parsedVoiceOffset)) * 100) / 100
    : 0;
  const savedVoiceOffset = Math.round((plan.voice_offset_sec ?? 0) * 100) / 100;
  const voiceDur = plan.duree_audio_reelle_sec ?? plan.duree_audio_sec ?? 0;
  const activeVideoDur =
    plan.duree_rush_reelle_sec != null && plan.duree_rush_reelle_sec > 0
      ? plan.duree_rush_reelle_sec
      : (plan.duree_cible_sec ?? plan.duree_estimee_sec ?? 0);
  const clipDur =
    plan.trim_start_sec != null &&
    plan.trim_end_sec != null &&
    plan.trim_end_sec > plan.trim_start_sec
      ? plan.trim_end_sec - plan.trim_start_sec
      : activeVideoDur;
  const voiceMarginSec = voiceDur > 0 ? VOICE_END_MARGIN_SEC : 0;
  const totalNeed = Math.round((voiceOffsetNum + voiceDur + voiceMarginSec) * 100) / 100;
  const voiceOffsetExceedsClip =
    voiceDur > 0 &&
    clipDur > 0 &&
    voiceOffsetNum + voiceDur + VOICE_END_MARGIN_SEC > clipDur + 1e-6;

  const inboxItems = flowInbox?.items ?? [];
  const suggestedItem =
    inboxItems.find(
      (item) =>
        item.suggested_clip_code === plan.clip_code ||
        item.suggested_plan_id === plan.plan_id ||
        item.suggested_clip === plan.clip_code,
    ) ?? null;

  const showFlowTools =
    !readOnly &&
    (plan.niveau_fabrication === "ANIMATION_FLOW" ||
      plan.niveau_fabrication === "LIPSYNC_LOCAL");

  const renderPreviewSurface = (mode: "before" | "after") => {
    const src = mode === "before" ? flowRushSrc : lipsyncSrc ?? flowRushSrc;
    const stateLabel =
      mode === "before"
        ? "Avant — Vidéo brute"
        : plan.has_lipsync
          ? "Après — Visage synchronisé"
          : "Aperçu vidéo du clip";
    const fileLabel =
      mode === "before"
        ? activeRushEntry?.label || (plan.has_flow_rush ? "Vidéo source active" : "Aucune vidéo source")
        : activeLipsyncEntry?.label ||
          (plan.has_lipsync ? "Visage synchronisé" : plan.has_flow_rush ? "Vidéo source active" : "Aucune vidéo prête");

    const videoCacheKey =
      mode === "before"
        ? `${src ?? ""}::rush-${rushSlot?.active_version ?? 0}-${rushSlot?.sha256 ?? ""}`
        : `${src ?? ""}::ls-${lipsyncSlot?.active_version ?? 0}-${lipsyncSlot?.sha256 ?? ""}`;

    const boundedTrimLabel = formatBoundedTrimLabel(
      plan.trim_start_sec,
      plan.trim_end_sec,
    );

    if (canLoadCompanionMedia && src) {
      return (
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-bold text-[#A3A3AD]">{stateLabel}</span>
          <div className="mx-auto w-full max-w-[240px]">
            <MediaVideoPreview
              key={videoCacheKey}
              src={src}
              poster={keyframeSrc}
              label={`${plan.clip_code} — ${stateLabel}`}
              aspectRatio={aspectRatio}
              trimStartSec={plan.trim_start_sec ?? null}
              trimEndSec={plan.trim_end_sec ?? null}
            />
          </div>
          {boundedTrimLabel && (
            <p className="text-center text-[11px] tabular-nums text-[#38BDF8]">
              {boundedTrimLabel}
            </p>
          )}
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-1.5 rounded-lg border border-[#2C2C34] bg-[#121212] p-2.5">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
              mode === "before"
                ? "bg-[#38BDF8]/20 text-[#38BDF8]"
                : "bg-[#34D399]/20 text-[#34D399]"
            }`}
          >
            {stateLabel}
          </span>
          <span className="truncate text-[11px] text-[#A3A3AD]">{fileLabel}</span>
        </div>
        {plan.has_flow_rush || plan.has_lipsync ? (
          <div className="mx-auto w-full max-w-[160px]">
            <MediaImagePreview
              src={keyframeSrc}
              alt={`${plan.clip_code} — ${stateLabel}`}
              aspectRatio={aspectRatio}
              fallbackTitle={`${plan.clip_code} · ${stateLabel}`}
            />
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center gap-1.5 rounded border border-dashed border-[#2C2C34] bg-[#0B0B0D] py-5 text-center text-xs text-[#949494]">
            <Video className="h-5 w-5 text-[#7A7A7A]" aria-hidden="true" />
            <span>Aucune vidéo générée ou importée sur ce clip.</span>
          </div>
        )}
      </div>
    );
  };

  const renderCompactVideoStatus = (mode: "before" | "after") => {
    const stateLabel =
      mode === "before"
        ? "Avant — Vidéo brute"
        : plan.has_lipsync
          ? "Après — Visage synchronisé"
          : "Aperçu vidéo du clip";
    const fileLabel =
      mode === "before"
        ? activeRushEntry?.label || (plan.has_flow_rush ? "Vidéo source active" : "Aucune vidéo source")
        : activeLipsyncEntry?.label ||
          (plan.has_lipsync ? "Visage synchronisé" : plan.has_flow_rush ? "Vidéo source active" : "Aucune vidéo prête");
    const hasVideo = plan.has_flow_rush || plan.has_lipsync;

    return (
      <div className="flex flex-col gap-1.5 rounded-lg border border-[#2C2C34] bg-[#121212] p-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
              mode === "before"
                ? "bg-[#38BDF8]/20 text-[#38BDF8]"
                : "bg-[#34D399]/20 text-[#34D399]"
            }`}
          >
            {stateLabel}
          </span>
          <span className="truncate text-[11px] text-[#A3A3AD]">{fileLabel}</span>
        </div>
        <p className="text-[11px] text-[#949494]">
          {hasVideo
            ? "Affiché dans le moniteur principal (activez Côte à côte pour comparer deux flux)."
            : "Aucune vidéo générée ou importée sur ce clip."}
        </p>
        {hasVideo && formatBoundedTrimLabel(plan.trim_start_sec, plan.trim_end_sec) && (
          <p className="text-[11px] tabular-nums text-[#38BDF8]">
            {formatBoundedTrimLabel(plan.trim_start_sec, plan.trim_end_sec)}
          </p>
        )}
      </div>
    );
  };

  return (
    <section
      aria-label="Vidéo du clip et comparaison"
      className="flex min-w-0 flex-col gap-3 rounded-lg border border-[#2C2C34] bg-[#1B1B20] p-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Film className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
          <h3 className="text-xs font-bold text-[#F2F2F2]">Vidéo &amp; comparaison</h3>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          {plan.stale_rush && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FB7185] px-2 py-0.5 text-[11px] font-bold text-[#121212]">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>Vidéo à rafraîchir</span>
            </span>
          )}
          {plan.stale_lipsync && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#A78BFA] px-2 py-0.5 text-[11px] font-bold text-[#121212]">
              <span>Visage à resynchroniser</span>
            </span>
          )}
        </div>
      </div>

      {statusMsg && (
        <p
          className="flex items-center gap-1.5 rounded border border-[#34D399] bg-[#121212] px-2.5 py-1.5 text-xs font-semibold text-[#34D399]"
          role="status"
        >
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{statusMsg}</span>
        </p>
      )}
      {errorState?.scope === "top" && (
        <p
          className="rounded border border-[#FB7185] bg-[#121212] px-2.5 py-1.5 text-xs text-[#FB7185]"
          role="alert"
        >
          {errorState.message}
        </p>
      )}

      {/* A. Comparateur Avant / Après */}
      {plan.has_before_after && (
        <div
          role="group"
          aria-label="Comparateur Avant et Après synchronisation"
          className="flex flex-wrap gap-1 rounded-md border border-[#7A7A7A] bg-[#121212] p-1"
        >
          <button
            type="button"
            aria-label="Avant (vidéo brute)"
            title="Avant (vidéo brute)"
            aria-pressed={compareMode === "before"}
            onClick={() => setCompareMode("before")}
            className={`inline-flex min-h-[44px] flex-1 items-center justify-center rounded px-2.5 py-1.5 text-xs font-semibold leading-tight md:min-h-[36px] ${
              compareMode === "before"
                ? "bg-[#38BDF8] font-bold text-[#121212]"
                : "text-[#A3A3AD] hover:text-[#F2F2F2]"
            }`}
          >
            Avant
          </button>
          <button
            type="button"
            aria-label="Après (visage synchronisé)"
            title="Après (visage synchronisé)"
            aria-pressed={compareMode === "after"}
            onClick={() => setCompareMode("after")}
            className={`inline-flex min-h-[44px] flex-1 items-center justify-center rounded px-2.5 py-1.5 text-xs font-semibold leading-tight md:min-h-[36px] ${
              compareMode === "after"
                ? "bg-[#34D399] font-bold text-[#121212]"
                : "text-[#A3A3AD] hover:text-[#F2F2F2]"
            }`}
          >
            Après
          </button>
          <button
            type="button"
            aria-label="Côte à côte"
            title="Côte à côte"
            aria-pressed={compareMode === "split"}
            onClick={() => setCompareMode("split")}
            className={`hidden min-h-[44px] items-center justify-center rounded px-2.5 py-1.5 text-xs font-semibold leading-tight md:min-h-[36px] lg:inline-flex ${
              compareMode === "split"
                ? "bg-[#F59E0B] font-bold text-[#121212]"
                : "text-[#A3A3AD] hover:text-[#F2F2F2]"
            }`}
          >
            Côte à côte
          </button>
        </div>
      )}

      {plan.has_before_after && compareMode === "split" ? (
        <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
          {renderPreviewSurface("before")}
          {renderPreviewSurface("after")}
        </div>
      ) : (
        renderCompactVideoStatus(plan.has_before_after && compareMode === "before" ? "before" : "after")
      )}

      {/* Navigateurs de prises vidéo & synchro (édition PC uniquement) */}
      {!readOnly && (rushTotal > 0 || lipsyncTotal > 0) && (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {rushTotal > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <div className="inline-flex items-center gap-1 rounded-md border border-[#7A7A7A] bg-[#121212] px-1.5 py-0.5">
                  <button
                    type="button"
                    aria-label="Prise vidéo précédente"
                    disabled={rushTotal <= 1 || busyKey !== null}
                    onClick={() => {
                      setPreviewRushIndex((safePreviewRushIndex - 1 + rushTotal) % rushTotal);
                      switchCompareToBefore();
                    }}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-[#F2F2F2] disabled:opacity-40 md:h-7 md:w-7 md:min-h-0 md:min-w-0"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <span className="px-1 text-xs font-bold tabular-nums text-[#F2F2F2]">
                    Vidéo {safePreviewRushIndex + 1} / {rushTotal}
                  </span>
                  <button
                    type="button"
                    aria-label="Prise vidéo suivante"
                    disabled={rushTotal <= 1 || busyKey !== null}
                    onClick={() => {
                      setPreviewRushIndex((safePreviewRushIndex + 1) % rushTotal);
                      switchCompareToBefore();
                    }}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-[#F2F2F2] disabled:opacity-40 md:h-7 md:w-7 md:min-h-0 md:min-w-0"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                {isPreviewRushActive ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#34D399]/20 px-2 py-0.5 text-[11px] font-bold text-[#34D399]">
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    <span>Vidéo active</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={() =>
                      void runAction(
                        "select-rush",
                        async () => {
                          await selectClipRushVersionAction(plan.plan_id, {
                            active_index: safePreviewRushIndex,
                          });
                          switchCompareToBefore();
                        },
                        "Prise vidéo active mise à jour",
                      )
                    }
                    className="inline-flex min-h-[36px] items-center rounded-md bg-[#34D399] px-2.5 text-xs font-bold text-[#121212] hover:opacity-90 disabled:opacity-40 md:h-7 md:min-h-0"
                  >
                    Utiliser cette vidéo
                  </button>
                )}
                {activeRushEntry?.label && (
                  <span className="text-[11px] font-medium text-[#A3A3AD]">
                    {activeRushEntry.label}
                  </span>
                )}
                {rushTotal > 1 && activeRushEntry && (
                  <button
                    type="button"
                    aria-label="Supprimer cette prise"
                    title="Supprimer cette prise"
                    disabled={busyKey !== null}
                    onClick={() => setConfirmDeleteRush(true)}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-[#7A7A7A] bg-[#121212] text-[#A3A3AD] hover:border-[#FB7185] hover:text-[#FB7185] disabled:opacity-40 md:h-7 md:w-7 md:min-h-0 md:min-w-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}

            {lipsyncTotal > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <div className="inline-flex items-center gap-1 rounded-md border border-[#34D399]/60 bg-[#121212] px-1.5 py-0.5">
                  <button
                    type="button"
                    aria-label="Prise synchro précédente"
                    disabled={lipsyncTotal <= 1 || busyKey !== null}
                    onClick={() =>
                      void runAction("step-lipsync", async () => {
                        await selectClipLipsyncVersionAction(plan.plan_id, {
                          active_index: (lipsyncIndex - 1 + lipsyncTotal) % lipsyncTotal,
                        });
                        switchCompareToAfter();
                      })
                    }
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-[#F2F2F2] disabled:opacity-40 md:h-7 md:w-7 md:min-h-0 md:min-w-0"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <span className="px-1 text-xs font-bold tabular-nums text-[#34D399]">
                    Synchro {lipsyncIndex + 1} / {lipsyncTotal}
                  </span>
                  <button
                    type="button"
                    aria-label="Prise synchro suivante"
                    disabled={lipsyncTotal <= 1 || busyKey !== null}
                    onClick={() =>
                      void runAction("step-lipsync", async () => {
                        await selectClipLipsyncVersionAction(plan.plan_id, {
                          active_index: (lipsyncIndex + 1) % lipsyncTotal,
                        });
                        switchCompareToAfter();
                      })
                    }
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-[#F2F2F2] disabled:opacity-40 md:h-7 md:w-7 md:min-h-0 md:min-w-0"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                {activeLipsyncEntry?.label && (
                  <span className="text-[11px] font-medium text-[#A3A3AD]">
                    {activeLipsyncEntry.label}
                  </span>
                )}
                <button
                  type="button"
                  aria-label="Supprimer cette prise synchro"
                  title="Supprimer cette prise synchro"
                  disabled={busyKey !== null}
                  onClick={() => setConfirmDeleteLipsync(true)}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-[#7A7A7A] bg-[#121212] text-[#A3A3AD] hover:border-[#FB7185] hover:text-[#FB7185] disabled:opacity-40 md:h-7 md:w-7 md:min-h-0 md:min-w-0"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          {confirmDeleteLipsync && lipsyncTotal > 0 && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#FB7185] bg-[#261318] p-2.5 text-xs text-[#F2F2F2]"
            >
              <span>
                Envoyer la prise synchro «{" "}
                {activeLipsyncEntry?.label || `Synchro ${lipsyncIndex + 1}`} » à la Corbeille ?
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busyKey !== null}
                  onClick={() =>
                    void runAction(
                      "delete-lipsync",
                      async () => {
                        const res = await deleteClipLipsyncVersionAction(
                          plan.plan_id,
                          lipsyncIndex,
                        );
                        setConfirmDeleteLipsync(false);
                        if (res && res.remaining_count === 0) {
                          setCompareMode("before");
                        }
                      },
                      "Prise synchro envoyée à la Corbeille",
                    )
                  }
                  className="inline-flex min-h-[44px] items-center rounded-md bg-[#FB7185] px-3 text-xs font-bold text-[#121212] hover:opacity-90 disabled:opacity-40 md:h-8 md:min-h-0"
                >
                  Confirmer la suppression synchro
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteLipsync(false)}
                  className="inline-flex min-h-[44px] items-center rounded-md border border-[#7A7A7A] bg-[#24242A] px-3 text-xs font-semibold text-[#F2F2F2] hover:bg-[#2C2C34] md:h-8 md:min-h-0"
                >
                  Annuler
                </button>
              </div>
            </div>
          )}

          {confirmDeleteRush && rushTotal > 1 && activeRushEntry && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#FB7185] bg-[#261318] p-2.5 text-xs text-[#F2F2F2]"
            >
              <span>
                Envoyer la prise « {activeRushEntry.label || `Vidéo ${rushIndex + 1}`} » à la Corbeille ?
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busyKey !== null}
                  onClick={() =>
                    void runAction(
                      "delete-rush",
                      async () => {
                        await deleteClipRushVersionAction(plan.plan_id, activeRushEntry.version);
                        setConfirmDeleteRush(false);
                      },
                      "Prise vidéo envoyée à la Corbeille",
                    )
                  }
                  className="inline-flex min-h-[44px] items-center rounded-md bg-[#FB7185] px-3 text-xs font-bold text-[#121212] hover:opacity-90 disabled:opacity-40 md:h-8 md:min-h-0"
                >
                  Confirmer la suppression
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteRush(false)}
                  className="inline-flex min-h-[44px] items-center rounded-md border border-[#7A7A7A] bg-[#24242A] px-3 text-xs font-semibold text-[#F2F2F2] hover:bg-[#2C2C34] md:h-8 md:min-h-0"
                >
                  Annuler
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Raccord 1 clic (édition uniquement, remonté avant la Carte Google Flow — REX-PV-90) */}
      {!readOnly && (
        <div
          className={`flex flex-col gap-1.5 rounded-md border p-2.5 ${
            flowCard?.needs_previous_last_frame
              ? "border-[#34D399]/70 bg-[#13221D]"
              : "border-[#2C2C34] bg-[#121212]"
          }`}
        >
          {flowCard?.needs_previous_last_frame && (
            <span className="inline-flex w-fit items-center rounded-full bg-[#34D399]/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#34D399]">
              Raccord conseillé
            </span>
          )}
          <button
            type="button"
            disabled={busyKey !== null || plan.can_extract_last_frame === false}
            onClick={() =>
              void runAction("raccord-prev", async () => {
                const res = await extractKeyframeFromPreviousClipAction(plan.plan_id);
                if (res) {
                  setStatusMsg(
                    `Dernière image du clip ${res.previous_clip_code} reprise (Image ${res.versions.active_index + 1} / ${res.versions.total_versions}).`,
                  );
                }
              })
            }
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md border border-[#34D399] bg-[#1B1B20] px-3 text-xs font-bold text-[#34D399] hover:bg-[#24242A] disabled:opacity-40 md:h-8 md:min-h-0"
          >
            <ImageIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Reprendre la dernière image du clip précédent</span>
          </button>
          <p className="text-[11px] text-[#A3A3AD]">
            {plan.can_extract_last_frame === false && plan.last_frame_disabled_reason_fr
              ? plan.last_frame_disabled_reason_fr
              : "Extrait la dernière image du clip actif précédent comme nouvelle image clé de ce clip."}
          </p>
        </div>
      )}

      {/* B1. Carte Google Flow + Boîte de réception (remontée pour accès direct, édition uniquement) */}
      {showFlowTools && (
        <div className="flex flex-col gap-3 border-t border-[#2C2C34] pt-3">
          <FlowCardPanel
            projectId={projectId}
            episodeId={episodeId}
            plan={plan}
            flowCard={flowCard}
            episodeReferences={episodeReferences}
            episodeVariants={episodeReferenceVariants}
            episodeInspirations={episodeInspirations}
            copiedPrompt={copiedPrompt}
            busy={busyKey !== null}
            readOnly={readOnly}
            onCopyPrompt={(textToCopy) => void handleCopyPrompt(textToCopy)}
            onUpdateExtras={(extraRefs, extraInsps) =>
              runAction("flow-extras", async () => {
                await updateClipAction(plan.plan_id, {
                  flow_extra_reference_ids: extraRefs,
                  flow_extra_inspiration_ids: extraInsps,
                });
                if (!isFixture) {
                  const updatedCard = await loadClipFlowCardAction(plan.plan_id);
                  setRemoteFlowCard(updatedCard);
                }
              })
            }
            onToggleEndFrame={(enabled) =>
              runAction("flow-end-frame", async () => {
                await updateClipAction(plan.plan_id, {
                  use_next_clip_end_frame: enabled,
                });
                if (!isFixture) {
                  const updatedCard = await loadClipFlowCardAction(plan.plan_id);
                  setRemoteFlowCard(updatedCard);
                }
              })
            }
          />

          <FlowGuideAccordion />

          {/* Boîte de réception Google Flow (Téléchargements) */}
          <div className="flex flex-col gap-2 rounded-md border border-[#2C2C34] bg-[#121212] p-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#38BDF8]">
                <FolderDown className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Boîte de réception ({inboxItems.length})</span>
              </span>
              <button
                type="button"
                disabled={busyKey !== null}
                onClick={() =>
                  void runAction("refresh-inbox", async () => {
                    await refreshFlowInboxAction(20);
                  })
                }
                className="inline-flex min-h-[44px] items-center gap-1 rounded border border-[#7A7A7A] bg-[#1B1B20] px-2.5 text-[11px] font-semibold text-[#F2F2F2] hover:bg-[#24242A] disabled:opacity-40 md:h-7 md:min-h-0"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                <span>Actualiser</span>
              </button>
            </div>

            {inboxItems.length === 0 ? (
              <p className="text-xs text-[#949494]">
                Aucun .mp4 détecté dans votre dossier Téléchargements — vos exports Google Flow apparaîtront ici automatiquement.
              </p>
            ) : (
              <ul className="flex flex-col gap-1.5">
                {inboxItems.map((item) => {
                  const isSuggested = suggestedItem?.filename === item.filename;
                  return (
                    <li
                      key={item.filename}
                      className={`flex flex-col gap-1.5 rounded border p-2 text-xs ${
                        isSuggested
                          ? "border-[#34D399] bg-[#34D399]/10"
                          : "border-[#2C2C34] bg-[#1B1B20]"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="break-all font-semibold text-[#F2F2F2]">
                          {formatFlowInboxItemLabel(
                            item.filename,
                            item.suggested_clip_code ?? plan.clip_code,
                          )}
                        </span>
                        {isSuggested && (
                          <span className="rounded-full bg-[#34D399] px-2 py-0.5 text-[10px] font-bold text-[#121212]">
                            Suggéré pour ce clip
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] text-[#A3A3AD]">
                          {item.duration_sec != null ? `${item.duration_sec.toFixed(1)} s · ` : ""}
                          {formatFileSizeFr(item.size_bytes)}
                        </span>
                        <button
                          type="button"
                          disabled={busyKey !== null}
                          onClick={() =>
                            void runAction(
                              `import-${item.filename}`,
                              async () => {
                                await importClipRushAction(plan.plan_id, {
                                  source: "inbox",
                                  filename: item.filename,
                                });
                                switchCompareToBefore();
                              },
                              `Vidéo « ${formatFlowInboxItemLabel(
                                item.filename,
                                item.suggested_clip_code ?? plan.clip_code,
                              )} » importée`,
                            )
                          }
                          className="inline-flex min-h-[44px] items-center gap-1 rounded bg-[#38BDF8] px-2.5 text-[11px] font-bold text-[#121212] hover:opacity-90 disabled:opacity-50 md:h-7 md:min-h-0"
                        >
                          <span>Importer ce fichier</span>
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept=".mp4,video/mp4"
              aria-label="Sélectionner un fichier vidéo"
              onChange={(e) => void handleUploadFile(e)}
              className="sr-only"
            />
            <button
              type="button"
              disabled={busyKey !== null}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-3 text-xs font-semibold text-[#F2F2F2] hover:bg-[#24242A] disabled:opacity-40 md:h-8 md:min-h-0"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Importer depuis un autre dossier (.mp4)</span>
            </button>
          </div>
        </div>
      )}

      {/* Rognage chirurgical non destructif — replié par défaut en Niveau 2 */}
      {!readOnly && plan.has_flow_rush && (
        <div className="flex flex-col rounded-md border border-[#2C2C34] bg-[#121212]">
          <button
            type="button"
            aria-expanded={trimOpen}
            aria-controls="clip-trim-panel"
            onClick={() => setTrimOpen((prev) => !prev)}
            className="flex min-h-[44px] w-full items-center justify-between gap-2 px-2.5 py-2 text-left hover:bg-[#1B1B20] md:min-h-[36px]"
          >
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#38BDF8]">
              <Scissors className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Rognage vidéo</span>
            </span>
            <span className="inline-flex items-center gap-2">
              {plan.trim_start_sec != null && plan.trim_end_sec != null && (
                <span className="rounded-full bg-[#38BDF8]/15 px-2 py-0.5 text-[10px] font-bold tabular-nums text-[#38BDF8]">
                  {plan.trim_start_sec.toFixed(1)} s – {plan.trim_end_sec.toFixed(1)} s
                </span>
              )}
              <ChevronDown
                className={`h-4 w-4 text-[#A3A3AD] transition-transform ${trimOpen ? "rotate-180" : ""}`}
                aria-hidden="true"
              />
            </span>
          </button>
          {trimOpen && (
            <div id="clip-trim-panel" className="flex flex-col gap-2 border-t border-[#2C2C34] p-2.5">
              <p className="text-[11px] text-[#A3A3AD]">
                Coupe non destructive (le rush d&apos;origine reste intact)
              </p>
              {(() => {
                const isSpokenClip = Boolean(
                  plan.dialogue?.trim() ||
                    plan.voix_off?.trim() ||
                    plan.dialogues.some((d) => Boolean(d.replique?.trim())),
                );
                const voiceDurationSec =
                  plan.duree_audio_reelle_sec ?? plan.duree_audio_sec ?? 0;
                const minVoiceEndSec = Number((voiceDurationSec + 0.18).toFixed(2));
                if (!isSpokenClip || voiceDurationSec <= 0) {
                  return null;
                }
                return (
                  <p className="text-[11px] font-medium text-[#38BDF8]">
                    Plan parlé : borne minimale ≥ fin de la voix + 0,18 s (
                    {minVoiceEndSec.toFixed(2).replace(".", ",")} s).
                  </p>
                );
              })()}
              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-1">
                  <label htmlFor="clip-trim-start" className="text-[11px] font-semibold text-[#A3A3AD]">
                    Début (s)
                  </label>
                  <input
                    id="clip-trim-start"
                    type="number"
                    min={0}
                    step={0.1}
                    value={trimStartInput}
                    onChange={(e) => setTrimStartInput(e.target.value)}
                    className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2.5 py-1.5 text-xs tabular-nums text-[#F2F2F2] md:min-h-0"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="clip-trim-end" className="text-[11px] font-semibold text-[#A3A3AD]">
                    Fin (s)
                  </label>
                  <input
                    id="clip-trim-end"
                    type="number"
                    min={0.5}
                    step={0.1}
                    value={trimEndInput}
                    onChange={(e) => setTrimEndInput(e.target.value)}
                    className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2.5 py-1.5 text-xs tabular-nums text-[#F2F2F2] md:min-h-0"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busyKey !== null}
                  onClick={() => {
                    const startVal = Number(trimStartInput);
                    const endVal = Number(trimEndInput);
                    if (!Number.isFinite(startVal) || !Number.isFinite(endVal) || startVal < 0) {
                      setErrorState({
                        scope: "trim",
                        message: "Saisissez des bornes de début et de fin valides.",
                      });
                      setStatusMsg(null);
                      return;
                    }
                    if (endVal <= startVal || endVal - startVal < 0.5 - 1e-6) {
                      setErrorState({
                        scope: "trim",
                        message: "La durée conservée doit être d'au moins 0,5 s.",
                      });
                      setStatusMsg(null);
                      return;
                    }
                    const isSpokenClip = Boolean(
                      plan.dialogue?.trim() ||
                        plan.voix_off?.trim() ||
                        plan.dialogues.some((d) => Boolean(d.replique?.trim())),
                    );
                    const voiceDurationSec =
                      plan.duree_audio_reelle_sec ?? plan.duree_audio_sec ?? 0;
                    if (isSpokenClip && voiceDurationSec > 0) {
                      const minVoiceEndSec = Number(
                        (voiceDurationSec + VOICE_END_MARGIN_SEC).toFixed(2),
                      );
                      if (
                        endVal < voiceDurationSec + VOICE_END_MARGIN_SEC - 1e-6 ||
                        endVal - startVal < voiceDurationSec + VOICE_END_MARGIN_SEC - 1e-6
                      ) {
                        setErrorState({
                          scope: "trim",
                          message: `La coupe demandée tronquerait la voix : la fin doit rester au moins à ${minVoiceEndSec.toFixed(2).replace(".", ",")} s (fin de la voix + 0,18 s).`,
                        });
                        setStatusMsg(null);
                        return;
                      }
                    }
                    void runAction(
                      "trim-video",
                      async () => {
                        const res = await trimClipVideoAction(plan.plan_id, {
                          trim_start_sec: startVal,
                          trim_end_sec: endVal,
                        });
                        if (res) {
                          setStatusMsg(
                            `Coupe non destructive enregistrée (${startVal.toFixed(1)} s – ${endVal.toFixed(1)} s). Le rush d'origine reste intact.`,
                          );
                        }
                      },
                      undefined,
                      "trim",
                    );
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-[#38BDF8] px-3 text-xs font-bold text-[#121212] hover:opacity-90 disabled:opacity-40 md:h-8 md:min-h-0"
                >
                  <Scissors className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Rogner la vidéo</span>
                </button>
                <button
                  type="button"
                  disabled={
                    busyKey !== null ||
                    (plan.trim_start_sec == null && plan.trim_end_sec == null)
                  }
                  onClick={() =>
                    void runAction(
                      "trim-reset",
                      async () => {
                        await trimClipVideoAction(plan.plan_id, { reset: true });
                        setStatusMsg("Coupe réinitialisée : le rush d'origine est lu en entier.");
                      },
                      undefined,
                      "trim",
                    )
                  }
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-3 text-xs font-semibold text-[#F2F2F2] hover:bg-[#24242A] disabled:opacity-40 md:h-8 md:min-h-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Réinitialiser la coupe</span>
                </button>
              </div>
              {errorState?.scope === "trim" && (
                <p
                  className="rounded border border-[#FB7185] bg-[#1B1B20] px-2.5 py-1.5 text-xs text-[#FB7185]"
                  role="alert"
                >
                  {errorState.message}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* B2. Image animée 2D (KEN_BURNS_2D, édition uniquement) */}
      {!readOnly && plan.niveau_fabrication === "KEN_BURNS_2D" && (
        <div className="flex flex-col gap-2.5 border-t border-[#2C2C34] pt-3">
          <div className="flex flex-col gap-1">
            <label htmlFor="ken-burns-motion" className="text-xs font-semibold text-[#A3A3AD]">
              Mouvement de caméra
            </label>
            <select
              id="ken-burns-motion"
              value={motion}
              onChange={(e) => setMotion(e.target.value as KenBurnsMotion)}
              className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#121212] px-2.5 py-2 text-xs text-[#F2F2F2] md:min-h-0"
            >
              {MOTION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {activeKenBurnsJob ? (
            <JobProgressCard
              job={activeKenBurnsJob}
              title="Création de l'image animée 2D en cours…"
              accent="sky"
              onCancel={(jobId) => void cancelActiveJob(jobId)}
            />
          ) : (
            <button
              type="button"
              disabled={busyKey !== null || !plan.has_keyframe}
              onClick={() =>
                void runAction(
                  "ken-burns",
                  async () => {
                    await renderClipKenBurnsAction(plan.plan_id, { motion });
                  },
                  "Rendu Image animée 2D lancé",
                )
              }
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md bg-[#38BDF8] px-3 text-xs font-bold text-[#121212] hover:opacity-90 disabled:opacity-40 md:h-9 md:min-h-0"
            >
              <Video className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Créer l'image animée 2D</span>
            </button>
          )}
        </div>
      )}

      {/* B3. Synchronisation labiale PC & réglage du blanc avant le dialogue */}
      {!readOnly &&
        (plan.lipsync_required ||
          plan.niveau_fabrication === "LIPSYNC_LOCAL" ||
          hasSpokenVoice) && (
          <div className="flex flex-col gap-2.5 border-t border-[#2C2C34] pt-3">
            {hasSpokenVoice && (
              <div className="flex flex-col gap-1.5 rounded-md border border-[#2C2C34] bg-[#121212] p-2.5">
                <div className="flex flex-wrap items-end gap-2">
                  <div className="flex min-w-[140px] flex-1 flex-col gap-1">
                    <label
                      htmlFor="clip-voice-offset-input"
                      className="text-[11px] font-semibold text-[#F2F2F2]"
                    >
                      Blanc avant le dialogue (s)
                    </label>
                    <input
                      id="clip-voice-offset-input"
                      type="number"
                      min={0}
                      max={30}
                      step={0.1}
                      value={voiceOffsetInput}
                      disabled={busyKey !== null || isJCutActive}
                      onChange={(e) => setVoiceOffsetInput(e.target.value)}
                      className="min-h-[44px] w-full rounded border border-[#7A7A7A] bg-[#1B1B20] px-2.5 py-1.5 text-xs text-[#F2F2F2] disabled:opacity-50 md:min-h-[34px]"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={
                      busyKey !== null ||
                      isJCutActive ||
                      Math.abs(voiceOffsetNum - savedVoiceOffset) <= 1e-6
                    }
                    onClick={() =>
                      void runAction(
                        "voice-offset",
                        async () => {
                          await updateClipAction(plan.plan_id, {
                            voice_offset_sec: voiceOffsetNum,
                          });
                        },
                        "Blanc avant le dialogue enregistré.",
                        "lipsync",
                      )
                    }
                    className="inline-flex min-h-[44px] items-center justify-center rounded border border-[#7A7A7A] bg-[#24242A] px-3 text-xs font-semibold text-[#F2F2F2] hover:border-[#F59E0B] disabled:opacity-40 md:min-h-[34px]"
                  >
                    Appliquer
                  </button>
                </div>

                {isJCutActive && (
                  <p className="text-[11px] text-[#F59E0B]">
                    Désactivé lorsqu&apos;un chevauchement entrant (J-Cut) est actif.
                  </p>
                )}

                <p className="text-[11px] text-[#A3A3AD]">
                  {voiceDur > 0
                    ? `Blanc ${formatSecFr(voiceOffsetNum)} s + Dialogue ${formatSecFr(voiceDur)} s + marge ${formatSecFr(VOICE_END_MARGIN_SEC)} s = ${formatSecFr(totalNeed)} s / Clip ${formatSecFr(clipDur)} s`
                    : `Blanc ${formatSecFr(voiceOffsetNum)} s + Dialogue ${formatSecFr(voiceDur)} s = ${formatSecFr(totalNeed)} s / Clip ${formatSecFr(clipDur)} s`}
                </p>

                {voiceOffsetExceedsClip && (
                  <p
                    role="alert"
                    className="rounded border border-[#F59E0B] bg-[#241E12] px-2.5 py-1.5 text-[11px] font-medium text-[#F59E0B]"
                  >
                    Le blanc avant le dialogue et la réplique dépassent la durée du clip.
                    Réduisez le blanc ou allongez le clip.
                  </p>
                )}

                <p className="text-[11px] text-[#A3A3AD]">
                  Seule la partie parlée est synchronisée ; le blanc avant et après reste intact.
                </p>
              </div>
            )}

            {(plan.lipsync_required || plan.niveau_fabrication === "LIPSYNC_LOCAL") && (
              <>
                <p className="text-xs text-[#A3A3AD]">
                  Visage qui parle actif :{" "}
                  <span className="font-bold text-[#F2F2F2]">
                    {formatFaceSideFr(plan.face_side)}
                  </span>
                </p>

                {activeLipsyncJob ? (
                  <JobProgressCard
                    job={activeLipsyncJob}
                    title="Synchronisation du visage en cours…"
                    accent="violet"
                    onCancel={(jobId) => void cancelActiveJob(jobId)}
                  />
                ) : (
                  <div className="flex flex-col gap-1.5">
                    <button
                      type="button"
                      disabled={busyKey !== null || plan.can_lipsync === false}
                      onClick={() =>
                        void runAction(
                          "lipsync",
                          async () => {
                            await runClipLipsyncAction(plan.plan_id, {
                              face_side:
                                plan.face_side === "left" || plan.face_side === "right"
                                  ? plan.face_side
                                  : "center",
                            });
                          },
                          "Synchronisation du visage lancée",
                          "lipsync",
                        )
                      }
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md bg-[#A78BFA] px-3 text-xs font-bold text-[#121212] hover:opacity-90 disabled:opacity-40 md:h-9 md:min-h-0"
                    >
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {plan.stale_lipsync || plan.has_lipsync
                          ? "Resynchroniser ce clip"
                          : "Synchroniser le visage sur ce clip"}
                      </span>
                    </button>

                    {plan.stale_lipsync && plan.has_lipsync && (
                      <button
                        type="button"
                        disabled={busyKey !== null}
                        onClick={() =>
                          void runAction(
                            "acknowledge-lipsync",
                            async () => {
                              await acknowledgeClipLipsyncAction(plan.plan_id);
                            },
                            "Synchronisation actuelle conservée.",
                            "lipsync",
                          )
                        }
                        className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-[#7A7A7A] bg-[#121212] px-3 text-xs font-semibold text-[#F2F2F2] hover:border-[#34D399] disabled:opacity-40 md:h-9 md:min-h-0"
                      >
                        Conserver la synchro actuelle
                      </button>
                    )}

                    {plan.lipsync_required && (
                      <>
                        <input
                          ref={lipsyncFileInputRef}
                          type="file"
                          accept=".mp4,video/mp4"
                          aria-label="Importer une vidéo déjà synchronisée (.mp4)"
                          onChange={(e) => void handleUploadLipsyncFile(e)}
                          className="hidden"
                        />
                        <button
                          type="button"
                          disabled={busyKey !== null}
                          onClick={() => lipsyncFileInputRef.current?.click()}
                          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md border border-[#7A7A7A] bg-[#121212] px-3 text-xs font-semibold text-[#F2F2F2] hover:border-[#A78BFA] disabled:opacity-40 md:h-9 md:min-h-0"
                        >
                          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Importer une vidéo déjà synchronisée (.mp4)</span>
                        </button>
                      </>
                    )}

                    {plan.can_lipsync === false && (
                      <p className="text-[11px] text-[#F59E0B]">
                        {sanitizeMontageUiMessage(
                          plan.lipsync_disabled_reason_fr ||
                            "Ajoutez d'abord la vidéo source et la voix de ce clip.",
                        )}
                      </p>
                    )}
                  </div>
                )}
              </>
            )}

            {errorState?.scope === "lipsync" && (
              <p
                className="rounded border border-[#FB7185] bg-[#121212] px-2.5 py-1.5 text-xs text-[#FB7185]"
                role="alert"
              >
                {errorState.message}
              </p>
            )}
          </div>
        )}
    </section>
  );
}
