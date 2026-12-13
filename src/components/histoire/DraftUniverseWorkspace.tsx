import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Loader2,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { CompanionProject, DraftUniverse } from "../../contracts/companionSchemas";
import { useStudioStore } from "../../hooks/useStudioStore";
import { resolveDraftMediaUrl } from "../../lib/companionClient";
import { MediaImagePreview } from "../MediaPreview";
import {
  UNIVERSE_STYLES,
  composeVisualStyle,
  computeUniverseImpact,
  createStyleSwatchSvg,
  parseVisualStyle,
} from "./universeStyles";

interface DraftUniverseWorkspaceProps {
  project: CompanionProject;
  draft: DraftUniverse | null;
  readOnly: boolean;
}

export function DraftUniverseWorkspace({
  project,
  draft,
  readOnly,
}: DraftUniverseWorkspaceProps) {
  const {
    saveDraftProject,
    removeDraftProject,
    generateMoodboardForDraft,
    selectDraftMoodboardIndex,
    validateDraftForProduction,
  } = useStudioStore();

  const slug = draft?.slug ?? (project.is_draft ? project.slug : project.project_id);
  const initialStyle = useMemo(
    () => parseVisualStyle(draft?.visual_style ?? ""),
    [draft?.visual_style],
  );

  const [synopsis, setSynopsis] = useState(draft?.synopsis ?? "");
  const [rulesText, setRulesText] = useState((draft?.rules ?? []).join("\n"));
  const [styleId, setStyleId] = useState(initialStyle.styleId);
  const [customStyle, setCustomStyle] = useState(initialStyle.customStyle);
  const [isSaving, setSaving] = useState(false);
  const [isGenerating, setGenerating] = useState(false);
  const [isValidating, setValidating] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "error"; text: string } | null>(
    null,
  );

  useEffect(() => {
    setSynopsis(draft?.synopsis ?? "");
    setRulesText((draft?.rules ?? []).join("\n"));
    const parsed = parseVisualStyle(draft?.visual_style ?? "");
    setStyleId(parsed.styleId);
    setCustomStyle(parsed.customStyle);
    setConfirmDelete(false);
    setFeedback(null);
  }, [draft?.slug, draft?.updated_at]);

  const liveImpact = useMemo(
    () => computeUniverseImpact(synopsis, rulesText, styleId, customStyle),
    [customStyle, rulesText, styleId, synopsis],
  );

  const versions = draft?.moodboard.versions ?? [];
  const totalVersions = draft?.moodboard.total_versions ?? versions.length;
  const activeIndex = draft?.moodboard.active_index ?? 0;
  const activeEntry = versions[activeIndex] ?? versions[0] ?? null;
  const previewUrl = resolveDraftMediaUrl(
    activeEntry?.media_url ?? draft?.moodboard.active_media_url ?? null,
  );

  const buildPatch = () => ({
    synopsis: synopsis.trim(),
    rules: rulesText
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean),
    visual_style: composeVisualStyle(styleId, customStyle),
  });

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      await saveDraftProject(slug, buildPatch());
      setFeedback({ kind: "ok", text: "Enregistré dans le brouillon de l'univers." });
    } catch (err) {
      setFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "Impossible d'enregistrer ce brouillon.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateMoodboard = async () => {
    setGenerating(true);
    setFeedback(null);
    try {
      await saveDraftProject(slug, buildPatch());
      await generateMoodboardForDraft(slug);
      setFeedback({ kind: "ok", text: "Nouvel essai visuel ajouté au moodboard." });
    } catch (err) {
      setFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "Impossible de générer cet essai visuel.",
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleStepMoodboard = async (delta: number) => {
    if (totalVersions <= 1) {
      return;
    }
    const nextIdx = (activeIndex + delta + totalVersions) % totalVersions;
    try {
      await selectDraftMoodboardIndex(slug, nextIdx);
    } catch (err) {
      setFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "Impossible de changer d'essai visuel.",
      });
    }
  };

  const handleValidate = async () => {
    setValidating(true);
    setFeedback(null);
    try {
      await saveDraftProject(slug, buildPatch());
      await validateDraftForProduction(slug);
    } catch (err) {
      setFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "Impossible de valider cet univers.",
      });
    } finally {
      setValidating(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    setFeedback(null);
    try {
      await removeDraftProject(slug);
    } catch (err) {
      setFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "Impossible de supprimer ce brouillon.",
      });
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-6xl flex-col gap-5 p-4 pb-20 md:p-6">
      <section className="rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex h-6 items-center rounded-full bg-[#F59E0B] px-3 text-xs font-bold text-[#121212]">
              En préparation
            </span>
            <p className="mt-2 text-xs text-[#949494]">
              {project.display_name} · Format {project.default_ratio}
            </p>
            <h1 className="mt-1 text-xl font-bold text-[#F2F2F2]">
              Préparer l'univers « {project.display_name} »
            </h1>
            <p className="mt-1 text-xs text-[#A3A3AD]">
              Affinez le synopsis, les règles et l'ambiance visuelle avec des images de test avant
              de lancer la production de l'épisode 1.
            </p>
          </div>
        </div>
      </section>

      <section
        aria-label="Synopsis fondateur et règles de l'univers"
        className="rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-5"
      >
        <h2 className="text-base font-bold text-[#F2F2F2]">
          1. Synopsis fondateur &amp; Règles de l'univers
        </h2>

        <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="draft-synopsis-input" className="text-xs font-semibold text-[#A3A3AD]">
                Synopsis fondateur
              </label>
              <textarea
                id="draft-synopsis-input"
                rows={4}
                readOnly={readOnly}
                value={synopsis}
                onChange={(e) => setSynopsis(e.target.value)}
                placeholder="Décrivez le monde, les personnages clés et ce qui lance la série..."
                className="w-full rounded-lg border border-[#7A7A7A] bg-[#121212] p-3 text-sm text-[#F2F2F2]"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="draft-rules-input" className="text-xs font-semibold text-[#A3A3AD]">
                Règles fondatrices (une règle par ligne)
              </label>
              <textarea
                id="draft-rules-input"
                rows={4}
                readOnly={readOnly}
                value={rulesText}
                onChange={(e) => setRulesText(e.target.value)}
                placeholder="Ex. Aucune traversée pendant la brume..."
                className="w-full rounded-lg border border-[#7A7A7A] bg-[#121212] p-3 text-sm text-[#F2F2F2]"
              />
            </div>
          </div>

          <aside
            aria-label="Impact concret sur vos futures vidéos"
            className="flex flex-col gap-3 rounded-xl border border-[#38BDF8]/40 bg-[#121212] p-4"
          >
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#38BDF8]">
                Impact concret sur vos futures vidéos
              </h3>
            </div>

            <div className="flex flex-col gap-2.5 text-xs">
              <div>
                <p className="font-bold text-[#F2F2F2]">Ton &amp; ambiance</p>
                <p className="mt-0.5 text-[#A3A3AD]">{liveImpact.toneText}</p>
              </div>
              <div>
                <p className="font-bold text-[#F2F2F2]">
                  Règles impératives appliquées aux scripts et images
                </p>
                <p className="mt-0.5 text-[#A3A3AD]">{liveImpact.rulesSummary}</p>
              </div>
              <div>
                <p className="font-bold text-[#F2F2F2]">Éléments visuels mis en avant</p>
                <p className="mt-0.5 text-[#A3A3AD]">{liveImpact.visualsText}</p>
              </div>
            </div>
          </aside>
        </div>
      </section>

      <section
        aria-label="Ambiance visuelle des vidéos"
        className="rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-5"
      >
        <h2 className="text-base font-bold text-[#F2F2F2]">
          2. Ambiance visuelle des vidéos
        </h2>
        <p className="mt-1 text-xs text-[#A3A3AD]">
          Choisissez parmi les 6 styles visuels ou ajoutez votre précision libre.
        </p>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {UNIVERSE_STYLES.map((preset) => {
            const isSelected = styleId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                disabled={readOnly}
                aria-pressed={isSelected}
                onClick={() => setStyleId(preset.id)}
                className={`flex flex-col items-start gap-2 rounded-lg border p-3 text-left transition-colors disabled:opacity-75 ${
                  isSelected
                    ? "border-[#F59E0B] bg-[#24242A]"
                    : "border-[#2C2C34] bg-[#121212] hover:border-[#7A7A7A]"
                }`}
              >
                <img
                  src={createStyleSwatchSvg(preset)}
                  alt=""
                  aria-hidden="true"
                  className="h-12 w-full rounded object-cover"
                />
                <span className="text-xs font-bold text-[#F2F2F2]">{preset.label}</span>
                <span className="text-[11px] text-[#949494]">{preset.sub}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-col gap-1.5">
          <label htmlFor="draft-custom-style" className="text-xs font-semibold text-[#A3A3AD]">
            Précision libre sur le style ou les couleurs (optionnel)
          </label>
          <input
            id="draft-custom-style"
            type="text"
            readOnly={readOnly}
            value={customStyle}
            onChange={(e) => setCustomStyle(e.target.value)}
            placeholder="Ex. Laiton chaud, ombres bleutées, textures peintes à la main..."
            className="min-h-[44px] w-full rounded-md border border-[#7A7A7A] bg-[#121212] px-3 text-xs text-[#F2F2F2] md:h-9 md:min-h-0"
          />
        </div>
      </section>

      <section
        aria-label="Moodboard de l'univers"
        aria-busy={isGenerating}
        className="rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#F2F2F2]">
              3. Moodboard (essais visuels)
            </h2>
            <p className="mt-1 text-xs text-[#A3A3AD]">
              Testez plusieurs combinaisons de synopsis, règles et style jusqu'à pleine satisfaction.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#2C2C34] bg-[#121212] p-1">
              <button
                type="button"
                aria-label="Essai précédent"
                disabled={totalVersions <= 1 || readOnly}
                onClick={() => void handleStepMoodboard(-1)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-[#7A7A7A] bg-[#24242A] text-[#F2F2F2] hover:bg-[#2C2C34] disabled:opacity-40 md:h-8 md:w-8 md:min-h-0 md:min-w-0"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="min-w-[88px] text-center text-xs font-bold tabular-nums text-[#F2F2F2]">
                {totalVersions > 0 ? `Essai ${activeIndex + 1} / ${totalVersions}` : "Essai 0 / 0"}
              </span>
              <button
                type="button"
                aria-label="Essai suivant"
                disabled={totalVersions <= 1 || readOnly}
                onClick={() => void handleStepMoodboard(1)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-[#7A7A7A] bg-[#24242A] text-[#F2F2F2] hover:bg-[#2C2C34] disabled:opacity-40 md:h-8 md:w-8 md:min-h-0 md:min-w-0"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {!readOnly && (
              <button
                type="button"
                disabled={isGenerating}
                onClick={() => void handleGenerateMoodboard()}
                className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md border border-[#7A7A7A] bg-[#24242A] px-3 text-xs font-bold text-[#F2F2F2] hover:border-[#F59E0B] hover:bg-[#2C2C34] disabled:opacity-50 md:h-9 md:min-h-0 md:min-w-0"
              >
                {isGenerating ? (
                  <Loader2 className="h-4 w-4 animate-spin text-[#F59E0B]" aria-hidden="true" />
                ) : (
                  <ImagePlus className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
                )}
                <span>{isGenerating ? "Génération en cours…" : "Générer un essai visuel"}</span>
              </button>
            )}
          </div>
        </div>

        <div className="mt-4 max-w-xl">
          {totalVersions === 0 ? (
            <div className="rounded-lg border border-dashed border-[#2C2C34] bg-[#121212] p-6 text-center text-xs text-[#949494]">
              Aucun essai visuel généré pour le moment. Lancez « Générer un essai visuel » pour voir
              l'ambiance prendre forme.
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <MediaImagePreview
                src={previewUrl}
                alt={`Moodboard de ${project.display_name} (${activeEntry?.label ?? "Essai"})`}
                aspectRatio={project.default_ratio === "16:9" ? "16 / 9" : "9 / 16"}
                fallbackTitle={activeEntry?.label ?? "Moodboard"}
              />
              {activeEntry && (
                <p className="text-xs text-[#A3A3AD]">
                  {activeEntry.label} · {composeVisualStyle(styleId, customStyle)}
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      {!readOnly && (
        <section className="flex flex-col gap-3 rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => void handleSave()}
                className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md border border-[#7A7A7A] bg-[#24242A] px-3 text-xs font-bold text-[#F2F2F2] hover:bg-[#2C2C34] disabled:opacity-50 md:h-9 md:min-h-0 md:min-w-0"
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                <span>{isSaving ? "Enregistrement..." : "Enregistrer le brouillon"}</span>
              </button>

              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md border border-[#FB7185] bg-[#121212] px-3 text-xs font-semibold text-[#FB7185] hover:bg-[#24242A] md:h-9 md:min-h-0 md:min-w-0"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  <span>Supprimer ce brouillon</span>
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#FB7185] bg-[#24171B] px-3 py-1.5">
                  <span className="text-xs text-[#F2F2F2]">
                    Confirmer la suppression (isolée dans le dossier des brouillons) ?
                  </span>
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={() => void handleDelete()}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center rounded-md bg-[#FB7185] px-2.5 text-xs font-bold text-[#121212] md:h-7 md:min-h-0 md:min-w-0"
                  >
                    {isDeleting ? "Suppression..." : "Oui, supprimer"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center rounded-md border border-[#7A7A7A] bg-[#24242A] px-2.5 text-xs font-semibold text-[#F2F2F2] md:h-7 md:min-h-0 md:min-w-0"
                  >
                    Annuler
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={isValidating}
              onClick={() => void handleValidate()}
              className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md bg-[#F59E0B] px-4 text-xs font-bold text-[#121212] hover:bg-[#FBBF24] disabled:opacity-50 md:h-10 md:min-h-0 md:min-w-0"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>
                {isValidating ? "Validation..." : "Valider cet univers pour la production"}
              </span>
            </button>
          </div>

          {feedback && (
            <p
              role={feedback.kind === "error" ? "alert" : "status"}
              className={`text-xs font-semibold ${
                feedback.kind === "error" ? "text-[#FB7185]" : "text-[#34D399]"
              }`}
            >
              {feedback.text}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
