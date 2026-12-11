import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useStudioStore } from "../../hooks/useStudioStore";
import { resolveCompanionMediaUrl } from "../../lib/companionClient";
import { MediaImagePreview } from "../MediaPreview";

type RefKind = "PERSO" | "DECOR" | "AUTRE";

const REF_KIND_LABEL: Record<RefKind, string> = {
  PERSO: "Personnage",
  DECOR: "Décor",
  AUTRE: "Autre",
};

interface EpisodeReferencesPanelProps {
  readOnly: boolean;
  highlightedRefId?: string | null;
  prefill?: { refType: RefKind; name: string; nonce: number } | null;
}

export function EpisodeReferencesPanel({
  readOnly,
  highlightedRefId = null,
  prefill = null,
}: EpisodeReferencesPanelProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const {
    selectedProject,
    episodeDetail,
    episodeReferences,
    generateReference,
    updateReference,
  } = useStudioStore();

  const [refType, setRefType] = useState<RefKind>("PERSO");
  const [refName, setRefName] = useState("");
  const [descriptionFr, setDescriptionFr] = useState("");
  const [isGenerating, setGenerating] = useState(false);
  const [busyRefId, setBusyRefId] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  useEffect(() => {
    if (!highlightedRefId || !sectionRef.current) {
      return;
    }
    const cards = sectionRef.current.querySelectorAll<HTMLElement>("article[data-ref-id]");
    let targetCard: HTMLElement | null = null;
    for (const card of cards) {
      if (card.dataset.refId === highlightedRefId) {
        targetCard = card;
        break;
      }
    }
    if (targetCard) {
      targetCard.scrollIntoView?.({ behavior: "smooth", block: "center" });
      targetCard.focus?.({ preventScroll: true });
    }
  }, [highlightedRefId]);

  useEffect(() => {
    if (!prefill) {
      return;
    }
    setRefType(prefill.refType);
    setRefName(prefill.name);
    sectionRef.current?.scrollIntoView?.({ behavior: "smooth", block: "start" });
  }, [prefill]);

  if (!episodeDetail) {
    return null;
  }

  const handleCreateReference = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanName = refName.trim();
    if (!cleanName) {
      setErrorText("Indiquez un nom de personnage, de décor ou d'autre élément.");
      return;
    }
    setGenerating(true);
    setErrorText(null);
    try {
      await generateReference({
        ref_type: refType,
        name: cleanName,
        description_fr: descriptionFr.trim() || cleanName,
      });
      setRefName("");
      setDescriptionFr("");
    } catch (err) {
      setErrorText(
        err instanceof Error ? err.message : "Impossible de générer cette référence.",
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleStepVersion = async (refId: string, currentIndex: number, total: number, delta: number) => {
    if (total <= 1) {
      return;
    }
    const nextIndex = (currentIndex + delta + total) % total;
    setBusyRefId(refId);
    setErrorText(null);
    try {
      await updateReference(refId, { active_index: nextIndex });
    } catch (err) {
      setErrorText(
        err instanceof Error ? err.message : "Impossible de changer d'essai visuel.",
      );
    } finally {
      setBusyRefId(null);
    }
  };

  const handleToggleValidate = async (refId: string, currentValidated: boolean) => {
    setBusyRefId(refId);
    setErrorText(null);
    try {
      await updateReference(refId, { validated: !currentValidated });
    } catch (err) {
      setErrorText(
        err instanceof Error ? err.message : "Impossible de valider cette référence.",
      );
    } finally {
      setBusyRefId(null);
    }
  };

  const handleRegenerate = async (refId: string, refKind: RefKind) => {
    setBusyRefId(refId);
    setErrorText(null);
    try {
      await generateReference({
        ref_type: refKind,
        ref_id: refId,
        description_fr: descriptionFr.trim() || undefined,
      });
    } catch (err) {
      setErrorText(
        err instanceof Error ? err.message : "Impossible de créer un nouvel essai.",
      );
    } finally {
      setBusyRefId(null);
    }
  };

  const aspectRatio = episodeDetail.ratio_image === "16:9" ? "16 / 9" : "9 / 16";

  return (
    <section
      ref={sectionRef}
      aria-label="Nouveaux éléments de cet épisode"
      className="rounded-xl border border-[#2C2C34] bg-[#1B1B20] p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2C2C34] pb-3">
        <div>
          <h2 className="text-base font-bold text-[#F2F2F2]">
            Nouveaux éléments de cet épisode (Personnages, Décors &amp; Autres)
          </h2>
          <p className="mt-1 text-xs text-[#A3A3AD]">
            Les cartes « Validée dans la Bible » sont déjà canoniques ; les autres sont créées dans
            l'épisode. Les références validées restent isolées dans l'épisode et seront proposées à la Bible
            officielle lors de la clôture (aucune écriture directe en Bible).
          </p>
        </div>
      </div>

      {!readOnly && (
        <form
          onSubmit={(e) => void handleCreateReference(e)}
          className="mt-4 grid gap-3 rounded-lg border border-[#2C2C34] bg-[#121212] p-4 sm:grid-cols-[160px_200px_minmax(0,1fr)_auto]"
        >
          <div className="flex flex-col gap-1">
            <label htmlFor="new-ref-type" className="text-[11px] font-semibold text-[#A3A3AD]">
              Type d'élément
            </label>
            <select
              id="new-ref-type"
              value={refType === "AUTRE" ? "autre" : refType}
              onChange={(e) =>
                setRefType(
                  e.target.value === "DECOR" ? "DECOR" : e.target.value === "autre" ? "AUTRE" : "PERSO",
                )
              }
              className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2.5 text-xs text-[#F2F2F2] md:h-9 md:min-h-0"
            >
              <option value="PERSO">Personnage</option>
              <option value="DECOR">Décor</option>
              <option value="autre">Autre (objet, animal…)</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="new-ref-name" className="text-[11px] font-semibold text-[#A3A3AD]">
              Nom
            </label>
            <input
              id="new-ref-name"
              type="text"
              value={refName}
              onChange={(e) => setRefName(e.target.value)}
              placeholder="Ex. Gardien du Phare"
              className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-3 text-xs text-[#F2F2F2] md:h-9 md:min-h-0"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="new-ref-desc" className="text-[11px] font-semibold text-[#A3A3AD]">
              Description visuelle (en français)
            </label>
            <input
              id="new-ref-desc"
              type="text"
              value={descriptionFr}
              onChange={(e) => setDescriptionFr(e.target.value)}
              placeholder="Ex. Ciré sombre usé par le sel, lanterne en laiton chaud..."
              className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-3 text-xs text-[#F2F2F2] md:h-9 md:min-h-0"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={isGenerating}
              className="inline-flex min-h-[44px] min-w-[44px] w-full items-center justify-center gap-1.5 rounded-md bg-[#F59E0B] px-3.5 text-xs font-bold text-[#121212] hover:bg-[#FBBF24] disabled:opacity-50 sm:w-auto md:h-9 md:min-h-0 md:min-w-0"
            >
              <ImagePlus className="h-4 w-4" aria-hidden="true" />
              <span>{isGenerating ? "Génération..." : "Générer une référence"}</span>
            </button>
          </div>
        </form>
      )}

      {errorText && (
        <p role="alert" className="mt-3 text-xs font-semibold text-[#FB7185]">
          {errorText}
        </p>
      )}

      {episodeReferences.length === 0 ? (
        <p className="mt-4 text-xs text-[#949494]">
          Aucune nouvelle référence générée pour cet épisode pour le moment.
        </p>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {episodeReferences.map((ref) => {
            const activeVer =
              ref.versions[
                Math.max(0, Math.min(ref.active_index, Math.max(0, ref.versions.length - 1)))
              ];
            const rawUrl = activeVer?.media_url ?? ref.media_url ?? ref.rel_path;
            const resolvedUrl = resolveCompanionMediaUrl(
              rawUrl,
              selectedProject?.project_id ?? episodeDetail.project_id,
              episodeDetail.episode_id,
            );
            const hasImage = Boolean(
              resolvedUrl || ref.media_url || ref.rel_path || ref.versions.length > 0,
            );
            const rawTotal = Math.max(ref.total_versions, ref.versions.length);
            const total = rawTotal > 0 ? rawTotal : hasImage ? 1 : 0;
            const activeIdx =
              total > 0 ? Math.max(0, Math.min(ref.active_index, total - 1)) : 0;
            const isBibleRef = ref.source === "bible";
            const isValidatedBible = Boolean(ref.validated || isBibleRef);
            const displayLabel = ref.ref_id
              .replace(/^REF_PERSO_/, "")
              .replace(/^REF_DECOR_/, "")
              .replace(/^REF_AUTRE_/, "")
              .replace(/_/g, " ");

            const isHighlighted = highlightedRefId === ref.ref_id;

            return (
              <article
                key={ref.ref_id}
                data-ref-id={ref.ref_id}
                tabIndex={-1}
                className={`flex flex-col gap-3 rounded-lg border bg-[#121212] p-3.5 transition-shadow ${
                  isHighlighted
                    ? "border-[#F59E0B] ring-2 ring-[#F59E0B]"
                    : isBibleRef
                      ? "border-[#34D399]"
                      : "border-[#2C2C34]"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#38BDF8]">
                      {REF_KIND_LABEL[ref.ref_type]}
                      {ref.ref_type === "AUTRE" && (
                        <span className="rounded bg-[#A78BFA] px-1.5 py-0.5 text-[10px] font-bold text-[#121212]">
                          AUTRE
                        </span>
                      )}
                    </span>
                    <h3 className="text-sm font-bold text-[#F2F2F2]">{displayLabel}</h3>
                    <p className="truncate text-[11px] text-[#949494]">{ref.ref_id}</p>
                  </div>

                  {isValidatedBible && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#34D399] px-2.5 py-0.5 text-[11px] font-bold text-[#121212]">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {isBibleRef ? "Validée dans la Bible" : "Validée"}
                      </span>
                    </span>
                  )}
                </div>

                <div className="max-h-56 overflow-hidden rounded-lg">
                  <MediaImagePreview
                    src={resolvedUrl}
                    alt={`Référence ${displayLabel}`}
                    aspectRatio={aspectRatio}
                    fallbackTitle={displayLabel}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1">
                    {!readOnly && (
                      <button
                        type="button"
                        aria-label={`Essai précédent pour ${displayLabel}`}
                        disabled={total <= 1 || busyRefId === ref.ref_id}
                        onClick={() => void handleStepVersion(ref.ref_id, activeIdx, total, -1)}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-[#7A7A7A] bg-[#24242A] text-[#F2F2F2] disabled:opacity-40 md:h-7 md:w-7 md:min-h-0 md:min-w-0"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                    <span className="min-w-[78px] text-center text-xs font-bold tabular-nums text-[#F2F2F2]">
                      Essai {total > 0 ? activeIdx + 1 : 0} / {total}
                    </span>
                    {!readOnly && (
                      <button
                        type="button"
                        aria-label={`Essai suivant pour ${displayLabel}`}
                        disabled={total <= 1 || busyRefId === ref.ref_id}
                        onClick={() => void handleStepVersion(ref.ref_id, activeIdx, total, 1)}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-[#7A7A7A] bg-[#24242A] text-[#F2F2F2] disabled:opacity-40 md:h-7 md:w-7 md:min-h-0 md:min-w-0"
                      >
                        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  {!readOnly && (
                    <button
                      type="button"
                      disabled={busyRefId === ref.ref_id}
                      onClick={() => void handleRegenerate(ref.ref_id, ref.ref_type)}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center rounded-md border border-[#7A7A7A] bg-[#24242A] px-2.5 text-xs font-semibold text-[#F2F2F2] hover:bg-[#2C2C34] disabled:opacity-50 md:h-7 md:min-h-0 md:min-w-0"
                    >
                      Nouvel essai
                    </button>
                  )}
                </div>

                {!readOnly && !isBibleRef && (
                  <button
                    type="button"
                    disabled={busyRefId === ref.ref_id || !hasImage}
                    onClick={() => void handleToggleValidate(ref.ref_id, ref.validated)}
                    className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-md px-3 text-xs font-bold disabled:opacity-50 md:h-8 md:min-h-0 md:min-w-0 ${
                      ref.validated
                        ? "border border-[#34D399] bg-[#13221D] text-[#34D399]"
                        : "bg-[#38BDF8] text-[#121212] hover:opacity-90"
                    }`}
                  >
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {ref.validated
                        ? "Proposée à la Bible en clôture"
                        : "Valider cette référence"}
                    </span>
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
