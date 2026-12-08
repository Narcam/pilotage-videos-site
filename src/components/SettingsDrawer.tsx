import * as Dialog from "@radix-ui/react-dialog";
import {
  CheckCircle2,
  HardDrive,
  RefreshCw,
  Square,
  X,
  XCircle,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useStudioStore, type AsyncViewState } from "../hooks/useStudioStore";
import type { ConnectionState } from "../lib/companionClient";
import { parseDriveFolderInput } from "../lib/driveFolder";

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
    preflight,
    jobs,
    driveFolderId,
    driveSession,
    driveError,
    refreshPreflight,
    cancelActiveJob,
    saveDriveFolder,
    connectDrive,
    disconnectDrive,
    retryLocalConnection,
    setFixtureAsyncState,
    setFixtureConnectionState,
  } = useStudioStore();

  const [folderInput, setFolderInput] = useState(driveFolderId);
  const [folderFeedback, setFolderFeedback] = useState<{
    kind: "ok" | "error";
    text: string;
  } | null>(null);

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
              <h2 className="text-sm font-bold text-[#F2F2F2]">
                État du PC & Pré-vol matériel
              </h2>
              <button
                type="button"
                onClick={() =>
                  connectionState === "connected_pc"
                    ? void refreshPreflight()
                    : void retryLocalConnection()
                }
                className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md border border-[#7A7A7A] bg-[#24242A] px-2.5 text-xs font-semibold text-[#F2F2F2] hover:bg-[#2C2C34] md:h-7 md:min-h-0 md:min-w-0"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Actualiser</span>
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
                      preflight.bible_mirror_sync_ok
                        ? "text-[#34D399]"
                        : "text-[#F59E0B]"
                    }`}
                  >
                    {preflight.bible_mirror_sync_ok ? "Synchronisé" : "Écart détecté"}
                  </span>
                </li>
              </ul>
            )}
          </section>

          <section className="flex flex-col gap-3 rounded-xl border border-[#2C2C34] bg-[#121212] p-4">
            <h2 className="text-sm font-bold text-[#F2F2F2]">
              File des tâches en cours
            </h2>
            {jobs.length === 0 ? (
              <p className="text-xs text-[#949494]">
                Aucune tâche en cours ou interrompue.
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {jobs.map((job) => (
                  <li
                    key={job.job_id}
                    className="flex flex-col gap-1.5 rounded-lg border border-[#2C2C34] bg-[#1B1B20] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#F2F2F2]">{job.action}</span>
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
                    {job.lines.length > 0 && (
                      <p className="text-[#A3A3AD]">
                        {job.lines[job.lines.length - 1]}
                      </p>
                    )}
                    {(job.status === "RUNNING" || job.status === "QUEUED") && (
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
                ))}
              </ul>
            )}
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
