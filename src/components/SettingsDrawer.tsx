import * as Dialog from "@radix-ui/react-dialog";
import {
  Archive,
  CheckCircle2,
  CloudUpload,
  HardDrive,
  RefreshCw,
  Square,
  X,
  XCircle,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  sanitizeJobTextForDisplay,
  useStudioStore,
  type AsyncViewState,
} from "../hooks/useStudioStore";
import type { DefaultFabricationMode } from "../contracts/companionSchemas";
import type { ConnectionState } from "../lib/companionClient";
import { parseDriveFolderInput } from "../lib/driveFolder";

function formatShortTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatTimeHms(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return new Intl.DateTimeFormat("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(date);
}

function formatLocalDdMmHhMm(iso: string | null | undefined): string | null {
  if (!iso) {
    return null;
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const hh = String(date.getHours()).padStart(2, "0");
  const min = String(date.getMinutes()).padStart(2, "0");
  return `${dd}/${mm} ${hh}:${min}`;
}

function formatJobActionFr(action: string): string {
  switch (action) {
    case "lipsync_local":
    case "lipsync":
      return "Synchronisation labiale";
    case "ken_burns_2d":
      return "Image animée 2D";
    case "render_preview":
      return "Aperçu rapide";
    case "render_final":
      return "Assemblage final";
    case "preflight":
      return "Contrôle matériel";
    case "sync_mirror":
    case "sync_bible_mirror":
      return "Synchronisation du miroir Drive";
    case "export_snapshot":
    case "drive_snapshot":
      return "Export copie Mobile";
    default:
      return action.replace(/_/g, " ");
  }
}

function jobTimestampMs(job: {
  started_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  finished_at?: string | null;
}): number {
  const raw = job.started_at ?? job.created_at ?? job.updated_at ?? job.finished_at;
  if (!raw) {
    return 0;
  }
  const parsed = Date.parse(raw);
  return Number.isFinite(parsed) ? parsed : 0;
}

function statusLabel(status: string): string {
  switch (status) {
    case "RUNNING":
      return "En cours";
    case "QUEUED":
      return "En attente";
    case "SUCCEEDED":
      return "Terminée";
    case "FAILED":
      return "Échouée";
    case "CANCELLED":
      return "Annulée";
    case "INTERRUPTED":
      return "Interrompue au redémarrage";
    default:
      return status;
  }
}

export function SettingsDrawer() {
  const {
    isFixture,
    isSettingsOpen,
    setSettingsOpen,
    connectionState,
    asyncState,
    selectedProject,
    showArchivedProjects,
    setShowArchivedProjects,
    bible,
    preflight,
    jobs,
    driveFolderId,
    driveSession,
    driveError,
    lastSnapshotExport,
    refreshPreflight,
    cancelActiveJob,
    saveDriveFolder,
    connectDrive,
    disconnectDrive,
    retryLocalConnection,
    toggleProjectArchived,
    updateProjectDefaultFabricationModeAction,
    triggerSyncBibleMirror,
    triggerExportDriveSnapshot,
    setFixtureAsyncState,
    setFixtureConnectionState,
  } = useStudioStore();

  const [folderInput, setFolderInput] = useState(driveFolderId);
  const [folderFeedback, setFolderFeedback] = useState<{
    kind: "ok" | "error";
    text: string;
  } | null>(null);
  const [pcActionFeedback, setPcActionFeedback] = useState<{
    kind: "ok" | "error";
    text: string;
  } | null>(null);
  const [isRefreshingPreflight, setRefreshingPreflight] = useState(false);
  const [isSyncingMirror, setSyncingMirror] = useState(false);
  const [isExportingSnapshot, setExportingSnapshot] = useState(false);
  const [isTogglingArchive, setTogglingArchive] = useState(false);
  const [showAllJobs, setShowAllJobs] = useState(false);

  useEffect(() => {
    setFolderInput(driveFolderId);
  }, [driveFolderId]);

  const handleFolderSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const preview = parseDriveFolderInput(folderInput);
    if (!preview.ok) {
      setFolderFeedback({ kind: "error", text: preview.error });
      return;
    }
    const result = saveDriveFolder(folderInput);
    if (!result.ok) {
      setFolderFeedback({
        kind: "error",
        text: result.error ?? "Identifiant invalide.",
      });
      return;
    }
    setFolderInput(preview.folderId);
    setFolderFeedback({
      kind: "ok",
      text: "Identifiant du dossier Google Drive enregistré.",
    });
  };

  return (
    <Dialog.Root open={isSettingsOpen} onOpenChange={setSettingsOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/70" />
        <Dialog.Content
          id="settings-drawer"
          aria-describedby="settings-drawer-desc"
          className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col gap-5 overflow-x-hidden overflow-y-auto border-l border-[#2C2C34] bg-[#1B1B20] p-5 text-[#F2F2F2] shadow-2xl"
        >
          <div className="flex items-start justify-between gap-3 border-b border-[#2C2C34] pb-3">
            <div>
              <Dialog.Title className="text-base font-bold text-[#F2F2F2]">
                Paramètres du studio
              </Dialog.Title>
              <Dialog.Description
                id="settings-drawer-desc"
                className="text-xs text-[#A3A3AD]"
              >
                Liaison poste local, dossier Google Drive et suivi matériel global.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Fermer les paramètres"
                className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-md border border-[#7A7A7A] bg-[#24242A] text-[#F2F2F2] hover:bg-[#2C2C34] md:h-8 md:w-8 md:min-h-0 md:min-w-0"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </Dialog.Close>
          </div>

          <section className="flex flex-col gap-3 rounded-xl border border-[#2C2C34] bg-[#121212] p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#F2F2F2]">
                Connexion Google Drive (lecture seule)
              </h2>
              <HardDrive className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
            </div>

            <form onSubmit={handleFolderSubmit} className="flex flex-col gap-2">
              <label
                htmlFor="drive-folder-input"
                className="text-xs font-semibold text-[#A3A3AD]"
              >
                Identifiant ou lien du dossier Données
              </label>
              <input
                id="drive-folder-input"
                type="text"
                autoComplete="off"
                value={folderInput}
                onChange={(e) => {
                  setFolderInput(e.target.value);
                  if (folderFeedback) {
                    setFolderFeedback(null);
                  }
                }}
                placeholder="Ex. lien /folders/... ou identifiant Drive"
                className="min-h-[44px] min-w-[44px] w-full rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-3 text-xs text-[#F2F2F2] md:h-9 md:min-h-0 md:min-w-0"
              />
              {folderFeedback && (
                <p
                  role="status"
                  className={`text-xs font-medium ${
                    folderFeedback.kind === "error"
                      ? "text-[#FB7185]"
                      : "text-[#34D399]"
                  }`}
                >
                  {folderFeedback.text}
                </p>
              )}
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="submit"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center rounded-md border border-[#7A7A7A] bg-[#24242A] px-3 text-xs font-semibold text-[#F2F2F2] hover:bg-[#2C2C34] md:h-8 md:min-h-0 md:min-w-0"
                >
                  Enregistrer le dossier
                </button>
                {driveSession ? (
                  <button
                    type="button"
                    onClick={disconnectDrive}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center rounded-md border border-[#FB7185] bg-[#24242A] px-3 text-xs font-semibold text-[#FB7185] hover:bg-[#2C2C34] md:h-8 md:min-h-0 md:min-w-0"
                  >
                    Déconnexion Drive
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void connectDrive()}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center rounded-md bg-[#38BDF8] px-3 text-xs font-bold text-[#121212] hover:opacity-90 md:h-8 md:min-h-0 md:min-w-0"
                  >
                    Se connecter à Google Drive
                  </button>
                )}
              </div>
            </form>

            {driveSession && (
              <p className="text-xs text-[#34D399]">
                Session Google Drive active (lecture seule).
              </p>
            )}
            {driveError && (
              <p role="alert" className="text-xs text-[#FB7185]">
                {driveError}
              </p>
            )}
          </section>

          <section className="flex flex-col gap-3 rounded-xl border border-[#2C2C34] bg-[#121212] p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-[#F2F2F2]">
                  État du PC & Pré-vol matériel
                </h2>
                {preflight?.checked_at && (
                  <p className="mt-0.5 text-[11px] tabular-nums text-[#A3A3AD]">
                    Vérifié à {formatTimeHms(preflight.checked_at)}
                  </p>
                )}
              </div>
              <button
                type="button"
                disabled={isRefreshingPreflight}
                onClick={() => {
                  setRefreshingPreflight(true);
                  const task =
                    connectionState === "connected_pc"
                      ? refreshPreflight()
                      : retryLocalConnection();
                  void task.finally(() => setRefreshingPreflight(false));
                }}
                className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center gap-1.5 rounded-md border border-[#7A7A7A] bg-[#24242A] px-2.5 text-xs font-semibold text-[#F2F2F2] hover:bg-[#2C2C34] disabled:opacity-50 md:h-7 md:min-h-0 md:min-w-0"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isRefreshingPreflight ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                <span>{isRefreshingPreflight ? "Vérification…" : "Actualiser"}</span>
              </button>
            </div>

            {!preflight ? (
              <p className="text-xs text-[#949494]">
                Contrôle matériel disponible uniquement lorsque le poste local est connecté.
              </p>
            ) : (
              <ul className="flex flex-col gap-2 text-xs">
                <li className="flex items-center justify-between gap-2">
                  <span className="text-[#A3A3AD]">Encodage vidéo matériel</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#F2F2F2]">
                    {preflight.ffmpeg.nvenc_ok ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5 text-[#FB7185]" aria-hidden="true" />
                    )}
                    <span>{preflight.ffmpeg.nvenc_ok ? "Prêt" : "Standard"}</span>
                  </span>
                </li>
                <li className="flex items-center justify-between gap-2">
                  <span className="text-[#A3A3AD]">Moteur de synchro labiale</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#F2F2F2]">
                    {preflight.latentsync.cuda_sm120_ok ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5 text-[#FB7185]" aria-hidden="true" />
                    )}
                    <span>
                      {preflight.latentsync.device_name ??
                        (preflight.latentsync.detected ? "Détecté" : "Indisponible")}
                    </span>
                  </span>
                </li>
                <li className="flex items-center justify-between gap-2">
                  <span className="text-[#A3A3AD]">Bibliothèque de bruitages</span>
                  <span className="font-semibold text-[#F2F2F2]">
                    {preflight.paths.sfx_library_ok
                      ? `${preflight.paths.sfx_family_count} famille(s)`
                      : "Non trouvée"}
                  </span>
                </li>
                <li className="flex items-center justify-between gap-2">
                  <span className="text-[#A3A3AD]">Miroir Drive de la Bible</span>
                  <span
                    className={`font-semibold ${
                      preflight.bible_mirror_sync_ok &&
                      (!bible || bible.mirror_sync.status === "SYNCED" || bible.mirror_sync.status === "UNKNOWN")
                        ? "text-[#34D399]"
                        : "text-[#F59E0B]"
                    }`}
                  >
                    {preflight.bible_mirror_sync_ok &&
                    (!bible || bible.mirror_sync.status === "SYNCED" || bible.mirror_sync.status === "UNKNOWN")
                      ? "Synchronisé"
                      : "Écart détecté"}
                  </span>
                </li>
              </ul>
            )}

            {connectionState === "connected_pc" && (
              <div className="flex flex-col gap-2 border-t border-[#2C2C34] pt-3">
                <div className="flex flex-wrap gap-2">
                  {selectedProject && !selectedProject.is_draft && (
                    <button
                      type="button"
                      disabled={isSyncingMirror}
                      onClick={() => {
                        setSyncingMirror(true);
                        setPcActionFeedback(null);
                        void triggerSyncBibleMirror(selectedProject.project_id)
                          .then(() => {
                            setPcActionFeedback({
                              kind: "ok",
                              text: "Mise à jour du miroir Drive lancée pour ce projet.",
                            });
                          })
                          .catch((err: unknown) => {
                            setPcActionFeedback({
                              kind: "error",
                              text:
                                err instanceof Error
                                  ? err.message
                                  : "Impossible de synchroniser le miroir Drive.",
                            });
                          })
                          .finally(() => setSyncingMirror(false));
                      }}
                      className={`inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md px-3 text-xs font-bold disabled:opacity-50 md:h-8 md:min-h-0 md:min-w-0 ${
                        !preflight?.bible_mirror_sync_ok ||
                        bible?.mirror_sync.status === "DRIFT" ||
                        bible?.mirror_sync.status === "MISSING"
                          ? "bg-[#F59E0B] text-[#121212] hover:bg-[#FBBF24]"
                          : "border border-[#7A7A7A] bg-[#24242A] text-[#F2F2F2] hover:bg-[#2C2C34]"
                      }`}
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {isSyncingMirror ? "Synchronisation..." : "Mettre à jour le miroir Drive"}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isExportingSnapshot}
                    onClick={() => {
                      setExportingSnapshot(true);
                      setPcActionFeedback(null);
                      void triggerExportDriveSnapshot()
                        .then((notice) => {
                          if (notice) {
                            setPcActionFeedback({
                              kind: "ok",
                              text: `Copie Mobile mise à jour (${formatShortTimestamp(notice.generated_at)} · ${notice.project_count} projet(s)).`,
                            });
                          }
                        })
                        .catch((err: unknown) => {
                          const rawMsg = err instanceof Error ? err.message : "";
                          setPcActionFeedback({
                            kind: "error",
                            text:
                              rawMsg === "Failed to fetch"
                                ? "Échec de l'export vers Google Drive : le poste local n'a pas répondu. Vérifiez que le compagnon PC est actif et que Google Drive est accessible."
                                : rawMsg || "Impossible d'exporter la copie Mobile.",
                          });
                        })
                        .finally(() => setExportingSnapshot(false));
                    }}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md bg-[#38BDF8] px-3 text-xs font-bold text-[#121212] hover:opacity-90 disabled:opacity-50 md:h-8 md:min-h-0 md:min-w-0"
                  >
                    <CloudUpload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {isExportingSnapshot
                        ? "Mise à jour..."
                        : "Mettre à jour la copie Mobile (Google Drive)"}
                    </span>
                  </button>
                </div>

                {lastSnapshotExport && (
                  <p className="text-[11px] text-[#949494]">
                    Dernière copie Mobile confirmée :{" "}
                    {formatShortTimestamp(lastSnapshotExport.generated_at)}
                  </p>
                )}

                {pcActionFeedback && (
                  <p
                    role="status"
                    className={`text-xs font-medium ${
                      pcActionFeedback.kind === "error"
                        ? "text-[#FB7185]"
                        : "text-[#34D399]"
                    }`}
                  >
                    {pcActionFeedback.text}
                  </p>
                )}
              </div>
            )}
          </section>

          <section className="flex flex-col gap-3 rounded-xl border border-[#2C2C34] bg-[#121212] p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#F2F2F2]">
                Gestion des projets
              </h2>
              <Archive className="h-4 w-4 text-[#A3A3AD]" aria-hidden="true" />
            </div>

            <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-xs text-[#F2F2F2] md:min-h-0">
              <input
                type="checkbox"
                checked={showArchivedProjects}
                onChange={(e) => setShowArchivedProjects(e.target.checked)}
                className="h-4 w-4 accent-[#F59E0B]"
              />
              <span>Afficher les projets archivés dans le sélecteur</span>
            </label>

            {selectedProject && (
              <div className="flex flex-col gap-1.5 border-t border-[#2C2C34] pt-3">
                <label
                  htmlFor="project-default-fabrication-mode"
                  className="text-xs font-semibold text-[#A3A3AD]"
                >
                  Mode de fabrication par défaut du projet
                </label>
                <select
                  id="project-default-fabrication-mode"
                  aria-label="Mode de fabrication par défaut du projet"
                  value={selectedProject.default_fabrication_mode ?? "ANIMATION_FLOW"}
                  disabled={!isFixture && connectionState !== "connected_pc"}
                  onChange={(e) => {
                    const nextMode = e.target.value as DefaultFabricationMode;
                    void updateProjectDefaultFabricationModeAction(
                      selectedProject.project_id,
                      nextMode,
                    )
                      .then(() => {
                        const modeLabel =
                          nextMode === "KEN_BURNS_2D"
                            ? "Image animée (Ken Burns)"
                            : nextMode === "SCENE_COMPLETE_IA"
                              ? "Scène complète (IA native)"
                              : "Animation Google Flow";
                        setPcActionFeedback({
                          kind: "ok",
                          text: `Mode par défaut du projet réglé sur ${modeLabel}.`,
                        });
                      })
                      .catch((err: unknown) => {
                        setPcActionFeedback({
                          kind: "error",
                          text:
                            err instanceof Error
                              ? err.message
                              : "Impossible de mettre à jour le mode par défaut du projet.",
                        });
                      });
                  }}
                  className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2.5 py-1.5 text-xs text-[#F2F2F2] disabled:opacity-45 md:h-9 md:min-h-0"
                >
                  <option value="ANIMATION_FLOW">Animation Google Flow</option>
                  <option value="KEN_BURNS_2D">Image animée (Ken Burns)</option>
                  <option value="SCENE_COMPLETE_IA">Scène complète (IA native)</option>
                </select>
                <p className="text-[11px] text-[#949494]">
                  S&apos;applique à tous les épisodes et clips qui ne définissent pas de réglage particulier.
                </p>
              </div>
            )}

            {connectionState === "connected_pc" &&
              selectedProject &&
              !selectedProject.is_draft && (
                <div className="flex flex-col gap-2 border-t border-[#2C2C34] pt-3">
                  <button
                    type="button"
                    disabled={isTogglingArchive}
                    onClick={() => {
                      setTogglingArchive(true);
                      setPcActionFeedback(null);
                      const nextArchived = !selectedProject.archived;
                      void toggleProjectArchived(selectedProject.project_id, nextArchived)
                        .then(() => {
                          setPcActionFeedback({
                            kind: "ok",
                            text: nextArchived
                              ? `Projet « ${selectedProject.display_name} » archivé (Bible officielle conservée intacte).`
                              : `Projet « ${selectedProject.display_name} » désarchivé.`,
                          });
                        })
                        .catch((err: unknown) => {
                          setPcActionFeedback({
                            kind: "error",
                            text:
                              err instanceof Error
                                ? err.message
                                : "Impossible de modifier l'état d'archivage.",
                          });
                        })
                        .finally(() => setTogglingArchive(false));
                    }}
                    className="inline-flex min-h-[44px] min-w-[44px] w-fit items-center gap-1.5 rounded-md border border-[#7A7A7A] bg-[#24242A] px-3 text-xs font-semibold text-[#F2F2F2] hover:bg-[#2C2C34] disabled:opacity-50 md:h-8 md:min-h-0 md:min-w-0"
                  >
                    <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {selectedProject.archived
                        ? "Désarchiver ce projet"
                        : "Archiver ce projet"}
                    </span>
                  </button>
                  <p className="text-[11px] text-[#949494]">
                    Action réversible : masque le projet de la liste active sans jamais modifier ni supprimer sa Bible officielle.
                  </p>
                </div>
              )}
          </section>

          <section className="flex flex-col gap-3 rounded-xl border border-[#2C2C34] bg-[#121212] p-4">
            <h2 className="text-sm font-bold text-[#F2F2F2]">
              File des tâches en cours
            </h2>
            {(() => {
              const sortedJobs = [...jobs].sort(
                (a, b) => jobTimestampMs(b) - jobTimestampMs(a),
              );
              const cappedJobs = sortedJobs.slice(0, 20);
              const visibleJobs = showAllJobs ? cappedJobs : cappedJobs.slice(0, 10);

              if (cappedJobs.length === 0) {
                return (
                  <p className="text-xs text-[#949494]">
                    Aucune tâche en cours ou interrompue.
                  </p>
                );
              }

              return (
                <>
                  <ul
                    aria-label="Liste des tâches récentes"
                    className="flex flex-col gap-2"
                  >
                    {visibleJobs.map((job) => {
                      const tsLabel = formatLocalDdMmHhMm(
                        job.started_at ??
                          job.created_at ??
                          job.updated_at ??
                          job.finished_at,
                      );
                      const rawLastLine =
                        job.lines.length > 0 ? job.lines[job.lines.length - 1] : null;
                      const cleanSummary = sanitizeJobTextForDisplay(job.summary_fr);
                      const cleanLastLine =
                        cleanSummary ?? sanitizeJobTextForDisplay(rawLastLine);
                      return (
                        <li
                          key={job.job_id}
                          className="flex flex-col gap-1.5 rounded-lg border border-[#2C2C34] bg-[#1B1B20] p-3 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex min-w-0 flex-wrap items-center gap-2">
                              <span className="font-bold text-[#F2F2F2]">
                                {formatJobActionFr(job.action)}
                              </span>
                              {tsLabel && (
                                <span className="text-[11px] tabular-nums text-[#A3A3AD]">
                                  {tsLabel}
                                </span>
                              )}
                            </div>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                                job.status === "RUNNING" || job.status === "QUEUED"
                                  ? "bg-[#F59E0B] text-[#121212]"
                                  : job.status === "INTERRUPTED"
                                    ? "bg-[#FB7185] text-[#121212]"
                                    : "bg-[#24242A] text-[#A3A3AD]"
                              }`}
                            >
                              {statusLabel(job.status)}
                            </span>
                          </div>
                          {cleanLastLine && (
                            <p className="text-[#A3A3AD]">{cleanLastLine}</p>
                          )}
                          {connectionState === "connected_pc" &&
                            (job.status === "RUNNING" || job.status === "QUEUED") && (
                            <button
                              type="button"
                              onClick={() => void cancelActiveJob(job.job_id)}
                              className="mt-1 inline-flex min-h-[44px] min-w-[44px] w-fit items-center gap-1.5 rounded-md border border-[#FB7185] bg-[#24242A] px-2.5 text-xs font-semibold text-[#FB7185] hover:bg-[#2C2C34] md:h-8 md:min-h-0 md:min-w-0"
                            >
                              <Square className="h-3 w-3" aria-hidden="true" />
                              <span>Annuler la tâche en cours</span>
                            </button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                  {cappedJobs.length > 10 && (
                    <button
                      type="button"
                      onClick={() => setShowAllJobs((prev) => !prev)}
                      className="inline-flex min-h-[44px] w-fit items-center rounded-md border border-[#2C2C34] bg-[#1B1B20] px-3 text-xs font-semibold text-[#A3A3AD] hover:border-[#7A7A7A] hover:text-[#F2F2F2] md:h-8 md:min-h-0"
                    >
                      {showAllJobs ? "Réduire à 10" : "Voir jusqu'à 20 tâches"}
                    </button>
                  )}
                </>
              );
            })()}
          </section>

          {isFixture && (
            <section className="flex flex-col gap-3 rounded-xl border border-[#2C2C34] bg-[#121212] p-4">
              <h2 className="text-sm font-bold text-[#F2F2F2]">
                Simulation d'états (Mode démonstration)
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ["connected_pc", "Connecté au PC"],
                    ["lna_permission_required", "Autorisation requise"],
                    ["consultation_drive", "Mode Consultation"],
                  ] as [ConnectionState, string][]
                ).map(([state, label]) => (
                  <button
                    key={state}
                    type="button"
                    onClick={() => setFixtureConnectionState(state)}
                    className={`min-h-[44px] min-w-[44px] rounded-md px-2.5 text-xs font-semibold md:h-8 md:min-h-0 md:min-w-0 ${
                      connectionState === state
                        ? "bg-[#38BDF8] font-bold text-[#121212]"
                        : "border border-[#7A7A7A] bg-[#24242A] text-[#F2F2F2]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ["ready", "Normal"],
                    ["loading", "Chargement"],
                    ["empty", "Vide"],
                    ["error", "Erreur"],
                  ] as [AsyncViewState, string][]
                ).map(([state, label]) => (
                  <button
                    key={state}
                    type="button"
                    onClick={() => setFixtureAsyncState(state)}
                    className={`min-h-[44px] min-w-[44px] rounded-md px-2.5 text-xs font-semibold md:h-8 md:min-h-0 md:min-w-0 ${
                      asyncState === state
                        ? "bg-[#F59E0B] font-bold text-[#121212]"
                        : "border border-[#7A7A7A] bg-[#24242A] text-[#F2F2F2]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </section>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
