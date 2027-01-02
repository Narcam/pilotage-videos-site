import * as Dialog from "@radix-ui/react-dialog";
import { AlertTriangle, BookOpen, Film, Plus, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { DefaultFabricationMode } from "../contracts/companionSchemas";
import { useStudioStore } from "../hooks/useStudioStore";
import { CompanionHttpError } from "../lib/companionClient";
import { EpisodeImportTab } from "./EpisodeImportTab";

interface NewProjectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function NewProjectDialog({ open, onOpenChange }: NewProjectDialogProps) {
  const navigate = useNavigate();
  const { projects, createDraftProject, selectProject } = useStudioStore();

  const [tab, setTab] = useState<"create" | "link">("create");
  const [name, setName] = useState("");
  const [mode, setMode] = useState<"serie" | "unitaire">("serie");
  const [ratio, setRatio] = useState<"9:16" | "16:9">("9:16");
  const [synopsis, setSynopsis] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  const officialUniverses = projects.filter((p) => !p.is_draft);

  useEffect(() => {
    if (open) {
      setErrorText(null);
    }
  }, [open]);

  const handleCreateSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setErrorText("Indiquez un nom pour ce nouvel univers.");
      return;
    }
    setSubmitting(true);
    setErrorText(null);
    try {
      await createDraftProject({
        display_name: trimmed,
        mode,
        default_ratio: ratio,
        synopsis: synopsis.trim(),
      });
      setName("");
      setSynopsis("");
      onOpenChange(false);
      void navigate("/histoire");
    } catch (err) {
      setErrorText(
        err instanceof Error ? err.message : "Impossible de créer ce brouillon d'univers.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/75" />
        <Dialog.Content
          aria-describedby="new-project-dialog-desc"
          className="fixed top-1/2 left-1/2 z-50 flex max-h-[90vh] w-[calc(100vw-24px)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col gap-4 overflow-y-auto rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-5 text-[#F2F2F2] shadow-2xl"
        >
          <div className="flex items-start justify-between gap-3 border-b border-[#2C2C34] pb-3">
            <div>
              <Dialog.Title className="text-base font-bold text-[#F2F2F2]">
                Nouveau projet
              </Dialog.Title>
              <Dialog.Description
                id="new-project-dialog-desc"
                className="text-xs text-[#A3A3AD]"
              >
                Préparez un nouvel univers en toute sécurité ou ouvrez un univers existant.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Fermer la fenêtre Nouveau projet"
                className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-md border border-[#7A7A7A] bg-[#24242A] text-[#F2F2F2] hover:bg-[#2C2C34] md:h-8 md:w-8 md:min-h-0 md:min-w-0"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </Dialog.Close>
          </div>

          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Choix d'ouverture du projet">
            <button
              type="button"
              aria-pressed={tab === "create"}
              onClick={() => {
                setTab("create");
                setErrorText(null);
              }}
              className={`min-h-[44px] min-w-[44px] rounded-lg border px-3 py-2 text-xs font-bold transition-colors md:h-9 md:min-h-0 ${
                tab === "create"
                  ? "border-[#F59E0B] bg-[#F59E0B] text-[#121212]"
                  : "border-[#7A7A7A] bg-[#121212] text-[#F2F2F2] hover:bg-[#24242A]"
              }`}
            >
              Créer un nouvel univers
            </button>
            <button
              type="button"
              aria-pressed={tab === "link"}
              onClick={() => {
                setTab("link");
                setErrorText(null);
              }}
              className={`min-h-[44px] min-w-[44px] rounded-lg border px-3 py-2 text-xs font-bold transition-colors md:h-9 md:min-h-0 ${
                tab === "link"
                  ? "border-[#F59E0B] bg-[#F59E0B] text-[#121212]"
                  : "border-[#7A7A7A] bg-[#121212] text-[#F2F2F2] hover:bg-[#24242A]"
              }`}
            >
              Relier un univers existant
            </button>
          </div>

          {tab === "create" ? (
            <form onSubmit={(e) => void handleCreateSubmit(e)} className="flex flex-col gap-3.5">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="new-project-name" className="text-xs font-semibold text-[#A3A3AD]">
                  Nom du projet
                </label>
                <input
                  id="new-project-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex. Les Ombres du Port"
                  className="min-h-[44px] w-full rounded-md border border-[#7A7A7A] bg-[#121212] px-3 text-sm text-[#F2F2F2] md:h-9 md:min-h-0"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold text-[#A3A3AD]">Type de projet</span>
                  <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Type de série ou unitaire">
                    <button
                      type="button"
                      aria-pressed={mode === "serie"}
                      onClick={() => setMode("serie")}
                      className={`min-h-[44px] rounded-md border px-2.5 text-xs font-bold md:h-9 md:min-h-0 ${
                        mode === "serie"
                          ? "border-[#38BDF8] bg-[#38BDF8] text-[#121212]"
                          : "border-[#7A7A7A] bg-[#121212] text-[#F2F2F2]"
                      }`}
                    >
                      Série
                    </button>
                    <button
                      type="button"
                      aria-pressed={mode === "unitaire"}
                      onClick={() => setMode("unitaire")}
                      className={`min-h-[44px] rounded-md border px-2.5 text-xs font-bold md:h-9 md:min-h-0 ${
                        mode === "unitaire"
                          ? "border-[#38BDF8] bg-[#38BDF8] text-[#121212]"
                          : "border-[#7A7A7A] bg-[#121212] text-[#F2F2F2]"
                      }`}
                    >
                      Film unitaire
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold text-[#A3A3AD]">Format vidéo par défaut</span>
                  <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Format vidéo par défaut">
                    <button
                      type="button"
                      aria-pressed={ratio === "9:16"}
                      onClick={() => setRatio("9:16")}
                      className={`min-h-[44px] rounded-md border px-2.5 text-xs font-bold md:h-9 md:min-h-0 ${
                        ratio === "9:16"
                          ? "border-[#F59E0B] bg-[#F59E0B] text-[#121212]"
                          : "border-[#7A7A7A] bg-[#121212] text-[#F2F2F2]"
                      }`}
                    >
                      9:16 Vertical
                    </button>
                    <button
                      type="button"
                      aria-pressed={ratio === "16:9"}
                      onClick={() => setRatio("16:9")}
                      className={`min-h-[44px] rounded-md border px-2.5 text-xs font-bold md:h-9 md:min-h-0 ${
                        ratio === "16:9"
                          ? "border-[#F59E0B] bg-[#F59E0B] text-[#121212]"
                          : "border-[#7A7A7A] bg-[#121212] text-[#F2F2F2]"
                      }`}
                    >
                      16:9 Paysage
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="new-project-synopsis" className="text-xs font-semibold text-[#A3A3AD]">
                  Synopsis initial (optionnel)
                </label>
                <textarea
                  id="new-project-synopsis"
                  rows={3}
                  value={synopsis}
                  onChange={(e) => setSynopsis(e.target.value)}
                  placeholder="Décrivez en quelques lignes l'atmosphère, le lieu et le point de départ..."
                  className="w-full rounded-md border border-[#7A7A7A] bg-[#121212] p-2.5 text-xs text-[#F2F2F2]"
                />
              </div>

              <p className="rounded-lg border border-[#2C2C34] bg-[#121212] p-3 text-xs text-[#A3A3AD]">
                Le projet s'ouvrira au statut <strong className="text-[#F2F2F2]">En préparation</strong> dans
                l'atelier Histoire pour affiner son synopsis, son style visuel et ses images de test avant la production.
              </p>

              {errorText && (
                <p role="alert" className="text-xs font-semibold text-[#FB7185]">
                  {errorText}
                </p>
              )}

              <div className="flex flex-wrap justify-end gap-2 pt-1">
                <Dialog.Close asChild>
                  <button
                    type="button"
                    className="inline-flex min-h-[44px] min-w-[44px] items-center rounded-md border border-[#7A7A7A] bg-[#24242A] px-3 text-xs font-semibold text-[#F2F2F2] hover:bg-[#2C2C34] md:h-9 md:min-h-0 md:min-w-0"
                  >
                    Annuler
                  </button>
                </Dialog.Close>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md bg-[#F59E0B] px-4 text-xs font-bold text-[#121212] hover:bg-[#FBBF24] disabled:opacity-50 md:h-9 md:min-h-0 md:min-w-0"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{submitting ? "Création..." : "Créer et préparer l'univers"}</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="flex flex-col gap-3">
              <div className="rounded-lg border border-[#2C2C34] bg-[#121212] p-3.5 text-xs text-[#A3A3AD]">
                <p className="font-semibold text-[#F2F2F2]">
                  Relier une Bible déjà construite sans rien ressaisir
                </p>
                <p className="mt-1">
                  Les personnages, décors, règles et l'identité visuelle d'un univers du registre sont
                  chargés directement en lecture seule dans l'atelier Histoire.
                </p>
              </div>

              {officialUniverses.length === 0 ? (
                <p className="text-xs text-[#949494]">
                  Aucun univers officiel n'est encore enregistré sur ce poste.
                </p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {officialUniverses.map((u) => (
                    <li
                      key={u.project_id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#2C2C34] bg-[#121212] p-3"
                    >
                      <div className="flex items-center gap-2.5">
                        <BookOpen className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
                        <div>
                          <p className="text-xs font-bold text-[#F2F2F2]">{u.display_name}</p>
                          <p className="text-[11px] text-[#949494]">
                            Format {u.default_ratio} · {u.archived ? "Archivé" : u.status}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          selectProject(u.project_id);
                          onOpenChange(false);
                          void navigate("/histoire");
                        }}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center rounded-md bg-[#F59E0B] px-3 text-xs font-bold text-[#121212] hover:bg-[#FBBF24] md:h-8 md:min-h-0 md:min-w-0"
                      >
                        Ouvrir cet univers
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <p className="text-[11px] text-[#949494]">
                Pour déclarer un nouvel univers déjà existant sur votre ordinateur, demandez à votre assistant
                Antigravity d'initialiser le projet dans le registre du studio.
              </p>
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

interface NewEpisodeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function NewEpisodeDialog({ open, onOpenChange }: NewEpisodeDialogProps) {
  const navigate = useNavigate();
  const { selectedProject, episodes, createNewEpisode } = useStudioStore();

  const [activeTab, setActiveTab] = useState<"blank" | "import">("blank");
  const [title, setTitle] = useState("");
  const [customId, setCustomId] = useState("");
  const [initialText, setInitialText] = useState("");
  const [defaultFabricationMode, setDefaultFabricationMode] =
    useState<DefaultFabricationMode | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorState, setErrorState] = useState<{ isConflict: boolean; message: string } | null>(
    null,
  );

  const projectRatio = selectedProject?.default_ratio ?? "9:16";
  const formatLabel =
    projectRatio === "9:16"
      ? "Vertical 9:16"
      : projectRatio === "16:9"
        ? "Paysage 16:9"
        : projectRatio;

  useEffect(() => {
    if (open) {
      const nextNum = episodes.length + 1;
      setActiveTab("blank");
      setTitle(`Ép. ${nextNum} — Nouvel épisode`);
      setCustomId("");
      setInitialText("");
      setDefaultFabricationMode(null);
      setErrorState(null);
    }
  }, [episodes.length, open]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setErrorState({ isConflict: false, message: "Indiquez un titre pour le nouvel épisode." });
      return;
    }

    setSubmitting(true);
    setErrorState(null);
    try {
      await createNewEpisode({
        title: trimmed,
        episode_id: customId.trim() || undefined,
        ratio_image: projectRatio,
        initial_text: initialText.trim() || undefined,
        default_fabrication_mode: defaultFabricationMode ?? undefined,
      });
      onOpenChange(false);
      void navigate("/histoire");
    } catch (err) {
      if (err instanceof CompanionHttpError && err.status === 409) {
        setErrorState({
          isConflict: true,
          message: err.message,
        });
      } else {
        setErrorState({
          isConflict: false,
          message:
            err instanceof Error ? err.message : "Impossible de créer ce nouvel épisode.",
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/75" />
        <Dialog.Content
          aria-describedby="new-episode-dialog-desc"
          className="fixed top-1/2 left-1/2 z-50 flex max-h-[90vh] w-[calc(100vw-24px)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col gap-4 overflow-y-auto rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-5 text-[#F2F2F2] shadow-2xl"
        >
          <div className="flex items-start justify-between gap-3 border-b border-[#2C2C34] pb-3">
            <div>
              <Dialog.Title className="text-base font-bold text-[#F2F2F2]">
                Nouvel épisode
              </Dialog.Title>
              <Dialog.Description
                id="new-episode-dialog-desc"
                className="text-xs text-[#A3A3AD]"
              >
                {selectedProject
                  ? `Projet « ${selectedProject.display_name} » · prêt pour l'écriture et le découpage.`
                  : "Créez un nouvel épisode dans le projet actif."}
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Fermer la fenêtre Nouvel épisode"
                className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-md border border-[#7A7A7A] bg-[#24242A] text-[#F2F2F2] hover:bg-[#2C2C34] md:h-8 md:w-8 md:min-h-0 md:min-w-0"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </Dialog.Close>
          </div>

          <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="Mode de création de l'épisode">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "blank"}
              onClick={() => {
                setActiveTab("blank");
                setErrorState(null);
              }}
              className={`min-h-[44px] min-w-[44px] rounded-lg border px-3 py-2 text-xs font-bold transition-colors md:h-9 md:min-h-0 ${
                activeTab === "blank"
                  ? "border-[#F59E0B] bg-[#F59E0B] text-[#121212]"
                  : "border-[#7A7A7A] bg-[#121212] text-[#F2F2F2] hover:bg-[#24242A]"
              }`}
            >
              Créer un épisode vierge
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "import"}
              onClick={() => {
                setActiveTab("import");
                setErrorState(null);
              }}
              className={`min-h-[44px] min-w-[44px] rounded-lg border px-3 py-2 text-xs font-bold transition-colors md:h-9 md:min-h-0 ${
                activeTab === "import"
                  ? "border-[#F59E0B] bg-[#F59E0B] text-[#121212]"
                  : "border-[#7A7A7A] bg-[#121212] text-[#F2F2F2] hover:bg-[#24242A]"
              }`}
            >
              Importer un épisode
            </button>
          </div>

          {activeTab === "import" ? (
            <EpisodeImportTab
              onImported={() => {
                onOpenChange(false);
                void navigate("/histoire");
              }}
              onCancel={() => onOpenChange(false)}
            />
          ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-3.5">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="new-ep-title" className="text-xs font-semibold text-[#A3A3AD]">
                Titre de l'épisode
              </label>
              <input
                id="new-ep-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex. Ép. 3 — La Cloche Engloutie"
                className="min-h-[44px] w-full rounded-md border border-[#7A7A7A] bg-[#121212] px-3 text-sm text-[#F2F2F2] md:h-9 md:min-h-0"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="new-ep-format" className="text-xs font-semibold text-[#A3A3AD]">
                  Format du projet (verrouillé)
                </label>
                <input
                  id="new-ep-format"
                  type="text"
                  value={formatLabel}
                  readOnly
                  aria-readonly="true"
                  aria-describedby="new-ep-format-note"
                  className="min-h-[44px] w-full cursor-not-allowed rounded-md border border-[#2C2C34] bg-[#0B0B0D] px-3 text-xs font-semibold text-[#A3A3AD] md:h-9 md:min-h-0"
                />
                <p id="new-ep-format-note" className="text-[11px] text-[#949494]">
                  Hérité du projet (non modifiable par épisode).
                </p>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="new-ep-custom-id" className="text-xs font-semibold text-[#A3A3AD]">
                  Identifiant dossier (optionnel)
                </label>
                <input
                  id="new-ep-custom-id"
                  type="text"
                  value={customId}
                  onChange={(e) => setCustomId(e.target.value)}
                  placeholder="Généré automatiquement"
                  className="min-h-[44px] w-full rounded-md border border-[#7A7A7A] bg-[#121212] px-3 text-xs text-[#F2F2F2] md:h-9 md:min-h-0"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="new-ep-fabrication-mode"
                className="text-xs font-semibold text-[#A3A3AD]"
              >
                Mode de fabrication par défaut
              </label>
              <select
                id="new-ep-fabrication-mode"
                value={defaultFabricationMode ?? "__inherit__"}
                onChange={(e) => {
                  const val = e.target.value;
                  setDefaultFabricationMode(
                    val === "__inherit__" ? null : (val as DefaultFabricationMode),
                  );
                }}
                className="min-h-[44px] w-full rounded-md border border-[#7A7A7A] bg-[#121212] px-2.5 text-xs text-[#F2F2F2] md:h-9 md:min-h-0"
              >
                <option value="__inherit__">
                  Hériter du projet (
                  {selectedProject?.default_fabrication_mode === "KEN_BURNS_2D"
                    ? "Image animée (Ken Burns)"
                    : selectedProject?.default_fabrication_mode === "SCENE_COMPLETE_IA"
                      ? "Scène complète (IA native)"
                      : "Animation Google Flow"}
                  )
                </option>
                <option value="ANIMATION_FLOW">Animation Google Flow</option>
                <option value="KEN_BURNS_2D">Image animée (Ken Burns)</option>
                <option value="SCENE_COMPLETE_IA">Scène complète (IA native)</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="new-ep-text" className="text-xs font-semibold text-[#A3A3AD]">
                Texte de départ ou synopsis (optionnel)
              </label>
              <textarea
                id="new-ep-text"
                rows={3}
                value={initialText}
                onChange={(e) => setInitialText(e.target.value)}
                placeholder="Collez ici un début de récit ou laissez vide pour le rédiger ensuite..."
                className="w-full rounded-md border border-[#7A7A7A] bg-[#121212] p-2.5 text-xs text-[#F2F2F2]"
              />
            </div>

            {errorState && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-[#FB7185] bg-[#24171B] p-3 text-xs text-[#F2F2F2]"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FB7185]" aria-hidden="true" />
                <div>
                  <p className="font-bold">
                    {errorState.isConflict
                      ? "Un autre épisode occupe déjà ce projet"
                      : "Création impossible"}
                  </p>
                  <p className="mt-1 text-[#A3A3AD]">{errorState.message}</p>
                  {errorState.isConflict && (
                    <p className="mt-1.5 text-[#F59E0B]">
                      Action recommandée : clôturez l'épisode en cours dans Film final (ou vérifiez
                      l'épisode actif dans le sélecteur) avant de démarrer un nouvel épisode.
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-2 pt-1">
              <Dialog.Close asChild>
                <button
                  type="button"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center rounded-md border border-[#7A7A7A] bg-[#24242A] px-3 text-xs font-semibold text-[#F2F2F2] hover:bg-[#2C2C34] md:h-9 md:min-h-0 md:min-w-0"
                >
                  Annuler
                </button>
              </Dialog.Close>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md bg-[#F59E0B] px-4 text-xs font-bold text-[#121212] hover:bg-[#FBBF24] disabled:opacity-50 md:h-9 md:min-h-0 md:min-w-0"
              >
                <Film className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{submitting ? "Création..." : "Créer cet épisode"}</span>
              </button>
            </div>
          </form>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
