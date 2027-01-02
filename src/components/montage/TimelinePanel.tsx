import * as Dialog from "@radix-ui/react-dialog";
import { AlertTriangle, Check, Edit3, ImagePlus, Loader2, Music, Plus, Sparkles, Volume2, X } from "lucide-react";
import { useMemo, useState } from "react";
import {
  SceneKeyframesBatch409ErrorSchema,
  type EpisodeDetailResponse,
  type EpisodePlan,
  type EpisodeScene,
} from "../../contracts/companionSchemas";
import { useStudioStore } from "../../hooks/useStudioStore";
import { CompanionHttpError } from "../../lib/companionClient";
import { formatReadableRefLabel } from "../histoire/refFormatters";
import { formatMusicSegmentTitle } from "./AudioTracksPanel";
import { FabricationModeControl } from "./FabricationModeControl";
import { WaveformTrack } from "./WaveformTrack";

interface TimelinePanelProps {
  episodeDetail: EpisodeDetailResponse;
  activePlans: EpisodePlan[];
  selectedPlanId: string;
  playingPlanId?: string | null;
  previewedDiscarded: EpisodePlan | null;
  readOnly: boolean;
  onSelectPlan: (planId: string) => void;
  onSelectAudioTrack: (tab: "music" | "sfx", itemId?: string) => void;
}

export function fabricationDisplayLabel(mode: EpisodePlan["niveau_fabrication"]): string {
  switch (mode) {
    case "LIPSYNC_LOCAL":
      return "Synchronisation labiale PC";
    case "KEN_BURNS_2D":
      return "Image animée 2D";
    default:
      return "Animation Google Flow";
  }
}

function isPlanVoiceGenerated(plan: EpisodePlan): boolean {
  if (plan.voice_status === "generated") {
    return true;
  }
  if (plan.voice_status === "planned" || plan.voice_status === "muted") {
    return false;
  }
  return plan.audio_rel_paths.length > 0 || Boolean(plan.voice_url);
}

function resolveAudioBadge(plan: EpisodePlan): {
  label: string;
  classes: string;
} {
  const mode =
    plan.audio_badge_mode ??
    (isPlanVoiceGenerated(plan)
      ? plan.lipsync_required
        ? "voice_ready"
        : "voice_only_no_lipsync"
      : plan.dialogues.length > 0 || Boolean(plan.dialogue?.trim()) || Boolean(plan.voix_off?.trim())
        ? "voice_missing"
        : "muted");
  switch (mode) {
    case "voice_ready":
      return {
        label: "Voix prête",
        classes: "bg-[#34D399]/20 text-[#6EE7B7]",
      };
    case "voice_missing":
      return {
        label: "Voix à générer",
        classes: "bg-[#F59E0B]/20 text-[#FCD34D]",
      };
    case "voice_only_no_lipsync":
      return {
        label: "Voix seule (sans synchro)",
        classes: "bg-[#38BDF8]/20 text-[#7DD3FC]",
      };
    default:
      return {
        label: "Muet",
        classes: "bg-[#24242A] text-[#A3A3AD]",
      };
  }
}

export function TimelinePanel({
  episodeDetail,
  activePlans,
  selectedPlanId,
  playingPlanId = null,
  previewedDiscarded,
  readOnly,
  onSelectPlan,
  onSelectAudioTrack,
}: TimelinePanelProps) {
  const {
    createSceneAction,
    updateSceneAction,
    createClipAction,
    runSceneMissingKeyframesBatch,
    jobs,
  } = useStudioStore();
  const isSceneCompleteMode =
    (episodeDetail.default_fabrication_mode ??
      episodeDetail.project_default_fabrication_mode) === "SCENE_COMPLETE_IA";
  const [sceneFilter, setSceneFilter] = useState<string>("ALL");
  const [launchingSceneId, setLaunchingSceneId] = useState<string | null>(null);
  const [sceneBatchError, setSceneBatchError] = useState<{
    sceneId: string;
    message: string;
  } | null>(null);

  const activeKeyframesBatchJob = useMemo(
    () =>
      jobs.find(
        (j) =>
          j.action === "scene_keyframes_batch" &&
          j.metadata?.episode_id === episodeDetail.episode_id &&
          (j.status === "QUEUED" || j.status === "RUNNING"),
      ) ?? null,
    [episodeDetail.episode_id, jobs],
  );

  // Modal + Scène
  const [newSceneOpen, setNewSceneOpen] = useState(false);
  const [sceneTitle, setSceneTitle] = useState("");
  const [sceneAtmosphere, setSceneAtmosphere] = useState("");
  const [initialClipDesc, setInitialClipDesc] = useState("");
  const [busyScene, setBusyScene] = useState(false);
  const [sceneError, setSceneError] = useState<string | null>(null);

  // Inline edit scene
  const [editingSceneId, setEditingSceneId] = useState<string | null>(null);
  const [editSceneTitle, setEditSceneTitle] = useState("");
  const [editSceneAtmosphere, setEditSceneAtmosphere] = useState("");

  // Modal + Clip intercalaire
  const [newClipOpen, setNewClipOpen] = useState(false);
  const [afterClipRef, setAfterClipRef] = useState<string>("");
  const [newClipDesc, setNewClipDesc] = useState("");
  const [newClipDur, setNewClipDur] = useState<number>(4);
  const [newClipMode, setNewClipMode] = useState<EpisodePlan["niveau_fabrication"]>("ANIMATION_FLOW");
  const [busyClip, setBusyClip] = useState(false);
  const [clipError, setClipError] = useState<string | null>(null);

  const scenesMeta = useMemo(() => {
    const map = new Map<string, EpisodeScene>();
    for (const sc of episodeDetail.scenes) {
      map.set(sc.scene_id, sc);
    }
    for (const plan of activePlans) {
      if (!map.has(plan.scene_id)) {
        map.set(plan.scene_id, {
          scene_id: plan.scene_id,
          acte: plan.acte,
          titre: `Scène ${plan.acte}`,
          atmosphere: "",
        });
      }
    }
    return Array.from(map.values());
  }, [activePlans, episodeDetail.scenes]);

  const visibleScenes = useMemo(
    () =>
      scenesMeta.filter(
        (sc) => sceneFilter === "ALL" || sc.scene_id === sceneFilter,
      ),
    [sceneFilter, scenesMeta],
  );

  const speakingPlans = useMemo(
    () =>
      activePlans.filter(
        (p) =>
          (sceneFilter === "ALL" || p.scene_id === sceneFilter) &&
          (p.dialogues.length > 0 || Boolean(p.voix_off) || Boolean(p.dialogue?.trim())),
      ),
    [activePlans, sceneFilter],
  );

  const activeSfxItems = useMemo(
    () => episodeDetail.sfx_items.filter((item) => !item.removed),
    [episodeDetail.sfx_items],
  );

  const openNewClipModal = () => {
    const fallbackCode =
      activePlans.find((p) => p.plan_id === selectedPlanId)?.clip_code ??
      activePlans[activePlans.length - 1]?.clip_code ??
      "";
    setAfterClipRef(fallbackCode);
    setNewClipDesc("");
    setNewClipDur(4);
    setNewClipMode("ANIMATION_FLOW");
    setClipError(null);
    setNewClipOpen(true);
  };

  const handleCreateScene = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (readOnly) {
      return;
    }
    const titre = sceneTitle.trim() || `Nouvelle scène ${scenesMeta.length + 1}`;
    setBusyScene(true);
    setSceneError(null);
    try {
      await createSceneAction({
        titre,
        atmosphere: sceneAtmosphere.trim(),
        create_initial_clip: true,
        initial_clip_description: initialClipDesc.trim() || undefined,
      });
      setNewSceneOpen(false);
      setSceneTitle("");
      setSceneAtmosphere("");
      setInitialClipDesc("");
    } catch (err) {
      setSceneError(err instanceof Error ? err.message : "Impossible de créer la scène.");
    } finally {
      setBusyScene(false);
    }
  };

  const handleSaveSceneEdit = async (sceneId: string) => {
    if (readOnly) {
      return;
    }
    try {
      await updateSceneAction(sceneId, {
        titre: editSceneTitle.trim() || sceneId,
        atmosphere: editSceneAtmosphere.trim(),
      });
      setEditingSceneId(null);
    } catch {
      // keep edit open on error
    }
  };

  const handleGenerateMissingKeyframes = async (sceneId: string) => {
    if (readOnly || activeKeyframesBatchJob || launchingSceneId) {
      return;
    }
    setLaunchingSceneId(sceneId);
    setSceneBatchError(null);
    try {
      await runSceneMissingKeyframesBatch(sceneId);
    } catch (err) {
      let msg =
        err instanceof Error && err.message.trim()
          ? err.message
          : "Impossible de lancer la génération des images clés manquantes.";
      if (err instanceof CompanionHttpError && err.details) {
        const parsed = SceneKeyframesBatch409ErrorSchema.safeParse(err.details);
        if (parsed.success && parsed.data.message.trim()) {
          msg = parsed.data.message;
        }
      }
      setSceneBatchError({ sceneId, message: msg });
    } finally {
      setLaunchingSceneId(null);
    }
  };

  const handleCreateClip = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (readOnly) {
      return;
    }
    setBusyClip(true);
    setClipError(null);
    try {
      const createdId = await createClipAction({
        after_clip_code: afterClipRef || undefined,
        description_fr: newClipDesc.trim() || "Nouveau plan intercalaire",
        niveau_fabrication: newClipMode,
        duree_cible_sec: newClipDur,
      });
      setNewClipOpen(false);
      if (createdId) {
        onSelectPlan(createdId);
      }
    } catch (err) {
      setClipError(err instanceof Error ? err.message : "Impossible d'ajouter ce clip.");
    } finally {
      setBusyClip(false);
    }
  };

  return (
    <section
      aria-label="Frise des scènes, clips et pistes audio"
      className="min-w-0 max-w-full border-t border-[#2C2C34] bg-[#121212] p-4"
    >
      {/* Barre d'outils Scènes & Création */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtrer par scène">
          <button
            type="button"
            onClick={() => setSceneFilter("ALL")}
            aria-pressed={sceneFilter === "ALL"}
            className={`min-h-[44px] rounded-full border px-3 text-xs font-semibold md:h-8 md:min-h-0 ${
              sceneFilter === "ALL"
                ? "border-[#F59E0B] bg-[#F59E0B] font-bold text-[#121212]"
                : "border-[#7A7A7A] bg-[#1B1B20] text-[#F2F2F2] hover:bg-[#24242A]"
            }`}
          >
            Toutes les scènes
          </button>
          {scenesMeta.map((sc) => {
            const active = sceneFilter === sc.scene_id;
            return (
              <button
                key={sc.scene_id}
                type="button"
                onClick={() => setSceneFilter(sc.scene_id)}
                aria-pressed={active}
                className={`min-h-[44px] rounded-full border px-3 text-xs font-semibold md:h-8 md:min-h-0 ${
                  active
                    ? "border-[#F59E0B] bg-[#F59E0B] font-bold text-[#121212]"
                    : "border-[#7A7A7A] bg-[#1B1B20] text-[#F2F2F2] hover:bg-[#24242A]"
                }`}
              >
                {sc.scene_id} · {sc.titre}
              </button>
            );
          })}
        </div>

        {!readOnly && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSceneError(null);
                setNewSceneOpen(true);
              }}
              className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1 rounded-md border border-[#34D399] bg-[#1B1B20] px-3 text-xs font-bold text-[#34D399] hover:bg-[#24242A] md:h-8 md:min-h-0 md:min-w-0"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>+ Scène</span>
            </button>
            <button
              type="button"
              onClick={openNewClipModal}
              className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1 rounded-md border border-[#F59E0B] bg-[#1B1B20] px-3 text-xs font-bold text-[#F59E0B] hover:bg-[#24242A] md:h-8 md:min-h-0 md:min-w-0"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>+ Clip</span>
            </button>
          </div>
        )}
      </div>

      {/* Scènes et clips */}
      <div className="flex min-w-0 flex-col gap-3">
        {visibleScenes.map((sc) => {
          const scenePlans = activePlans.filter((p) => p.scene_id === sc.scene_id);
          const missingKeyframesCount = scenePlans.filter(
            (p) => !p.is_cut && p.statut_sync.toUpperCase() !== "COUPE" && !p.has_keyframe,
          ).length;
          const isEditing = editingSceneId === sc.scene_id;
          const isLaunchingThisScene = launchingSceneId === sc.scene_id;
          return (
            <div
              key={sc.scene_id}
              aria-busy={isLaunchingThisScene}
              className="min-w-0 max-w-full rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-3"
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                {isEditing && !readOnly ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      aria-label={`Titre de ${sc.scene_id}`}
                      value={editSceneTitle}
                      onChange={(e) => setEditSceneTitle(e.target.value)}
                      className="rounded border border-[#7A7A7A] bg-[#121212] px-2 py-1 text-xs text-[#F2F2F2]"
                    />
                    <input
                      type="text"
                      aria-label={`Atmosphère de ${sc.scene_id}`}
                      value={editSceneAtmosphere}
                      onChange={(e) => setEditSceneAtmosphere(e.target.value)}
                      placeholder="Atmosphère..."
                      className="rounded border border-[#7A7A7A] bg-[#121212] px-2 py-1 text-xs text-[#F2F2F2]"
                    />
                    <button
                      type="button"
                      onClick={() => void handleSaveSceneEdit(sc.scene_id)}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded bg-[#34D399] px-2.5 text-xs font-bold text-[#121212] md:h-7 md:min-h-0"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Valider</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingSceneId(null)}
                      className="min-h-[44px] rounded border border-[#7A7A7A] px-2.5 text-xs text-[#A3A3AD] md:h-7 md:min-h-0"
                    >
                      Annuler
                    </button>
                  </div>
                ) : (
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#F2F2F2]">
                      {sc.scene_id} — {sc.titre}
                    </span>
                    {sc.atmosphere && (
                      <span className="truncate text-xs text-[#A3A3AD]">
                        · {sc.atmosphere}
                      </span>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  {!readOnly && !isEditing && missingKeyframesCount > 0 && (
                    <button
                      type="button"
                      disabled={Boolean(activeKeyframesBatchJob) || launchingSceneId !== null}
                      aria-label={`Générer les images clés manquantes (${missingKeyframesCount}) pour la scène ${sc.scene_id}`}
                      onClick={() => void handleGenerateMissingKeyframes(sc.scene_id)}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md border border-[#F59E0B] bg-[#121212] px-2.5 text-xs font-bold text-[#F59E0B] hover:bg-[#24242A] disabled:opacity-50 md:h-7 md:min-h-0 md:min-w-0"
                    >
                      {isLaunchingThisScene ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {isLaunchingThisScene
                          ? "Génération en cours…"
                          : `Générer les images clés manquantes (${missingKeyframesCount})`}
                      </span>
                    </button>
                  )}
                  <span className="text-xs text-[#949494]">
                    {isSceneCompleteMode
                      ? `Repères & Keyframes (optionnels) · ${scenePlans.length} clip${scenePlans.length > 1 ? "s" : ""}`
                      : `${scenePlans.length} clip${scenePlans.length > 1 ? "s" : ""}`}
                  </span>
                  {!readOnly && !isEditing && (
                    <button
                      type="button"
                      aria-label={`Modifier la scène ${sc.scene_id}`}
                      onClick={() => {
                        setEditingSceneId(sc.scene_id);
                        setEditSceneTitle(sc.titre);
                        setEditSceneAtmosphere(sc.atmosphere ?? "");
                      }}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded border border-[#2C2C34] bg-[#121212] text-[#A3A3AD] hover:text-[#F2F2F2] md:h-7 md:w-7 md:min-h-0 md:min-w-0"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              {sceneBatchError && sceneBatchError.sceneId === sc.scene_id && (
                <div
                  role="alert"
                  className="mb-2 flex items-center justify-between gap-2 rounded border border-[#FB7185] bg-[#261318] px-2.5 py-1.5 text-xs text-[#FB7185]"
                >
                  <span className="font-semibold">{sceneBatchError.message}</span>
                  <button
                    type="button"
                    aria-label="Fermer le message d'erreur"
                    onClick={() => setSceneBatchError(null)}
                    className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded border border-[#FB7185]/60 px-1.5 text-[#FB7185] hover:bg-[#3A1B22] md:h-6 md:w-6 md:min-h-0 md:min-w-0"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}

              <div className="grid max-w-full min-w-0 grid-cols-1 gap-2 pb-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {scenePlans.map((plan) => {
                  const isSelected =
                    !previewedDiscarded && selectedPlanId === plan.plan_id;
                  const isPlayingClip = playingPlanId === plan.plan_id;
                  const voiceIssue =
                    plan.voice_fit?.status === "overflow" || plan.voice_fit?.status === "tight";
                  return (
                    <button
                      key={plan.plan_id}
                      type="button"
                      aria-pressed={isSelected}
                      data-playing={isPlayingClip ? "true" : undefined}
                      onClick={() => onSelectPlan(plan.plan_id)}
                      className={`flex min-h-[44px] w-full min-w-0 flex-col items-start gap-1 rounded-lg border p-2.5 text-left transition-colors ${
                        isPlayingClip
                          ? "border-[#34D399] ring-2 ring-[#34D399]/60 bg-[#182923] text-[#F2F2F2]"
                          : isSelected
                            ? "border-[#F59E0B] bg-[#F59E0B] text-[#121212]"
                            : "border-[#7A7A7A] bg-[#121212] text-[#F2F2F2] hover:bg-[#24242A]"
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2 text-xs font-bold">
                        <span>{plan.clip_code}</span>
                        <span className="tabular-nums">
                          {plan.niveau_fabrication === "KEN_BURNS_2D" && plan.duree_cible_sec == null
                            ? "Auto"
                            : `${(plan.duree_cible_sec ?? plan.duree_estimee_sec).toFixed(1)}s`}
                        </span>
                      </div>
                      <span
                        className={`line-clamp-2 text-[11px] ${
                          isSelected && !isPlayingClip ? "text-[#121212]" : "text-[#A3A3AD]"
                        }`}
                      >
                        {plan.description_visuelle}
                      </span>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1">
                        {isPlayingClip && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-[#34D399] px-1.5 py-0.5 text-[10px] font-bold text-[#121212]">
                            <span>En écoute</span>
                          </span>
                        )}
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                            isSelected && !isPlayingClip
                              ? "bg-[#121212]/15 text-[#121212]"
                              : "bg-[#24242A] text-[#A3A3AD]"
                          }`}
                        >
                          {fabricationDisplayLabel(plan.niveau_fabrication)}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            plan.has_keyframe
                              ? isSelected && !isPlayingClip
                                ? "bg-[#121212] text-[#6EE7B7]"
                                : "bg-[#34D399]/15 text-[#6EE7B7]"
                              : isSelected && !isPlayingClip
                                ? "bg-[#121212] text-[#FCD34D]"
                                : "bg-[#F59E0B]/15 text-[#FCD34D]"
                          }`}
                        >
                          {plan.has_keyframe ? "Image clé prête" : "À générer"}
                        </span>
                        {(plan.has_flow_rush || plan.has_lipsync || plan.video_source_url) && (
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                              isSelected && !isPlayingClip
                                ? "bg-[#121212] text-[#38BDF8]"
                                : "bg-[#38BDF8]/15 text-[#38BDF8]"
                            }`}
                          >
                            Vidéo prête
                          </span>
                        )}
                        {!isSceneCompleteMode &&
                          (() => {
                            const audioBadge = resolveAudioBadge(plan);
                            return (
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                  isSelected && !isPlayingClip
                                    ? "bg-[#121212] text-[#F2F2F2]"
                                    : audioBadge.classes
                                }`}
                              >
                                {audioBadge.label}
                              </span>
                            );
                          })()}
                        {!isSceneCompleteMode &&
                          (plan.lipsync_required || plan.niveau_fabrication === "LIPSYNC_LOCAL") && (
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                !plan.has_lipsync
                                  ? isSelected && !isPlayingClip
                                    ? "bg-[#121212] text-[#C4B5FD]"
                                    : "bg-[#A78BFA]/20 text-[#C4B5FD]"
                                  : plan.stale_lipsync
                                    ? isSelected && !isPlayingClip
                                      ? "bg-[#121212] text-[#FDA4AF]"
                                      : "bg-[#FB7185]/20 text-[#FDA4AF]"
                                    : isSelected && !isPlayingClip
                                      ? "bg-[#121212] text-[#6EE7B7]"
                                      : "bg-[#34D399]/20 text-[#6EE7B7]"
                              }`}
                            >
                              {!plan.has_lipsync
                                ? "Synchro à faire"
                                : plan.stale_lipsync
                                  ? "À resynchroniser"
                                  : "Synchro OK"}
                            </span>
                          )}
                        {!isSceneCompleteMode && plan.stale_rush && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-[#FB7185] px-1.5 py-0.5 text-[10px] font-bold text-[#121212]">
                            <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                            <span>Vidéo à rafraîchir</span>
                          </span>
                        )}
                        {plan.qc_blocker_reason_fr && (
                          <span
                            title={plan.qc_blocker_reason_fr}
                            className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                              isSelected && !isPlayingClip
                                ? "bg-[#121212] text-[#FB7185]"
                                : "bg-[#FB7185]/20 text-[#FB7185]"
                            }`}
                          >
                            <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" />
                            <span>Durée à corriger</span>
                          </span>
                        )}
                        {!isSceneCompleteMode && voiceIssue && (
                          <span
                            className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                              isSelected && !isPlayingClip
                                ? "bg-[#121212] text-[#FDA4AF]"
                                : "bg-[#2A1419] text-[#FDA4AF]"
                            }`}
                          >
                            <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" />
                            <span>
                              {plan.voice_fit?.status === "overflow"
                                ? "Voix trop longue"
                                : "Rythme serré"}
                            </span>
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Pistes audio synchronisées (Voix, Musique, Bruitages) */}
      <div className="mt-4 flex min-w-0 max-w-full flex-col gap-2.5 rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#A3A3AD]">
          Pistes audio synchronisées
        </h3>

        {/* Piste Voix */}
        {!isSceneCompleteMode && (
        <div className="min-w-0">
          <p className="mb-1 text-[11px] font-semibold text-[#34D399]">
            Voix &amp; dialogues ({speakingPlans.length})
          </p>
          <div className="flex max-w-full min-w-0 gap-2 overflow-x-auto pb-1">
            {speakingPlans.length === 0 ? (
              <span className="text-xs text-[#949494]">Aucune réplique sur les scènes filtrées.</span>
            ) : (
              speakingPlans.map((plan) => {
                const voiceReady = isPlanVoiceGenerated(plan);
                return (
                  <button
                    key={`voice-lane-${plan.plan_id}`}
                    type="button"
                    onClick={() => onSelectPlan(plan.plan_id)}
                    className={`flex min-h-[44px] min-w-[150px] shrink-0 flex-col gap-1 rounded-md border px-2.5 py-1.5 text-left ${
                      !voiceReady
                        ? selectedPlanId === plan.plan_id
                          ? "border-dashed border-[#F59E0B] bg-[#17171B]"
                          : "border-dashed border-[#7A7A7A]/70 bg-[#17171B] hover:border-[#F59E0B]/80"
                        : selectedPlanId === plan.plan_id
                          ? "border-[#34D399] bg-[#121212]"
                          : "border-[#2C2C34] bg-[#121212] hover:border-[#34D399]/60"
                    }`}
                  >
                    <span className="truncate text-[11px] font-bold text-[#F2F2F2]">
                      {plan.clip_code} ·{" "}
                      {plan.resolved_speaker_label ||
                        formatReadableRefLabel(
                          plan.personnage || plan.dialogues[0]?.locuteur || "NARRATEUR",
                        )}
                    </span>
                    {voiceReady ? (
                      <WaveformTrack
                        label={`Forme d'onde voix ${plan.clip_code}`}
                        waveformQuery={
                          plan.audio_rel_paths[0]
                            ? { source: "episode", rel_path: plan.audio_rel_paths[0], buckets: 24 }
                            : undefined
                        }
                        seed={`voice-${plan.plan_id}`}
                        color="#34D399"
                        height={20}
                        buckets={24}
                      />
                    ) : (
                      <span className="flex h-[20px] items-center justify-center rounded border border-dashed border-[#7A7A7A]/60 px-2 text-[10px] font-semibold text-[#A3A3AD]">
                        Voix à générer
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
        )}

        {/* Piste Musique multi-scènes */}
        <div className="min-w-0">
          <p className="mb-1 text-[11px] font-semibold text-[#A78BFA]">
            Musique multi-scènes ({episodeDetail.music_segments.length})
          </p>
          <div className="flex max-w-full min-w-0 gap-2 overflow-x-auto pb-1">
            {episodeDetail.music_segments.length === 0 ? (
              <span className="text-xs text-[#949494]">Aucun segment musical actif.</span>
            ) : (
              episodeDetail.music_segments.map((seg, segIdx) => {
                const take = seg.takes[seg.active_take_index] ?? seg.takes[0];
                const displayTitle = formatMusicSegmentTitle(seg, segIdx);
                return (
                  <button
                    key={seg.id}
                    type="button"
                    onClick={() => onSelectAudioTrack("music", seg.id)}
                    className="flex min-h-[44px] min-w-[220px] shrink-0 flex-col gap-1 rounded-md border border-[#A78BFA]/60 bg-[#121212] px-3 py-1.5 text-left hover:border-[#A78BFA]"
                  >
                    <div className="flex w-full items-center justify-between gap-2 text-[11px]">
                      <span className="inline-flex items-center gap-1 font-bold text-[#F2F2F2]">
                        <Music className="h-3 w-3 text-[#A78BFA]" aria-hidden="true" />
                        <span>{displayTitle}</span>
                      </span>
                      <span className="rounded bg-[#24242A] px-1.5 py-0.5 text-[10px] text-[#A78BFA]">
                        {seg.start_scene} → {seg.end_scene}
                      </span>
                    </div>
                    <WaveformTrack
                      label={`Forme d'onde musique ${displayTitle}`}
                      waveformQuery={
                        take?.audio_rel_path
                          ? { source: "episode", rel_path: take.audio_rel_path, buckets: 32 }
                          : undefined
                      }
                      seed={`music-${seg.id}-${seg.active_take_index}`}
                      color="#A78BFA"
                      height={20}
                      buckets={32}
                    />
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Piste Bruitages */}
        {!isSceneCompleteMode && (
        <div className="min-w-0">
          <p className="mb-1 text-[11px] font-semibold text-[#38BDF8]">
            Bruitages ({activeSfxItems.length})
          </p>
          <div className="flex max-w-full min-w-0 gap-2 overflow-x-auto pb-1">
            {activeSfxItems.length === 0 ? (
              <span className="text-xs text-[#949494]">Aucun bruitage placé sur cet épisode.</span>
            ) : (
              activeSfxItems.map((sfx) => {
                const targetPlan = sfx.clip_id
                  ? activePlans.find((p) => p.plan_id === sfx.clip_id || p.clip_code === sfx.clip_id)
                  : undefined;
                const scopeBadge =
                  sfx.scope === "clip"
                    ? targetPlan?.clip_code ?? "Clip"
                    : sfx.scope === "scene"
                      ? sfx.start_scene_id
                      : `${sfx.start_scene_id} → ${sfx.end_scene_id}`;
                return (
                  <button
                    key={sfx.id}
                    type="button"
                    onClick={() => onSelectAudioTrack("sfx", sfx.id)}
                    className="flex min-h-[44px] min-w-[180px] shrink-0 flex-col gap-1 rounded-md border border-[#38BDF8]/60 bg-[#121212] px-3 py-1.5 text-left hover:border-[#38BDF8]"
                  >
                    <div className="flex w-full items-center justify-between gap-2 text-[11px]">
                      <span className="inline-flex items-center gap-1 font-bold text-[#F2F2F2]">
                        <Volume2 className="h-3 w-3 text-[#38BDF8]" aria-hidden="true" />
                        <span>{sfx.label}</span>
                        {sfx.source === "auto_suggested" && (
                          <span className="rounded bg-[#38BDF8]/20 px-1 py-0.5 text-[9px] font-bold text-[#38BDF8]">
                            Suggéré
                          </span>
                        )}
                      </span>
                      <span className="rounded bg-[#24242A] px-1.5 py-0.5 text-[10px] text-[#38BDF8]">
                        {scopeBadge}
                      </span>
                    </div>
                    <WaveformTrack
                      label={`Forme d'onde bruitage ${sfx.label}`}
                      waveformQuery={
                        sfx.family && sfx.filename
                          ? {
                              source: "sfx",
                              family: sfx.family,
                              filename: sfx.filename,
                              buckets: 24,
                            }
                          : undefined
                      }
                      seed={`sfx-${sfx.id}-${sfx.variant_index}`}
                      color="#38BDF8"
                      height={18}
                      buckets={24}
                    />
                  </button>
                );
              })
            )}
          </div>
        </div>
        )}
      </div>

      {/* Modale + Scène */}
      <Dialog.Root open={newSceneOpen} onOpenChange={setNewSceneOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-black/70" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-5 text-[#F2F2F2] shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-[#2C2C34] pb-3">
              <div>
                <Dialog.Title className="text-base font-bold">Ajouter une scène</Dialog.Title>
                <Dialog.Description className="text-xs text-[#A3A3AD]">
                  Ajoute une nouvelle scène avec son premier clip prêt à éditer.
                </Dialog.Description>
              </div>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Fermer l'ajout de scène"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-[#7A7A7A] bg-[#24242A] md:h-8 md:w-8 md:min-h-0 md:min-w-0"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </Dialog.Close>
            </div>
            <form onSubmit={(e) => void handleCreateScene(e)} className="mt-4 flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label htmlFor="new-scene-title" className="text-xs font-semibold">
                  Titre de la scène
                </label>
                <input
                  id="new-scene-title"
                  type="text"
                  value={sceneTitle}
                  onChange={(e) => setSceneTitle(e.target.value)}
                  placeholder="Ex. Le Phare dans la Brume"
                  className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#121212] px-3 py-2 text-xs text-[#F2F2F2] md:min-h-0"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="new-scene-atmosphere" className="text-xs font-semibold">
                  Atmosphère de la scène
                </label>
                <input
                  id="new-scene-atmosphere"
                  type="text"
                  value={sceneAtmosphere}
                  onChange={(e) => setSceneAtmosphere(e.target.value)}
                  placeholder="Ex. Lanterne ambrée, embruns et silence"
                  className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#121212] px-3 py-2 text-xs text-[#F2F2F2] md:min-h-0"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="new-scene-clip-desc" className="text-xs font-semibold">
                  Description du premier clip
                </label>
                <textarea
                  id="new-scene-clip-desc"
                  rows={2}
                  value={initialClipDesc}
                  onChange={(e) => setInitialClipDesc(e.target.value)}
                  placeholder="Ex. Plan large sur la tour du phare au crépuscule"
                  className="rounded-md border border-[#7A7A7A] bg-[#121212] px-3 py-2 text-xs text-[#F2F2F2]"
                />
              </div>
              {sceneError && (
                <p className="text-xs text-[#FB7185]" role="alert">
                  {sceneError}
                </p>
              )}
              <div className="mt-2 flex justify-end gap-2">
                <Dialog.Close asChild>
                  <button
                    type="button"
                    className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#24242A] px-3 text-xs font-semibold md:h-9 md:min-h-0"
                  >
                    Annuler
                  </button>
                </Dialog.Close>
                <button
                  type="submit"
                  disabled={busyScene}
                  className="min-h-[44px] rounded-md bg-[#34D399] px-4 text-xs font-bold text-[#121212] disabled:opacity-50 md:h-9 md:min-h-0"
                >
                  {busyScene ? "Création..." : "Créer cette scène"}
                </button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Modale + Clip intercalaire */}
      <Dialog.Root open={newClipOpen} onOpenChange={setNewClipOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-black/70" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-5 text-[#F2F2F2] shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-[#2C2C34] pb-3">
              <div>
                <Dialog.Title className="text-base font-bold">Insérer un clip intercalaire</Dialog.Title>
                <Dialog.Description className="text-xs text-[#A3A3AD]">
                  Le nouveau clip s'insère juste après le clip choisi sans décaler les repères suivants.
                </Dialog.Description>
              </div>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Fermer l'insertion de clip"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-[#7A7A7A] bg-[#24242A] md:h-8 md:w-8 md:min-h-0 md:min-w-0"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </Dialog.Close>
            </div>
            <form onSubmit={(e) => void handleCreateClip(e)} className="mt-4 flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label htmlFor="new-clip-after" className="text-xs font-semibold">
                  Insérer après le clip
                </label>
                <select
                  id="new-clip-after"
                  value={afterClipRef}
                  onChange={(e) => setAfterClipRef(e.target.value)}
                  className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#121212] px-3 py-2 text-xs text-[#F2F2F2] md:min-h-0"
                >
                  {activePlans.map((p) => (
                    <option key={p.plan_id} value={p.clip_code}>
                      {p.clip_code} · {p.scene_id} — {p.description_visuelle.slice(0, 40)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="new-clip-desc" className="text-xs font-semibold">
                  Description visuelle du clip
                </label>
                <textarea
                  id="new-clip-desc"
                  rows={2}
                  value={newClipDesc}
                  onChange={(e) => setNewClipDesc(e.target.value)}
                  placeholder="Ex. Insert gros plan sur le loquet de cuivre"
                  className="rounded-md border border-[#7A7A7A] bg-[#121212] px-3 py-2 text-xs text-[#F2F2F2]"
                />
              </div>
              <FabricationModeControl
                idPrefix="new-clip"
                value={newClipMode}
                disabled={busyClip}
                onChange={setNewClipMode}
              />
              <div className="flex flex-col gap-1">
                <label htmlFor="new-clip-dur" className="text-xs font-semibold">
                  Durée cible (s)
                </label>
                <input
                  id="new-clip-dur"
                  type="number"
                  min={3}
                  max={15}
                  step={0.5}
                  value={newClipDur}
                  onChange={(e) => setNewClipDur(Number(e.target.value) || 4)}
                  className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#121212] px-3 py-2 text-xs text-[#F2F2F2] md:min-h-0"
                />
              </div>
              {clipError && (
                <p className="text-xs text-[#FB7185]" role="alert">
                  {clipError}
                </p>
              )}
              <div className="mt-2 flex justify-end gap-2">
                <Dialog.Close asChild>
                  <button
                    type="button"
                    className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#24242A] px-3 text-xs font-semibold md:h-9 md:min-h-0"
                  >
                    Annuler
                  </button>
                </Dialog.Close>
                <button
                  type="submit"
                  disabled={busyClip}
                  className="min-h-[44px] rounded-md bg-[#F59E0B] px-4 text-xs font-bold text-[#121212] disabled:opacity-50 md:h-9 md:min-h-0"
                >
                  {busyClip ? "Insertion..." : "Créer ce clip"}
                </button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </section>
  );
}
