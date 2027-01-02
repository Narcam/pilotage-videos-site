import { Eye, X } from "lucide-react";
import { lazy, Suspense, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AsyncStateView } from "../components/AsyncStateView";
import { FilmAssemblySection } from "../components/film/FilmAssemblySection";
import { FilmCartonsPanel } from "../components/film/FilmCartonsPanel";
import { FilmClosureSection } from "../components/film/FilmClosureSection";
import { FilmPlayerSection } from "../components/film/FilmPlayerSection";
import { useStudioStore } from "../hooks/useStudioStore";

const NewEpisodeDialog = lazy(() =>
  import("../components/ProjectEpisodeModals").then((m) => ({ default: m.NewEpisodeDialog })),
);

export function FilmPage() {
  const navigate = useNavigate();
  const [isNewEpisodeOpen, setNewEpisodeOpen] = useState(false);
  const {
    isFixture,
    connectionState,
    selectedProject,
    bible,
    episodeDetail,
    filmState,
    closureState,
    lastBibleClosureResult,
    lastRenderBlockedError,
    lastFailedJobAlert,
    dismissFailedJobAlert,
    jobs,
    setSettingsOpen,
    startRenderPreviewAction,
    startScenePreviewRenderAction,
    startRenderFinalAction,
    updateEpisodeCartonsAction,
    cancelActiveJob,
    resolveFixtureBlockingClipsAction,
    clearRenderBlockedError,
    closeEpisodeWithBibleAction,
    closeEpisodeWithoutBibleAction,
    cleanupTempFilesAction,
    reopenEpisodeAction,
  } = useStudioStore();

  const bibleExists = selectedProject
    ? !selectedProject.is_draft &&
      (bible?.bible_exists ?? selectedProject.bible_exists ?? false)
    : false;
  const isUniverseInPrep = Boolean(selectedProject && (selectedProject.is_draft || !bibleExists));

  if (!episodeDetail) {
    if (!selectedProject) {
      return (
        <AsyncStateView
          state="empty"
          title="Aucun film final sélectionné"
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
          description="Finalisez d'abord votre univers dans l'atelier Histoire avant de créer un épisode et d'assembler son film final."
          actionLabel="Finaliser l'univers"
          onAction={() => navigate("/histoire")}
        />
      );
    }
    return (
      <>
        <AsyncStateView
          state="empty"
          title="Aucun épisode disponible"
          description="Votre univers est prêt. Créez un premier épisode pour produire et assembler votre film final."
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

  const readOnly = connectionState !== "connected_pc";
  const canStreamCompanion = !isFixture && connectionState === "connected_pc";

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-6xl flex-col gap-5 p-4 pb-24 md:p-6 md:pb-12">
      <div className="grid min-w-0 max-w-full grid-cols-1 gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        <FilmPlayerSection
          projectId={episodeDetail.project_id}
          episodeId={episodeDetail.episode_id}
          episodeDetail={episodeDetail}
          filmState={filmState}
          isFixture={isFixture}
          canStreamCompanion={canStreamCompanion}
          lastFailedJobAlert={lastFailedJobAlert}
          lastRenderBlockedError={lastRenderBlockedError}
        />

        <div className="flex min-w-0 max-w-full flex-col gap-4">
          {readOnly ? (
            <article
              aria-label="Consultation lecture seule"
              className="flex flex-col gap-2 rounded-xl border border-[#38BDF8]/60 bg-[#1B1B20] p-5 text-xs"
            >
              <div className="flex items-center gap-2 text-[#38BDF8]">
                <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
                <h2 className="text-base font-bold text-[#F2F2F2]">
                  Consultation en lecture seule
                </h2>
              </div>
              <p className="text-[#A3A3AD]">
                {episodeDetail.title} · {episodeDetail.episode_status}
              </p>
              <p className="text-[#A3A3AD]">
                En mode consultation, vous pouvez visionner les versions disponibles.
                L&apos;assemblage, la clôture, la gestion de la Corbeille et la
                réouverture sont disponibles uniquement lorsque votre PC est connecté.
              </p>
            </article>
          ) : (
            <>
              {lastFailedJobAlert && (
                <div
                  role="alert"
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#FB7185] bg-[#261318] px-4 py-2.5 text-xs text-[#FB7185]"
                >
                  <p className="font-semibold">
                    {lastFailedJobAlert.clipCode ? `${lastFailedJobAlert.clipCode} — ` : ""}
                    {lastFailedJobAlert.message}
                  </p>
                  <button
                    type="button"
                    aria-label="Fermer l'alerte d'erreur"
                    onClick={dismissFailedJobAlert}
                    className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center gap-1 rounded border border-[#FB7185]/60 px-2.5 font-bold text-[#FB7185] hover:bg-[#3A1B22] md:h-7 md:min-h-0 md:min-w-0"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Fermer</span>
                  </button>
                </div>
              )}
              <FilmAssemblySection
                filmState={filmState}
                episodeDetail={episodeDetail}
                assemblyBlockersFr={episodeDetail.assembly_blockers_fr}
                jobs={jobs}
                isFixture={isFixture}
                localMediaMissing={episodeDetail.local_media_missing}
                intentionMontageFr={episodeDetail.intention_montage_fr}
                montagePlanWarnings={episodeDetail.montage_plan_warnings}
                lastRenderBlockedError={lastRenderBlockedError}
                lastFailedJobAlert={lastFailedJobAlert}
                onStartPreview={(opts) => startRenderPreviewAction(opts)}
                onStartScenePreview={(sceneId, opts) => startScenePreviewRenderAction(sceneId, opts)}
                onStartFinal={(opts) => startRenderFinalAction(opts)}
                onCancelJob={cancelActiveJob}
                onResolveFixtureBlocking={resolveFixtureBlockingClipsAction}
                onClearBlockedError={clearRenderBlockedError}
              />

              <FilmCartonsPanel
                cartons={filmState?.cartons ?? episodeDetail.cartons ?? null}
                onSaveCartons={updateEpisodeCartonsAction}
              />

              <FilmClosureSection
                episodeId={episodeDetail.episode_id}
                episodeStatus={episodeDetail.episode_status}
                closureState={closureState}
                filmLockStatus={filmState?.lock_status ?? null}
                filmLock={filmState?.lock ?? null}
                projectLock={selectedProject && !selectedProject.is_draft ? selectedProject.lock : null}
                lastBibleClosureResult={lastBibleClosureResult}
                onCloseWithBible={closeEpisodeWithBibleAction}
                onCloseWithoutBible={closeEpisodeWithoutBibleAction}
                onCleanupTemp={cleanupTempFilesAction}
                onReopenEpisode={reopenEpisodeAction}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export { FilmPage as FilmFinalPage };
