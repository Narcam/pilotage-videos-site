import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { AsyncStateView } from "../components/AsyncStateView";
import {
  MediaImagePreview,
  MediaVideoPreview,
} from "../components/MediaPreview";
import { AudioTracksPanel } from "../components/montage/AudioTracksPanel";
import { ClipInspectorPanel } from "../components/montage/ClipInspectorPanel";
import { MontageHeader } from "../components/montage/MontageHeader";
import { TimelinePanel } from "../components/montage/TimelinePanel";
import type { EpisodePlan } from "../contracts/companionSchemas";
import { useStudioStore } from "../hooks/useStudioStore";
import { resolveCompanionMediaUrl } from "../lib/companionClient";

export function MontagePage() {
  const {
    isFixture,
    connectionState,
    selectedProject,
    episodeDetail,
    setSettingsOpen,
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

  const [selectedPlanId, setSelectedPlanId] = useState<string>("");
  const [monitorView, setMonitorView] = useState<"after" | "before">("after");
  const [previewedDiscarded, setPreviewedDiscarded] = useState<EpisodePlan | null>(null);
  const [audioTab, setAudioTab] = useState<"music" | "sfx">("music");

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

  if (!episodeDetail || activePlans.length === 0) {
    return (
      <AsyncStateView
        state="empty"
        title="Aucun plan à afficher au montage"
        description={
          episodeDetail?.local_media_missing
            ? "Cet épisode a été publié et ses médias locaux ont été archivés hors du poste."
            : "Sélectionnez un épisode prêt dans la barre supérieure ou ouvrez Paramètres."
        }
        actionLabel="Ouvrir Paramètres"
        onAction={() => setSettingsOpen(true)}
      />
    );
  }

  const projectId = episodeDetail.project_id;
  const episodeId = episodeDetail.episode_id;
  const isLandscape = episodeDetail.ratio_image === "16:9";
  const aspectRatio = isLandscape ? "16 / 9" : "9 / 16";

  const canLoadCompanionMedia = !isFixture && connectionState === "connected_pc";
  const keyframeSource = isFixture
    ? currentPlan?.keyframe_media_url
    : currentPlan?.keyframe_media_url ?? currentPlan?.keyframe_rel_path;

  const keyframeSrc = currentPlan
    ? resolveCompanionMediaUrl(keyframeSource, projectId, episodeId)
    : null;
  const flowRushSrc =
    currentPlan && canLoadCompanionMedia
      ? resolveCompanionMediaUrl(
          currentPlan.flow_rush_media_url ?? currentPlan.flow_rush_rel_path,
          projectId,
          episodeId,
        )
      : null;
  const lipsyncSrc =
    currentPlan && canLoadCompanionMedia
      ? resolveCompanionMediaUrl(
          currentPlan.lipsync_media_url ?? currentPlan.lipsync_rel_path,
          projectId,
          episodeId,
        )
      : null;

  const hasBeforeAndAfter = Boolean(flowRushSrc && lipsyncSrc);
  const activeVideoSrc =
    monitorView === "before"
      ? flowRushSrc
      : lipsyncSrc ?? flowRushSrc;

  return (
    <div className="flex min-w-0 max-w-full flex-1 flex-col overflow-x-clip bg-[#0B0B0D] pb-16 md:pb-0">
      <MontageHeader
        episodeDetail={episodeDetail}
        activeCount={activePlans.length}
        discardedPlans={discardedPlans}
        readOnly={readOnly}
        onPreviewDiscarded={(plan) => setPreviewedDiscarded(plan)}
        onRestoredClip={(planId) => {
          setPreviewedDiscarded(null);
          setSelectedPlanId(planId);
        }}
      />

      <div className="grid min-w-0 flex-1 grid-cols-1 gap-0 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section
          aria-label="Moniteur cinéma"
          className="flex min-w-0 flex-col justify-between gap-3 border-b border-[#2C2C34] p-4 lg:border-r lg:border-b-0"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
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
              {hasBeforeAndAfter && (
                <div
                  role="group"
                  aria-label="Comparaison avant et après synchro labiale"
                  className="inline-flex rounded-md border border-[#7A7A7A] bg-[#121212] p-0.5"
                >
                  <button
                    type="button"
                    onClick={() => setMonitorView("before")}
                    className={`min-h-[44px] min-w-[44px] rounded px-2.5 text-xs font-semibold md:h-7 md:min-h-0 md:min-w-0 ${
                      monitorView === "before"
                        ? "bg-[#38BDF8] font-bold text-[#121212]"
                        : "text-[#A3A3AD]"
                    }`}
                  >
                    Avant
                  </button>
                  <button
                    type="button"
                    onClick={() => setMonitorView("after")}
                    className={`min-h-[44px] min-w-[44px] rounded px-2.5 text-xs font-semibold md:h-7 md:min-h-0 md:min-w-0 ${
                      monitorView === "after"
                        ? "bg-[#34D399] font-bold text-[#121212]"
                        : "text-[#A3A3AD]"
                    }`}
                  >
                    Après
                  </button>
                </div>
              )}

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

          <div className="mx-auto flex w-full max-w-[340px] flex-col items-center justify-center">
            {activeVideoSrc ? (
              <MediaVideoPreview
                src={activeVideoSrc}
                poster={keyframeSrc}
                label={`${currentPlan?.clip_code ?? ""} — Aperçu vidéo`}
                aspectRatio={aspectRatio}
              />
            ) : (
              <MediaImagePreview
                src={keyframeSrc}
                alt={`${currentPlan?.clip_code ?? ""} — Image clé`}
                aspectRatio={aspectRatio}
                fallbackTitle={`${currentPlan?.clip_code ?? "Plan"} · ${currentPlan?.scene_id ?? ""}`}
              />
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#2C2C34] bg-[#121212] px-3 py-2 text-xs">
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
            <span className="text-[#A3A3AD]">
              Navigation clavier : ← / → entre les clips
            </span>
          </div>
        </section>

        <ClipInspectorPanel
          projectId={projectId}
          episodeId={episodeId}
          plan={currentPlan}
          readOnly={readOnly}
          canLoadCompanionMedia={canLoadCompanionMedia}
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

      <TimelinePanel
        episodeDetail={episodeDetail}
        activePlans={activePlans}
        selectedPlanId={selectedPlanId}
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
  );
}
