import * as Dialog from "@radix-ui/react-dialog";
import {
  Archive,
  ChevronLeft,
  ChevronRight,
  Film,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { AsyncStateView } from "../components/AsyncStateView";
import {
  MediaAudioPreview,
  MediaImagePreview,
  MediaVideoPreview,
} from "../components/MediaPreview";
import type { EpisodePlan } from "../contracts/companionSchemas";
import { useStudioStore } from "../hooks/useStudioStore";
import { resolveCompanionMediaUrl } from "../lib/companionClient";

function fabricationLabel(mode: EpisodePlan["niveau_fabrication"]): string {
  switch (mode) {
    case "LIPSYNC_LOCAL":
      return "Visage parlé (auto PC)";
    case "KEN_BURNS_2D":
      return "Image animée (auto PC)";
    default:
      return "Vidéo Google Flow";
  }
}

export function MontagePage() {
  const {
    isFixture,
    connectionState,
    selectedProject,
    episodeDetail,
    setSettingsOpen,
  } = useStudioStore();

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
  const [discardedOpen, setDiscardedOpen] = useState(false);
  const [previewedDiscarded, setPreviewedDiscarded] = useState<EpisodePlan | null>(null);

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

  const scenes = useMemo(() => {
    const map = new Map<string, EpisodePlan[]>();
    for (const plan of activePlans) {
      const list = map.get(plan.scene_id) ?? [];
      list.push(plan);
      map.set(plan.scene_id, list);
    }
    return Array.from(map.entries());
  }, [activePlans]);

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
      <div className="grid min-w-0 flex-1 grid-cols-1 gap-0 lg:grid-cols-[minmax(0,1fr)_368px]">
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
                <h1 className="text-base font-bold text-[#F2F2F2]">
                  {currentPlan?.scene_id} · Clip {currentPlan?.index_1based}
                </h1>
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
              Durée prévue : {currentPlan?.duree_estimee_sec.toFixed(1)} s
              {currentPlan?.duree_rush_reelle_sec != null
                ? ` · Rush : ${currentPlan.duree_rush_reelle_sec.toFixed(2)} s`
                : ""}
            </span>
            <span className="text-[#A3A3AD]">
              Navigation clavier : ← / → entre les clips
            </span>
          </div>
        </section>

        <aside
          aria-label="Inspecteur du clip"
          className="flex min-w-0 flex-col gap-4 bg-[#121212] p-4"
        >
          <div className="border-b border-[#2C2C34] pb-3">
            <p className="text-xs font-bold uppercase tracking-wider text-[#F59E0B]">
              Inspecteur de plan
            </p>
            <h2 className="mt-1 text-base font-bold text-[#F2F2F2]">
              {currentPlan?.plan_id} ({currentPlan?.clip_code})
            </h2>
            <p className="mt-1 text-xs text-[#A3A3AD]">
              {currentPlan ? fabricationLabel(currentPlan.niveau_fabrication) : ""}
              {currentPlan?.lipsync_required ? " · Synchro labiale requise" : ""}
            </p>
          </div>

          <div className="rounded-lg border border-[#2C2C34] bg-[#1B1B20] p-3">
            <h3 className="text-xs font-bold text-[#F2F2F2]">Description visuelle</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#A3A3AD]">
              {currentPlan?.description_visuelle || "Aucune description renseignée."}
            </p>
          </div>

          {(currentPlan?.dialogues.length ?? 0) > 0 || currentPlan?.voix_off ? (
            <div className="flex flex-col gap-2 rounded-lg border border-[#2C2C34] bg-[#1B1B20] p-3">
              <h3 className="text-xs font-bold text-[#F2F2F2]">Dialogue / Voix</h3>
              {currentPlan?.dialogues.map((d) => (
                <div key={`${d.ordre}-${d.locuteur}`} className="text-xs">
                  <span className="font-bold text-[#34D399]">{d.locuteur} : </span>
                  <span className="text-[#F2F2F2]">« {d.replique} »</span>
                </div>
              ))}
              {currentPlan?.voix_off && (
                <div className="text-xs">
                  <span className="font-bold text-[#34D399]">Voix-off : </span>
                  <span className="text-[#F2F2F2]">« {currentPlan.voix_off} »</span>
                </div>
              )}

              {currentPlan?.audio_rel_paths.map((audioRel, idx) => (
                <MediaAudioPreview
                  key={audioRel}
                  src={
                    canLoadCompanionMedia
                      ? resolveCompanionMediaUrl(audioRel, projectId, episodeId)
                      : null
                  }
                  label={`Piste voix ${idx + 1}`}
                />
              ))}
            </div>
          ) : null}

          {currentPlan?.sfx_rel_path && (
            <MediaAudioPreview
              src={
                canLoadCompanionMedia
                  ? resolveCompanionMediaUrl(currentPlan.sfx_rel_path, projectId, episodeId)
                  : null
              }
              label="Bruitage du clip"
            />
          )}

          {currentPlan?.flow_rush_rel_path && (
            <div className="rounded-lg border border-[#2C2C34] bg-[#1B1B20] p-3 text-xs">
              <div className="flex items-center gap-2 font-bold text-[#F2F2F2]">
                <Film className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
                <span>Média source associé</span>
              </div>
              <p className="mt-1 break-all text-[#A3A3AD]">
                {currentPlan.flow_rush_rel_path.split("/").pop()}
              </p>
              {currentPlan.stale_rush && (
                <p className="mt-1 font-semibold text-[#FB7185]">
                  Image clé modifiée : nouveau clip vidéo attendu.
                </p>
              )}
            </div>
          )}

          {connectionState === "consultation_drive" && (
            <p className="rounded-lg border border-[#38BDF8] bg-[#1B1B20] p-3 text-xs text-[#38BDF8]">
              Consultation mobile en lecture seule : les actions d'édition sont disponibles sur le poste local.
            </p>
          )}
        </aside>
      </div>

      <section
        aria-label="Frise des scènes et clips"
        className="min-w-0 max-w-full border-t border-[#2C2C34] bg-[#121212] p-4"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-[#F2F2F2]">
              Montage et synchronisation automatiques
            </h2>
            <span className="rounded-full bg-[#24242A] px-2.5 py-0.5 text-xs font-semibold text-[#A3A3AD]">
              {activePlans.length} clips actifs
            </span>
          </div>

          {discardedPlans.length > 0 && (
            <button
              type="button"
              onClick={() => setDiscardedOpen(true)}
              className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md border border-[#A78BFA] bg-[#1B1B20] px-3 text-xs font-bold text-[#F2F2F2] hover:bg-[#24242A] md:h-8 md:min-h-0 md:min-w-0"
            >
              <Archive className="h-3.5 w-3.5 text-[#A78BFA]" aria-hidden="true" />
              <span>Clips écartés ({discardedPlans.length})</span>
            </button>
          )}
        </div>

        <div className="flex flex-col gap-3">
          {scenes.map(([sceneId, scenePlans]) => (
            <div
              key={sceneId}
              className="min-w-0 rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-3"
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold text-[#F2F2F2]">{sceneId}</span>
                <span className="text-xs text-[#949494]">
                  {scenePlans.length} plan(s)
                </span>
              </div>
              <div className="flex max-w-full gap-2 overflow-x-auto pb-1">
                {scenePlans.map((plan) => {
                  const isSelected =
                    !previewedDiscarded && currentPlan?.plan_id === plan.plan_id;
                  return (
                    <button
                      key={plan.plan_id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => {
                        setPreviewedDiscarded(null);
                        setSelectedPlanId(plan.plan_id);
                      }}
                      className={`flex min-h-[44px] min-w-[148px] shrink-0 flex-col items-start gap-1 rounded-lg border p-2.5 text-left transition-colors ${
                        isSelected
                          ? "border-[#F59E0B] bg-[#F59E0B] text-[#121212]"
                          : "border-[#7A7A7A] bg-[#121212] text-[#F2F2F2] hover:bg-[#24242A]"
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2 text-xs font-bold">
                        <span>{plan.clip_code}</span>
                        <span className="tabular-nums">
                          {plan.duree_estimee_sec.toFixed(1)}s
                        </span>
                      </div>
                      <span
                        className={`line-clamp-2 text-[11px] ${
                          isSelected ? "text-[#121212]" : "text-[#A3A3AD]"
                        }`}
                      >
                        {plan.description_visuelle}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      <Dialog.Root open={discardedOpen} onOpenChange={setDiscardedOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-black/70" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-full max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-5 text-[#F2F2F2] shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-[#2C2C34] pb-3">
              <div>
                <Dialog.Title className="text-base font-bold text-[#F2F2F2]">
                  Clips écartés ({discardedPlans.length})
                </Dialog.Title>
                <Dialog.Description className="text-xs text-[#A3A3AD]">
                  Conservés hors de la frise active pour préserver les repères de l'épisode.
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

            <ul className="mt-4 flex flex-col gap-2.5">
              {discardedPlans.map((plan) => (
                <li
                  key={plan.plan_id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-[#2C2C34] bg-[#121212] p-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#F2F2F2]">
                      {plan.clip_code} · {plan.plan_id} ({plan.scene_id})
                    </p>
                    <p className="mt-1 text-[#A3A3AD]">{plan.description_visuelle}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewedDiscarded(plan);
                      setDiscardedOpen(false);
                    }}
                    className="min-h-[44px] min-w-[44px] shrink-0 rounded-md border border-[#7A7A7A] bg-[#24242A] px-3 py-1.5 font-semibold text-[#F2F2F2] hover:bg-[#2C2C34] md:min-h-0 md:min-w-0"
                  >
                    Prévisualiser
                  </button>
                </li>
              ))}
            </ul>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
