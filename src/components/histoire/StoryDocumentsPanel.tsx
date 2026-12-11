import * as Dialog from "@radix-ui/react-dialog";
import * as Tabs from "@radix-ui/react-tabs";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  FileInput,
  FileText,
  Languages,
  Lock,
  Save,
  Sparkles,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useStudioStore } from "../../hooks/useStudioStore";

interface StoryDocumentsPanelProps {
  readOnly: boolean;
}

const CREATIVE_TABS = [
  { key: "brief_technique", label: "Brief technique", filename: "brief_technique.md" },
  { key: "lore_extrait", label: "Repères d'univers", filename: "lore_extrait.md" },
  { key: "script_narratif", label: "Récit & dialogues", filename: "script_narratif.md" },
  {
    key: "prompts_flow_music",
    label: "Intentions visuelles & musique",
    filename: "prompts_flow_music.md",
  },
] as const;

const READONLY_GENERATED_LABELS: Record<string, { label: string; docKey: string }> = {
  "BATCH_GENERATION_FLOW.md": { label: "Préparation des plans", docKey: "batch_generation_flow" },
  "QC_REPORT.md": { label: "Vérification finale", docKey: "qc_report" },
  "ADR_PLAN_DE_REVUE.md": { label: "Plan de revue des voix", docKey: "adr_plan_de_revue" },
  "charte_graphique.md": { label: "Ambiance visuelle générée", docKey: "charte_graphique" },
};

function copyToClipboard(text: string): void {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    void navigator.clipboard.writeText(text).catch(() => {});
  }
}

export function StoryDocumentsPanel({ readOnly }: StoryDocumentsPanelProps) {
  const {
    selectedProject,
    episodeDetail,
    atelierExports,
    episodeStory,
    importFromAtelier,
    saveStoryDocument,
    translateFrToEn,
  } = useStudioStore();

  const [activeTab, setActiveTab] = useState<string>("script_narratif");
  const [draftTexts, setDraftTexts] = useState<Record<string, string>>({});
  const [savedFlag, setSavedFlag] = useState<string | null>(null);
  const [isSavingDoc, setSavingDoc] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);

  const [pendingImportPath, setPendingImportPath] = useState<string | null>(null);
  const [isImporting, setImporting] = useState(false);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);

  const [isRelayModalOpen, setRelayModalOpen] = useState(false);
  const [relayCopied, setRelayCopied] = useState(false);

  const [frInput, setFrInput] = useState("");
  const [frTarget, setFrTarget] = useState<"image" | "video">("image");
  const [enResult, setEnResult] = useState<string | null>(null);
  const [enCopied, setEnCopied] = useState(false);
  const [isTranslating, setTranslating] = useState(false);
  const [translateWarning, setTranslateWarning] = useState<string | null>(null);
  const [translateError, setTranslateError] = useState<string | null>(null);

  useEffect(() => {
    const next: Record<string, string> = {};
    for (const tab of CREATIVE_TABS) {
      next[tab.key] = episodeStory?.documents[tab.key]?.content ?? "";
    }
    setDraftTexts(next);
    setSavedFlag(null);
    setDocError(null);
    setPendingImportPath(null);
    setImportFeedback(null);
  }, [episodeDetail?.episode_id, episodeStory]);

  if (!episodeDetail) {
    return null;
  }

  const currentDocContent = draftTexts[activeTab] ?? "";
  const persistedDocContent = episodeStory?.documents[activeTab]?.content ?? "";
  const isDirty = currentDocContent !== persistedDocContent;

  const handleSaveDoc = async () => {
    setSavingDoc(true);
    setDocError(null);
    setSavedFlag(null);
    try {
      await saveStoryDocument(activeTab, currentDocContent);
      setSavedFlag(activeTab);
    } catch (err) {
      setDocError(
        err instanceof Error ? err.message : "Impossible d'enregistrer ce document.",
      );
    } finally {
      setSavingDoc(false);
    }
  };

  const executeImport = async (relPath: string) => {
    setImporting(true);
    setImportFeedback(null);
    setDocError(null);
    try {
      await importFromAtelier(relPath);
      setPendingImportPath(null);
      setActiveTab("script_narratif");
      setImportFeedback("Texte importé dans le récit de l'épisode (version précédente sauvegardée).");
    } catch (err) {
      setDocError(
        err instanceof Error ? err.message : "Impossible d'importer ce texte de l'Atelier.",
      );
    } finally {
      setImporting(false);
    }
  };

  const handleRequestImport = (relPath: string) => {
    const existingScript = (draftTexts.script_narratif ?? "").trim();
    if (existingScript.length > 0) {
      setPendingImportPath(relPath);
      return;
    }
    void executeImport(relPath);
  };

  const handleTranslate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!frInput.trim()) {
      return;
    }
    setTranslating(true);
    setTranslateWarning(null);
    setTranslateError(null);
    setEnCopied(false);
    try {
      const res = await translateFrToEn(frInput.trim(), "", frTarget);
      setEnResult(res.prompt_en);
      if (res.used_fallback) {
        setTranslateWarning(
          res.warning?.trim() || "Traduction IA indisponible — texte de secours utilisé",
        );
      }
    } catch (err) {
      setTranslateError(
        err instanceof Error ? err.message : "Impossible de traduire cette consigne visuelle.",
      );
    } finally {
      setTranslating(false);
    }
  };

  const relayPrompt = `Prépare le découpage complet de l'épisode « ${episodeDetail.title} » du projet « ${selectedProject?.display_name ?? episodeDetail.project_id} » (format ${episodeDetail.ratio_image}) à partir du récit de travail et de la mémoire de l'univers : scènes avec atmosphère, clips calibrés, descriptions visuelles, dialogues, émotions vocales et ambiances sonores.`;

  return (
    <div className="flex flex-col gap-5">
      {atelierExports && atelierExports.available && atelierExports.files.length > 0 && (
        <section
          aria-label="Import depuis l'Atelier"
          className="rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileInput className="h-5 w-5 text-[#34D399]" aria-hidden="true" />
              <div>
                <h2 className="text-base font-bold text-[#F2F2F2]">
                  Import depuis l'Atelier ({atelierExports.files.length})
                </h2>
                <p className="text-xs text-[#A3A3AD]">
                  Textes détectés dans votre dossier d'exports d'écriture, prêts à alimenter le récit.
                </p>
              </div>
            </div>
            <span className="rounded-full bg-[#34D399] px-2.5 py-0.5 text-[11px] font-bold text-[#121212]">
              Nouveaux textes disponibles
            </span>
          </div>

          <ul className="mt-4 flex flex-col gap-2.5">
            {atelierExports.files.map((file) => (
              <li
                key={file.rel_path}
                className="flex flex-col gap-2 rounded-lg border border-[#2C2C34] bg-[#121212] p-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-[#F2F2F2]">{file.filename}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-[#A3A3AD]">{file.preview}</p>
                </div>

                {!readOnly && (
                  <button
                    type="button"
                    disabled={isImporting}
                    onClick={() => handleRequestImport(file.rel_path)}
                    className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center gap-1.5 rounded-md border border-[#7A7A7A] bg-[#24242A] px-3 text-xs font-bold text-[#F2F2F2] hover:border-[#F59E0B] hover:bg-[#2C2C34] disabled:opacity-50 md:h-8 md:min-h-0 md:min-w-0"
                  >
                    <span>Utiliser ce texte pour l'épisode</span>
                  </button>
                )}
              </li>
            ))}
          </ul>

          {pendingImportPath && !readOnly && (
            <div
              role="alert"
              className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#F59E0B] bg-[#241E12] p-3 text-xs"
            >
              <span className="text-[#F2F2F2]">
                Un récit existe déjà pour cet épisode. Confirmer le remplacement ? L'ancien texte
                sera conservé dans l'historique des versions.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isImporting}
                  onClick={() => void executeImport(pendingImportPath)}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center rounded-md bg-[#F59E0B] px-3 text-xs font-bold text-[#121212] md:h-8 md:min-h-0 md:min-w-0"
                >
                  {isImporting ? "Import..." : "Confirmer l'import"}
                </button>
                <button
                  type="button"
                  onClick={() => setPendingImportPath(null)}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center rounded-md border border-[#7A7A7A] bg-[#24242A] px-3 text-xs font-semibold text-[#F2F2F2] md:h-8 md:min-h-0 md:min-w-0"
                >
                  Annuler
                </button>
              </div>
            </div>
          )}

          {importFeedback && (
            <p role="status" className="mt-2 text-xs font-semibold text-[#34D399]">
              {importFeedback}
            </p>
          )}
        </section>
      )}

      <section
        aria-label="Documents de l'épisode"
        className="rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2C2C34] pb-3">
          <div className="flex items-center gap-2.5">
            <FileText className="h-5 w-5 text-[#38BDF8]" aria-hidden="true" />
            <div>
              <h2 className="text-base font-bold text-[#F2F2F2]">
                Documents créatifs de l'épisode
              </h2>
              <p className="text-xs text-[#A3A3AD]">
                4 textes modifiables directement avant de lancer le découpage avec votre assistant.
              </p>
            </div>
          </div>

          {!readOnly && savedFlag === activeTab && !isDirty && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#34D399] px-2.5 py-0.5 text-[11px] font-bold text-[#121212]">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Enregistré</span>
            </span>
          )}
        </div>

        <Tabs.Root value={activeTab} onValueChange={setActiveTab} className="mt-4">
          <Tabs.List
            aria-label="Textes créatifs modifiables"
            className="flex flex-wrap gap-1.5 pb-3"
          >
            {CREATIVE_TABS.map((tab) => (
              <Tabs.Trigger
                key={tab.key}
                value={tab.key}
                className="min-h-[44px] min-w-[44px] rounded-md border border-[#2C2C34] bg-[#121212] px-3 text-xs font-semibold text-[#A3A3AD] data-[state=active]:border-[#F59E0B] data-[state=active]:bg-[#F59E0B] data-[state=active]:font-bold data-[state=active]:text-[#121212] md:h-8 md:min-h-0 md:min-w-0"
              >
                {tab.label}
              </Tabs.Trigger>
            ))}
          </Tabs.List>

          {CREATIVE_TABS.map((tab) => (
            <Tabs.Content key={tab.key} value={tab.key} className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2 text-xs text-[#949494]">
                <span>Document : {tab.filename}</span>
                <span>
                  {episodeStory?.documents[tab.key]?.total_versions
                    ? `${episodeStory.documents[tab.key]?.total_versions} version(s) archivée(s)`
                    : "Brouillon initial"}
                </span>
              </div>

              <label htmlFor={`story-editor-${tab.key}`} className="sr-only">
                {tab.label}
              </label>
              <textarea
                id={`story-editor-${tab.key}`}
                rows={8}
                readOnly={readOnly}
                value={draftTexts[tab.key] ?? ""}
                onChange={(e) => {
                  const val = e.target.value;
                  setDraftTexts((prev) => ({ ...prev, [tab.key]: val }));
                  if (savedFlag === tab.key) {
                    setSavedFlag(null);
                  }
                }}
                placeholder={`Rédigez ici le contenu de ${tab.label.toLowerCase()}...`}
                className="w-full rounded-lg border border-[#7A7A7A] bg-[#121212] p-3 text-sm text-[#F2F2F2]"
              />
            </Tabs.Content>
          ))}
        </Tabs.Root>

        {docError && (
          <p role="alert" className="mt-2 text-xs font-semibold text-[#FB7185]">
            {docError}
          </p>
        )}

        {!readOnly && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={isSavingDoc}
              onClick={() => void handleSaveDoc()}
              className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md border border-[#7A7A7A] bg-[#24242A] px-3.5 text-xs font-bold text-[#F2F2F2] hover:border-[#F59E0B] hover:bg-[#2C2C34] disabled:opacity-50 md:h-9 md:min-h-0 md:min-w-0"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>{isSavingDoc ? "Enregistrement..." : "Enregistrer ce texte"}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setRelayCopied(false);
                setRelayModalOpen(true);
              }}
              className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md bg-[#F59E0B] px-4 text-xs font-bold text-[#121212] hover:bg-[#FBBF24] md:h-9 md:min-h-0 md:min-w-0"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>Préparer le découpage avec l'IA</span>
            </button>
          </div>
        )}
      </section>

      {!readOnly && (
        <section
          aria-label="Traduire en consigne visuelle (FR vers EN)"
          className="rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-5"
        >
          <div className="flex items-center gap-2">
            <Languages className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
            <h2 className="text-sm font-bold text-[#F2F2F2]">
              Traduire en consigne visuelle (FR → EN)
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#A3A3AD]">
            Décrivez une scène ou une intention en français pour obtenir une consigne prête pour
            les générateurs d'image ou de vidéo.
          </p>

          <form onSubmit={(e) => void handleTranslate(e)} className="mt-3 flex flex-col gap-2.5">
            <div className="flex flex-col gap-2 sm:flex-row">
              <label htmlFor="fr-en-input" className="sr-only">
                Description visuelle en français
              </label>
              <input
                id="fr-en-input"
                type="text"
                value={frInput}
                onChange={(e) => setFrInput(e.target.value)}
                placeholder="Ex. Un gardien solitaire allume une lanterne sur la plage de galets noirs..."
                className="min-h-[44px] flex-1 rounded-md border border-[#7A7A7A] bg-[#121212] px-3 text-xs text-[#F2F2F2] md:h-9 md:min-h-0"
              />
              <label htmlFor="fr-en-target" className="sr-only">
                Cible visuelle
              </label>
              <select
                id="fr-en-target"
                value={frTarget}
                onChange={(e) => setFrTarget(e.target.value === "video" ? "video" : "image")}
                className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#121212] px-2.5 text-xs text-[#F2F2F2] md:h-9 md:min-h-0"
              >
                <option value="image">Image clé</option>
                <option value="video">Mouvement vidéo</option>
              </select>
              <button
                type="submit"
                disabled={isTranslating || !frInput.trim()}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md bg-[#38BDF8] px-3.5 text-xs font-bold text-[#121212] hover:opacity-90 disabled:opacity-50 md:h-9 md:min-h-0 md:min-w-0"
              >
                {isTranslating ? "Traduction..." : "Traduire en anglais"}
              </button>
            </div>
          </form>

          {translateError && (
            <p role="alert" className="mt-2 text-xs text-[#FB7185]">
              {translateError}
            </p>
          )}

          {translateWarning && (
            <p
              role="status"
              className="mt-2 flex items-center gap-1.5 rounded-md border border-[#F59E0B] bg-[#241E12] px-3 py-2 text-xs font-semibold text-[#F59E0B]"
            >
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{translateWarning}</span>
            </p>
          )}

          {enResult && (
            <div className="mt-3 flex flex-col gap-2 rounded-lg border border-[#2C2C34] bg-[#121212] p-3">
              <p className="text-xs text-[#F2F2F2]">{enResult}</p>
              <div>
                <button
                  type="button"
                  onClick={() => {
                    copyToClipboard(enResult);
                    setEnCopied(true);
                  }}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md border border-[#7A7A7A] bg-[#24242A] px-2.5 text-xs font-semibold text-[#F2F2F2] md:h-7 md:min-h-0 md:min-w-0"
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{enCopied ? "Consigne copiée" : "Copier le résultat"}</span>
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      <Dialog.Root open={isRelayModalOpen} onOpenChange={setRelayModalOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-black/75" />
          <Dialog.Content
            aria-describedby="ai-relay-desc"
            className="fixed top-1/2 left-1/2 z-50 flex w-[calc(100vw-24px)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col gap-4 rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-5 text-[#F2F2F2] shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#2C2C34] pb-3">
              <div>
                <Dialog.Title className="text-base font-bold text-[#F2F2F2]">
                  Préparer le découpage avec l'IA
                </Dialog.Title>
                <Dialog.Description id="ai-relay-desc" className="text-xs text-[#A3A3AD]">
                  Copiez cette consigne prête à l'emploi dans votre assistant Antigravity pour
                  produire les scènes et clips de cet épisode.
                </Dialog.Description>
              </div>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Fermer la consigne IA"
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-md border border-[#7A7A7A] bg-[#24242A] text-[#F2F2F2] md:h-8 md:w-8 md:min-h-0 md:min-w-0"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </Dialog.Close>
            </div>

            <pre className="max-h-56 overflow-y-auto whitespace-pre-wrap rounded-lg border border-[#2C2C34] bg-[#121212] p-3 text-xs text-[#F2F2F2]">
              {relayPrompt}
            </pre>

            <div className="flex flex-wrap justify-end gap-2">
              <Dialog.Close asChild>
                <button
                  type="button"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center rounded-md border border-[#7A7A7A] bg-[#24242A] px-3 text-xs font-semibold text-[#F2F2F2] md:h-9 md:min-h-0 md:min-w-0"
                >
                  Fermer
                </button>
              </Dialog.Close>
              <button
                type="button"
                onClick={() => {
                  copyToClipboard(relayPrompt);
                  setRelayCopied(true);
                }}
                className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md bg-[#F59E0B] px-4 text-xs font-bold text-[#121212] hover:bg-[#FBBF24] md:h-9 md:min-h-0 md:min-w-0"
              >
                <Copy className="h-4 w-4" aria-hidden="true" />
                <span>{relayCopied ? "Consigne copiée" : "Copier la consigne pour Antigravity"}</span>
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}

export function GeneratedReportsAccordion() {
  const { episodeDetail, episodeStory } = useStudioStore();
  const [isOpen, setIsOpen] = useState(false);

  if (!episodeDetail) {
    return null;
  }

  const readonlyArtefacts = episodeStory?.readonly_artefacts ?? [
    "BATCH_GENERATION_FLOW.md",
    "QC_REPORT.md",
    "ADR_PLAN_DE_REVUE.md",
    "charte_graphique.md",
  ];

  return (
    <section
      aria-label="Rapports de suivi générés (consultation)"
      className="rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-4"
    >
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls="generated-reports-panel"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-lg px-1 text-left text-xs font-bold text-[#A3A3AD] hover:text-[#F2F2F2] md:min-h-[38px]"
      >
        <span className="inline-flex items-center gap-2">
          <Lock className="h-4 w-4 shrink-0 text-[#949494]" aria-hidden="true" />
          <span>Rapports de suivi générés (consultation)</span>
        </span>
        {isOpen ? (
          <ChevronDown className="h-4 w-4 shrink-0 text-[#A3A3AD]" aria-hidden="true" />
        ) : (
          <ChevronRight className="h-4 w-4 shrink-0 text-[#A3A3AD]" aria-hidden="true" />
        )}
      </button>

      {isOpen && (
        <div
          id="generated-reports-panel"
          className="mt-3 border-t border-[#2C2C34] pt-3"
        >
          <p className="text-xs text-[#A3A3AD]">
            Fichiers de contrôle produits automatiquement par les outils de montage
            (préparation, contrôle qualité, revue des voix). Verrouillés ici pour éviter
            toute désynchronisation.
          </p>

          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {readonlyArtefacts.map((fname) => {
              const meta = READONLY_GENERATED_LABELS[fname];
              const present = meta ? Boolean(episodeDetail.docs_present[meta.docKey]) : false;
              return (
                <div
                  key={fname}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[#2C2C34] bg-[#121212] px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#F2F2F2]">
                      {meta?.label ?? fname}
                    </p>
                    <p className="truncate text-[11px] text-[#949494]">
                      Lecture seule · {present ? "Présent" : "Non généré"}
                    </p>
                  </div>
                  <Lock className="h-3.5 w-3.5 shrink-0 text-[#949494]" aria-hidden="true" />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
