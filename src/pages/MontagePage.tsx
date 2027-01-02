import { ChevronLeft, ChevronRight } from "lucide-react";
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AsyncStateView } from "../components/AsyncStateView";
import {
  formatBoundedTrimLabel,
  MediaImagePreview,
  MediaVideoPreview,
} from "../components/MediaPreview";
import { AudioTracksPanel } from "../components/montage/AudioTracksPanel";
import { ClipInspectorPanel } from "../components/montage/ClipInspectorPanel";
import type { VideoCompareMode } from "../components/montage/ClipVideoPanel";
import { MontageAiDirectorPanel } from "../components/montage/MontageAiDirectorPanel";
import { MontageHeader } from "../components/montage/MontageHeader";
import { SceneCompletePanel } from "../components/montage/SceneCompletePanel";
import { TimelinePanel } from "../components/montage/TimelinePanel";
import type { EpisodePlan } from "../contracts/companionSchemas";
import { useStudioStore } from "../hooks/useStudioStore";
import { resolveClipKeyframeMediaUrl, resolveCompanionMediaUrl } from "../lib/companionClient";
import { createFixtureAudioDataUrl } from "../lib/fixtureData";

const NewEpisodeDialog = lazy(() =>
  import("../components/ProjectEpisodeModals").then((m) => ({ default: m.NewEpisodeDialog })),
);

export function MontagePage() {
  const navigate = useNavigate();
  const [isNewEpisodeOpen, setNewEpisodeOpen] = useState(false);
  const {
    isFixture,
    connectionState,
    selectedProject,
    bible,
    episodeDetail,
    setSettingsOpen,
    patchMontagePlanAction,
    proposeMontagePlanAiAction,
    applyMontagePlanAiAction,
    undoMontagePlanAction,
    resetMontagePlanAction,
  } = useStudioStore();

  const readOnly = connectionState !== "connected_pc";
  const allPlans = episodeDetail?.plans ?? [];
  const activePlans = useMemo(
    () => allPlans.filter((plan) => !plan.is_cut),
    [allPlans],
  );
  const discardedPlans = useMemo(
    () => allPlans.filter((plan) => plan.is_cut),
    [allPlans],
  );
  const pendingLipsyncPlans = useMemo(
    () =>
      activePlans.filter(
        (plan) =>
          (plan.lipsync_required || plan.niveau_fabrication === "LIPSYNC_LOCAL") &&
          (!plan.has_lipsync || plan.stale_lipsync),
      ),
    [activePlans],
  );

  const [selectedPlanId, setSelectedPlanId] = useState<string>("");
  const [monitorView, setMonitorView] = useState<VideoCompareMode>("after");
  const [previewedDiscarded, setPreviewedDiscarded] = useState<EpisodePlan | null>(null);
  const [audioTab, setAudioTab] = useState<"music" | "sfx">("music");
  const [aiDirectorOpen, setAiDirectorOpen] = useState(false);
  const [scenePlaylist, setScenePlaylist] = useState<
    Array<{ planId: string; clipCode: string; sceneId: string; src: string }> | null
  >(null);
  const [scenePlaylistIdx, setScenePlaylistIdx] = useState(0);
  const sceneAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (activePlans.length === 0) {
      setSelectedPlanId("");
      return;
    }
    const stillExists = activePlans.some((p) => p.plan_id === selectedPlanId);
    if (!stillExists) {
      setSelectedPlanId(activePlans[0]?.plan_id ?? "");
    }
  }, [activePlans, selectedPlanId]);

  const activeIndex = activePlans.findIndex((p) => p.plan_id === selectedPlanId);
  const currentPlan =
    previewedDiscarded ??
    (activeIndex >= 0 ? activePlans[activeIndex] : activePlans[0]) ??
    null;

  const currentSceneId = currentPlan?.scene_id ?? activePlans[0]?.scene_id ?? "";
  const isSceneCompleteMode =
    (episodeDetail?.default_fabrication_mode ??
      episodeDetail?.project_default_fabrication_mode) === "SCENE_COMPLETE_IA";
  const currentSceneObj = useMemo(
    () =>
      episodeDetail?.scenes.find((s) => s.scene_id === currentSceneId) ??
      episodeDetail?.scenes[0] ??
      null,
    [currentSceneId, episodeDetail?.scenes],
  );
  const currentScenePlans = useMemo(
    () =>
      currentSceneObj
        ? activePlans.filter((p) => p.scene_id === currentSceneObj.scene_id)
        : [],
    [activePlans, currentSceneObj],
  );
  const canLoadCompanionMedia = !isFixture && connectionState === "connected_pc";

  const currentSceneVoiceQueue = useMemo(() => {
    if (!episodeDetail || !currentSceneId) {
      return [];
    }
    const queue: Array<{ planId: string; clipCode: string; sceneId: string; src: string }> = [];
    for (const plan of activePlans) {
      if (plan.scene_id !== currentSceneId) {
        continue;
      }
      const hasSpeech =
        plan.dialogues.length > 0 ||
        Boolean(plan.voix_off?.trim()) ||
        Boolean(plan.dialogue?.trim()) ||
        plan.audio_rel_paths.length > 0 ||
        Boolean(plan.voice_url);
      if (!hasSpeech) {
        continue;
      }
      const voiceSlot = plan.versions?.voice;
      const activeVoiceUrl =
        plan.voice_url ??
        voiceSlot?.versions[voiceSlot.active_index ?? 0]?.media_url ??
        null;
      let resolvedUrl: string | null = null;
      if (isFixture) {
        resolvedUrl = activeVoiceUrl ?? createFixtureAudioDataUrl();
      } else if (canLoadCompanionMedia) {
        resolvedUrl = resolveCompanionMediaUrl(
          activeVoiceUrl ?? plan.audio_rel_paths[0] ?? null,
          episodeDetail.project_id,
          episodeDetail.episode_id,
        );
      } else if (
        activeVoiceUrl &&
        (activeVoiceUrl.startsWith("https://") ||
          activeVoiceUrl.startsWith("data:") ||
          activeVoiceUrl.startsWith("blob:"))
      ) {
        resolvedUrl = activeVoiceUrl;
      }
      if (resolvedUrl) {
        queue.push({
          planId: plan.plan_id,
          clipCode: plan.clip_code,
          sceneId: plan.scene_id,
          src: resolvedUrl,
        });
      }
    }
    return queue;
  }, [activePlans, canLoadCompanionMedia, currentSceneId, episodeDetail, isFixture]);

  const currentSceneAudioItem =
    scenePlaylist && scenePlaylist[scenePlaylistIdx] ? scenePlaylist[scenePlaylistIdx] : null;
  const isScenePlaying = currentSceneAudioItem !== null;

  const stopScenePlayback = useCallback(() => {
    const audioEl = sceneAudioRef.current;
    if (audioEl) {
      try {
        audioEl.pause();
        audioEl.currentTime = 0;
      } catch {
        // Ignore cleanup errors
      }
    }
    setScenePlaylist(null);
    setScenePlaylistIdx(0);
  }, []);

  useEffect(() => {
    stopScenePlayback();
  }, [episodeDetail?.episode_id, stopScenePlayback]);

  useEffect(() => () => stopScenePlayback(), [stopScenePlayback]);

  useEffect(() => {
    if (!currentSceneAudioItem) {
      return;
    }
    setPreviewedDiscarded(null);
    setSelectedPlanId(currentSceneAudioItem.planId);
    const audioEl = sceneAudioRef.current;
    if (audioEl) {
      try {
        audioEl.currentTime = 0;
        audioEl.load();
        void audioEl.play().catch(() => {});
      } catch {
        // Ignore playback errors in headless/test environments
      }
    }
  }, [currentSceneAudioItem]);

  const handleToggleScenePlayback = useCallback(() => {
    if (isScenePlaying) {
      stopScenePlayback();
      return;
    }
    if (currentSceneVoiceQueue.length === 0) {
      return;
    }
    setScenePlaylist(currentSceneVoiceQueue);
    setScenePlaylistIdx(0);
  }, [currentSceneVoiceQueue, isScenePlaying, stopScenePlayback]);

  const handleSelectNextPendingLipsync = useCallback(() => {
    if (pendingLipsyncPlans.length === 0) {
      return;
    }
    const currentIdx = pendingLipsyncPlans.findIndex((p) => p.plan_id === selectedPlanId);
    const nextPlan = pendingLipsyncPlans[(currentIdx + 1) % pendingLipsyncPlans.length];
    if (nextPlan) {
      setPreviewedDiscarded(null);
      setSelectedPlanId(nextPlan.plan_id);
    }
  }, [pendingLipsyncPlans, selectedPlanId]);

  const handleSceneAudioEnded = useCallback(() => {
    setScenePlaylistIdx((prevIdx) => {
      if (!scenePlaylist || prevIdx + 1 >= scenePlaylist.length) {
        setScenePlaylist(null);
        return 0;
      }
      return prevIdx + 1;
    });
  }, [scenePlaylist]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (activePlans.length === 0) {
        return;
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        setPreviewedDiscarded(null);
        const prevIdx = activeIndex > 0 ? activeIndex - 1 : 0;
        const prevPlan = activePlans[prevIdx];
        if (prevPlan) {
          setSelectedPlanId(prevPlan.plan_id);
        }
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        setPreviewedDiscarded(null);
        const nextIdx =
          activeIndex >= 0 && activeIndex < activePlans.length - 1
            ? activeIndex + 1
            : activePlans.length - 1;
        const nextPlan = activePlans[nextIdx];
        if (nextPlan) {
          setSelectedPlanId(nextPlan.plan_id);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeIndex, activePlans]);

  const bibleExists = selectedProject
    ? !selectedProject.is_draft &&
      (episodeDetail?.bible_exists ?? bible?.bible_exists ?? selectedProject.bible_exists ?? false)
    : false;
  const isUniverseInPrep = Boolean(selectedProject && (selectedProject.is_draft || !bibleExists));

  if (!episodeDetail || activePlans.length === 0) {
    if (!episodeDetail) {
      if (!selectedProject) {
        return (
          <AsyncStateView
            state="empty"
            title="Aucun projet sélectionné"
            description="Sélectionnez un projet ou connectez votre poste dans Paramètres."
            actionLabel="Ouvrir Paramètres"
            onAction={() => setSettingsOpen(true)}
          />
        );
      }
      if (isUniverseInPrep) {
        return (
          <AsyncStateView
            state="empty"
            title="Univers en cours de préparation"
            description="Finalisez d'abord votre univers dans l'atelier Histoire avant de créer et monter un épisode."
            actionLabel="Finaliser l'univers"
            onAction={() => navigate("/histoire")}
          />
        );
      }
      return (
        <>
          <AsyncStateView
            state="empty"
            title="Aucun épisode à monter"
            description="Votre univers est prêt. Créez un premier épisode pour lancer le montage."
            actionLabel="+ Nouvel épisode"
            onAction={() => setNewEpisodeOpen(true)}
          />
          {isNewEpisodeOpen && (
            <Suspense fallback={null}>
              <NewEpisodeDialog open={isNewEpisodeOpen} onOpenChange={setNewEpisodeOpen} />
            </Suspense>
          )}
        </>
      );
    }
    return (
      <AsyncStateView
        state="empty"
        title="Aucun plan à afficher au montage"
        description={
          episodeDetail.local_media_missing
            ? "Cet épisode a été publié et ses médias locaux ont été archivés hors du poste."
            : "Cet épisode ne contient pas encore de plan actif. Préparez le découpage dans l'atelier Histoire."
        }
        actionLabel="Ouvrir l'atelier Histoire"
        onAction={() => navigate("/histoire")}
      />
    );
  }

  const projectId = episodeDetail.project_id;
  const episodeId = episodeDetail.episode_id;
  const isLandscape = episodeDetail.ratio_image === "16:9";
  const aspectRatio = isLandscape ? "16 / 9" : "9 / 16";

  const keyframeSrc = currentPlan
    ? resolveClipKeyframeMediaUrl(currentPlan, projectId, episodeId, {
        isFixture,
        canLoadCompanionMedia: true,
      })
    : null;
  const flowRushSrc =
    currentPlan && canLoadCompanionMedia
      ? resolveCompanionMediaUrl(
          currentPlan.video_source_url ??
            currentPlan.flow_rush_media_url ??
            currentPlan.flow_rush_rel_path,
          projectId,
          episodeId,
        )
      : null;
  const lipsyncSrc =
    currentPlan && canLoadCompanionMedia
      ? resolveCompanionMediaUrl(
          currentPlan.lipsync_url ??
            currentPlan.lipsync_media_url ??
            currentPlan.lipsync_rel_path,
          projectId,
          episodeId,
        )
      : null;

  const activeVideoSrc =
    monitorView === "before"
      ? flowRushSrc
      : lipsyncSrc ?? flowRushSrc;
  const rushVerTag = currentPlan?.versions?.rush?.active_version ?? 0;
  const rushShaTag = currentPlan?.versions?.rush?.sha256 ?? "";
  const lsVerTag = currentPlan?.versions?.lipsync?.active_version ?? 0;
  const lsShaTag = currentPlan?.versions?.lipsync?.sha256 ?? "";
  const activeVideoKey =
    monitorView === "before" || !lipsyncSrc
      ? `${activeVideoSrc ?? ""}::rush-${rushVerTag}-${rushShaTag}`
      : `${activeVideoSrc ?? ""}::ls-${lsVerTag}-${lsShaTag}`;

  return (
    <div className="flex min-w-0 max-w-full flex-1 flex-col overflow-x-clip bg-[#0B0B0D] pb-16 md:pb-0">
      <audio
        ref={sceneAudioRef}
        data-testid="scene-voice-audio"
        src={currentSceneAudioItem?.src ?? undefined}
        onEnded={handleSceneAudioEnded}
        className="sr-only"
      />
      <MontageHeader
        episodeDetail={episodeDetail}
        activeCount={activePlans.length}
        discardedPlans={discardedPlans}
        readOnly={readOnly}
        canPlayScene={currentSceneVoiceQueue.length > 0}
        isScenePlaying={isScenePlaying}
        scenePlaybackStep={
          currentSceneAudioItem && scenePlaylist
            ? {
                sceneId: currentSceneAudioItem.sceneId,
                clipCode: currentSceneAudioItem.clipCode,
                index: scenePlaylistIdx,
                total: scenePlaylist.length,
              }
            : null
        }
        onToggleScenePlay={handleToggleScenePlayback}
        onSelectNextPendingLipsync={handleSelectNextPendingLipsync}
        aiDirectorOpen={aiDirectorOpen}
        onToggleAiDirector={() => setAiDirectorOpen((prev) => !prev)}
        onPreviewDiscarded={(plan) => setPreviewedDiscarded(plan)}
        onRestoredClip={(planId) => {
          setPreviewedDiscarded(null);
          setSelectedPlanId(planId);
        }}
      />

      {!readOnly && aiDirectorOpen && (
        <MontageAiDirectorPanel
          canUndo={Boolean(episodeDetail.can_undo_montage_plan)}
          readOnly={readOnly}
          intentionMontageFr={episodeDetail.intention_montage_fr ?? ""}
          onSaveIntention={(intentionFr) =>
            patchMontagePlanAction({ intention_montage_fr: intentionFr })
          }
          onResetMontagePlan={resetMontagePlanAction}
          onPropose={proposeMontagePlanAiAction}
          onApply={applyMontagePlanAiAction}
          onUndo={undoMontagePlanAction}
        />
      )}

      <div
        data-testid="montage-workspace-grid"
        className="grid min-w-0 flex-1 grid-cols-1 gap-0 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start"
      >
        <div className="flex min-w-0 flex-col overflow-x-hidden lg:border-r lg:border-[#2C2C34]">
          <section
            aria-label="Moniteur cinéma"
            className="flex min-w-0 flex-col justify-between gap-3 border-b border-[#2C2C34] p-4 lg:h-[54vh] lg:min-h-[420px] lg:max-h-[600px] lg:overflow-hidden"
          >
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-xs text-[#A3A3AD]">
                  {selectedProject?.display_name ?? projectId} › {episodeDetail.title} ›{" "}
                  {currentPlan?.scene_id} › {currentPlan?.clip_code}
                </p>
                <div className="mt-0.5 flex flex-wrap items-center gap-2">
                  <p className="text-base font-bold text-[#F2F2F2]">
                    {currentPlan?.scene_id} · Clip {currentPlan?.index_1based}
                  </p>
                  <span className="rounded border border-[#7A7A7A] bg-[#1B1B20] px-2 py-0.5 text-xs font-bold text-[#F2F2F2]">
                    {currentPlan?.clip_code}
                  </span>
                  {previewedDiscarded && (
                    <span className="rounded-full bg-[#FB7185] px-2.5 py-0.5 text-xs font-bold text-[#121212]">
                      Aperçu clip écarté
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Clip précédent"
                  disabled={activeIndex <= 0}
                  onClick={() => {
                    setPreviewedDiscarded(null);
                    const prev = activePlans[Math.max(0, activeIndex - 1)];
                    if (prev) setSelectedPlanId(prev.plan_id);
                  }}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-[#7A7A7A] bg-[#1B1B20] text-[#F2F2F2] disabled:opacity-40 md:h-8 md:w-8 md:min-h-0 md:min-w-0"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Clip suivant"
                  disabled={activeIndex < 0 || activeIndex >= activePlans.length - 1}
                  onClick={() => {
                    setPreviewedDiscarded(null);
                    const next = activePlans[Math.min(activePlans.length - 1, activeIndex + 1)];
                    if (next) setSelectedPlanId(next.plan_id);
                  }}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-[#7A7A7A] bg-[#1B1B20] text-[#F2F2F2] disabled:opacity-40 md:h-8 md:w-8 md:min-h-0 md:min-w-0"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="mx-auto flex min-h-0 w-full flex-1 items-center justify-center overflow-hidden">
              <div
                className={`flex h-full max-h-full w-full items-center justify-center ${
                  isLandscape ? "max-w-[640px]" : "max-w-[340px]"
                }`}
              >
                {monitorView === "split" && currentPlan?.has_before_after ? (
                  <div className="flex w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-[#F59E0B]/60 bg-[#121212] px-4 py-6 text-center text-xs text-[#A3A3AD]">
                    <span className="font-bold text-[#F59E0B]">
                      Comparaison côte à côte active
                    </span>
                    <span>
                      Les deux flux Avant / Après sont affichés dans le panneau Vidéo &amp; Flow.
                    </span>
                  </div>
                ) : activeVideoSrc ? (
                  <MediaVideoPreview
                    key={activeVideoKey}
                    src={activeVideoSrc}
                    poster={keyframeSrc}
                    label={`${currentPlan?.clip_code ?? ""} — Aperçu vidéo`}
                    aspectRatio={aspectRatio}
                    trimStartSec={currentPlan?.trim_start_sec ?? null}
                    trimEndSec={currentPlan?.trim_end_sec ?? null}
                  />
                ) : (
                  <MediaImagePreview
                    key={keyframeSrc ?? currentPlan?.plan_id ?? "no-keyframe"}
                    src={keyframeSrc}
                    alt={`${currentPlan?.clip_code ?? ""} — Image clé`}
                    aspectRatio={aspectRatio}
                    fallbackTitle={`${currentPlan?.clip_code ?? "Clip"} · ${currentPlan?.scene_id ?? ""}`}
                    emptyMessage={
                      !readOnly && (!currentPlan?.has_keyframe || !keyframeSrc)
                        ? "Aucune image clé générée pour ce clip"
                        : undefined
                    }
                  />
                )}
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-lg border border-[#2C2C34] bg-[#121212] px-3 py-2 text-xs">
              <span className="tabular-nums font-bold text-[#F2F2F2]">
                Durée prévue :{" "}
                {currentPlan?.niveau_fabrication === "KEN_BURNS_2D" &&
                currentPlan?.duree_cible_sec == null
                  ? "Automatique"
                  : `${(currentPlan?.duree_cible_sec ?? currentPlan?.duree_estimee_sec ?? 0).toFixed(1)} s`}
                {currentPlan?.duree_rush_reelle_sec != null
                  ? ` · Rush : ${currentPlan.duree_rush_reelle_sec.toFixed(2)} s`
                  : ""}
              </span>
              {(() => {
                const boundedLabel = formatBoundedTrimLabel(
                  currentPlan?.trim_start_sec,
                  currentPlan?.trim_end_sec,
                );
                if (boundedLabel) {
                  return (
                    <span className="tabular-nums text-[#38BDF8]">{boundedLabel}</span>
                  );
                }
                return (
                  <span className="text-[#A3A3AD]">
                    Navigation clavier : ← / → entre les clips
                  </span>
                );
              })()}
            </div>
          </section>

          {isSceneCompleteMode && currentSceneObj && (
            <SceneCompletePanel
              projectId={projectId}
              episodeId={episodeId}
              scene={currentSceneObj}
              scenePlans={currentScenePlans}
              readOnly={readOnly}
              canLoadCompanionMedia={canLoadCompanionMedia}
              isFixture={isFixture}
            />
          )}

          <TimelinePanel
            episodeDetail={episodeDetail}
            activePlans={activePlans}
            selectedPlanId={selectedPlanId}
            playingPlanId={currentSceneAudioItem?.planId ?? null}
            previewedDiscarded={previewedDiscarded}
            readOnly={readOnly}
            onSelectPlan={(planId) => {
              setPreviewedDiscarded(null);
              setSelectedPlanId(planId);
            }}
            onSelectAudioTrack={(tab) => {
              setAudioTab(tab);
            }}
          />

          <AudioTracksPanel
            episodeDetail={episodeDetail}
            activePlans={activePlans}
            selectedPlanId={selectedPlanId}
            activeTab={audioTab}
            onTabChange={setAudioTab}
            readOnly={readOnly}
            canLoadCompanionMedia={canLoadCompanionMedia}
          />
        </div>

        <div
          data-testid="montage-inspector-column"
          className="min-w-0 overflow-x-hidden lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto"
        >
          <ClipInspectorPanel
            projectId={projectId}
            episodeId={episodeId}
            aspectRatio={aspectRatio}
            plan={currentPlan}
            readOnly={readOnly}
            canLoadCompanionMedia={canLoadCompanionMedia}
            compareMode={monitorView}
            onCompareModeChange={setMonitorView}
            onAfterDiscard={() => {
              setPreviewedDiscarded(null);
              const fallback = activePlans.find((p) => p.plan_id !== currentPlan?.plan_id);
              if (fallback) {
                setSelectedPlanId(fallback.plan_id);
              }
            }}
            onAfterRestore={(restoredId) => {
              setPreviewedDiscarded(null);
              setSelectedPlanId(restoredId);
            }}
          />
        </div>
      </div>
    </div>
  );
}
