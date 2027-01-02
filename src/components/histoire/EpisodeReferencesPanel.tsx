import { ImagePlus, Loader2, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { SheetMode } from "../../contracts/companionSchemas";
import { useStudioStore } from "../../hooks/useStudioStore";
import { slugifyUniverseName } from "../../lib/fixtureData";
import {
  IMAGE_UPLOAD_ACCEPT,
  readImageFileAsBase64,
  validateLocalImageFile,
} from "../../lib/imageUploadUtils";
import { ImageLightboxDialog, type LightboxImageItem } from "../ui/ImageLightboxDialog";
import { DeleteReferenceDialog, type DeleteReferenceTarget } from "./DeleteReferenceDialog";
import { ReferenceCard } from "./ReferenceCard";
import { ReferenceExtraRefsPicker } from "./ReferenceExtraRefsPicker";
import { ReferenceInspirationPicker } from "./ReferenceInspirationPicker";
import type { RefKind } from "./refFormatters";

interface EpisodeReferencesPanelProps {
  readOnly: boolean;
  bibleLocked?: boolean;
  highlightedRefId?: string | null;
  prefill?: { refType: RefKind; name: string; nonce: number } | null;
}

export function EpisodeReferencesPanel({
  readOnly,
  bibleLocked = false,
  highlightedRefId = null,
  prefill = null,
}: EpisodeReferencesPanelProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const {
    selectedProject,
    episodeDetail,
    episodeReferences,
    episodeInspirations,
    generateReference,
    uploadReferenceImage,
    updateReference,
    deleteReference,
    validateReferenceAction,
    deleteReferenceVersionAction,
  } = useStudioStore();

  const [refType, setRefType] = useState<RefKind>("PERSO");
  const [refName, setRefName] = useState("");
  const [descriptionFr, setDescriptionFr] = useState("");
  const [createInspirationIds, setCreateInspirationIds] = useState<string[]>([]);
  const [createExtraRefIds, setCreateExtraRefIds] = useState<string[]>([]);
  const [createSheetMode, setCreateSheetMode] = useState<SheetMode>("single");
  const [isGenerating, setGenerating] = useState(false);
  const [isImporting, setImporting] = useState(false);
  const [busyRefId, setBusyRefId] = useState<string | null>(null);
  const [generatingRefId, setGeneratingRefId] = useState<string | null>(null);
  const [uploadingRefId, setUploadingRefId] = useState<string | null>(null);
  const [refRefreshNonces, setRefRefreshNonces] = useState<Record<string, number>>({});
  const [isDeleting, setDeleting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DeleteReferenceTarget | null>(null);
  const [lightboxState, setLightboxState] = useState<{
    title: string;
    subtitle: string;
    items: LightboxImageItem[];
    initialIndex: number;
  } | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [statusText, setStatusText] = useState<string | null>(null);
  const createImportInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!highlightedRefId || !sectionRef.current) return;
    const cards = sectionRef.current.querySelectorAll<HTMLElement>("article[data-ref-id]");
    for (const card of cards) {
      if (card.dataset.refId === highlightedRefId) {
        card.scrollIntoView?.({ behavior: "smooth", block: "center" });
        card.focus?.({ preventScroll: true });
        break;
      }
    }
  }, [highlightedRefId]);

  useEffect(() => {
    if (!prefill) return;
    setRefType(prefill.refType);
    setRefName(prefill.name);
    sectionRef.current?.scrollIntoView?.({ behavior: "smooth", block: "start" });
  }, [prefill]);

  if (!episodeDetail) {
    return null;
  }

  const handleCreateReference = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (bibleLocked) return;
    const cleanName = refName.trim();
    if (!cleanName) {
      setErrorText("Indiquez un nom de personnage, de décor ou d'autre élément.");
      return;
    }
    setGenerating(true);
    setErrorText(null);
    setStatusText(null);
    try {
      const created = await generateReference({
        ref_type: refType,
        name: cleanName,
        description_fr: descriptionFr.trim() || cleanName,
        sheet_mode: createSheetMode,
        inspiration_ids: createInspirationIds,
        extra_reference_ids: createExtraRefIds,
      });
      setRefRefreshNonces((prev) => ({
        ...prev,
        [created.ref_id]: (prev[created.ref_id] ?? 0) + 1,
      }));
      setRefName("");
      setDescriptionFr("");
      setCreateInspirationIds([]);
      setCreateExtraRefIds([]);
      setCreateSheetMode("single");
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : "Impossible de générer cette référence.");
    } finally {
      setGenerating(false);
    }
  };

  const handleClickImportCreate = () => {
    if (bibleLocked || readOnly) return;
    if (!refName.trim()) {
      setErrorText(
        "Indiquez un nom de personnage, de décor ou d'autre élément avant d'importer une image.",
      );
      setStatusText(null);
      return;
    }
    setErrorText(null);
    createImportInputRef.current?.click();
  };

  const handleCreateImportPick = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    event.target.value = "";
    if (!file || bibleLocked || readOnly) return;

    const validationErr = validateLocalImageFile(file);
    if (validationErr) {
      setErrorText(validationErr);
      setStatusText(null);
      return;
    }

    const cleanName =
      refName.trim() ||
      file.name
        .replace(/\.[^.]+$/, "")
        .replace(/[_-]+/g, " ")
        .trim();
    if (!cleanName) {
      setErrorText(
        "Indiquez un nom de personnage, de décor ou d'autre élément avant d'importer une image.",
      );
      setStatusText(null);
      return;
    }

    const ascii =
      slugifyUniverseName(cleanName || "Element")
        .split("_")
        .filter(Boolean)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join("_") || "Element";
    const refId = `REF_${refType}_${ascii}`;

    setImporting(true);
    setErrorText(null);
    setStatusText(null);
    try {
      const payload = await readImageFileAsBase64(file);
      const created = await uploadReferenceImage(
        refId,
        {
          filename: payload.filename,
          content_base64: payload.content_base64,
          data_url: payload.dataUrl,
        },
        {
          ref_type: refType,
          name: cleanName,
          description_fr: descriptionFr.trim() || undefined,
        },
      );
      setRefRefreshNonces((prev) => ({
        ...prev,
        [created.ref_id]: (prev[created.ref_id] ?? 0) + 1,
      }));
      setRefName("");
      setDescriptionFr("");
      setCreateInspirationIds([]);
      setCreateExtraRefIds([]);
      setCreateSheetMode("single");
      setStatusText(`Référence « ${cleanName} » importée sans génération IA.`);
    } catch (err) {
      setErrorText(
        err instanceof Error ? err.message : "Impossible d'importer cette référence.",
      );
    } finally {
      setImporting(false);
    }
  };

  const handleStepVersion = async (refId: string, currentIndex: number, total: number, delta: number) => {
    if (total <= 1) return;
    const nextIndex = (currentIndex + delta + total) % total;
    setBusyRefId(refId);
    setErrorText(null);
    try {
      await updateReference(refId, { active_index: nextIndex });
      setRefRefreshNonces((prev) => ({ ...prev, [refId]: (prev[refId] ?? 0) + 1 }));
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : "Impossible de changer d'essai visuel.");
    } finally {
      setBusyRefId(null);
    }
  };

  const handleValidateTrial = async (
    refId: string,
    versionId: string | null,
    validated: boolean,
  ) => {
    setBusyRefId(refId);
    setErrorText(null);
    try {
      await validateReferenceAction(refId, {
        ...(versionId ? { version_id: versionId } : {}),
        validated,
      });
      setRefRefreshNonces((prev) => ({ ...prev, [refId]: (prev[refId] ?? 0) + 1 }));
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : "Impossible de valider cet essai.");
    } finally {
      setBusyRefId(null);
    }
  };

  const handleDeleteTrial = async (refId: string, versionId: string) => {
    setBusyRefId(refId);
    setDeleting(true);
    setErrorText(null);
    try {
      await deleteReferenceVersionAction(refId, versionId);
      setRefRefreshNonces((prev) => ({ ...prev, [refId]: (prev[refId] ?? 0) + 1 }));
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : "Impossible de supprimer cet essai.");
    } finally {
      setDeleting(false);
      setBusyRefId(null);
    }
  };

  const handleCardUploadImage = async (refId: string, file: File) => {
    if (bibleLocked || readOnly) return;
    const validationErr = validateLocalImageFile(file);
    if (validationErr) {
      setErrorText(validationErr);
      return;
    }
    setBusyRefId(refId);
    setUploadingRefId(refId);
    setErrorText(null);
    try {
      const payload = await readImageFileAsBase64(file);
      await uploadReferenceImage(refId, {
        filename: payload.filename,
        content_base64: payload.content_base64,
        data_url: payload.dataUrl,
      });
      setRefRefreshNonces((prev) => ({ ...prev, [refId]: (prev[refId] ?? 0) + 1 }));
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : "Impossible d'importer cette image.");
    } finally {
      setBusyRefId(null);
      setUploadingRefId(null);
    }
  };

  const handleCardGenerateTrial = async (
    refId: string,
    refKind: RefKind,
    cardDesc: string,
    inspirationIds: string[],
    sheetMode?: SheetMode,
    extraReferenceIds?: string[],
  ) => {
    if (bibleLocked) return;
    setBusyRefId(refId);
    setGeneratingRefId(refId);
    setErrorText(null);
    try {
      await generateReference({
        ref_type: refKind,
        ref_id: refId,
        description_fr: cardDesc || undefined,
        sheet_mode: sheetMode,
        inspiration_ids: inspirationIds,
        extra_reference_ids: extraReferenceIds,
      });
      setRefRefreshNonces((prev) => ({ ...prev, [refId]: (prev[refId] ?? 0) + 1 }));
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : "Impossible de créer un nouvel essai.");
    } finally {
      setBusyRefId(null);
      setGeneratingRefId(null);
    }
  };

  const handleConfirmDelete = async (versionIndex?: number) => {
    if (!deleteTarget) return;
    setDeleting(true);
    setBusyRefId(deleteTarget.refId);
    setErrorText(null);
    try {
      await deleteReference(deleteTarget.refId, versionIndex);
      setDeleteTarget(null);
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : "Impossible de déplacer cette référence dans la Corbeille.");
    } finally {
      setDeleting(false);
      setBusyRefId(null);
    }
  };

  const projectId = selectedProject?.project_id ?? episodeDetail.project_id;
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
            Les cartes « Validée dans la Bible » sont déjà canoniques ; les autres sont créées dans
            l&apos;épisode et seront proposées à la Bible officielle lors de la clôture.
          </p>
        </div>
      </div>

      {bibleLocked && !readOnly && (
        <p className="mt-3 rounded-md border border-[#F59E0B]/50 bg-[#241E12] px-3 py-2 text-xs text-[#F59E0B]">
          Génération d&apos;éléments visuels verrouillée tant que la Bible canonique n&apos;est pas
          officialisée dans Antigravity (bandeau @ag-bible-keeper).
        </p>
      )}

      {!readOnly && (
        <form
          aria-busy={isGenerating || isImporting}
          onSubmit={(e) => void handleCreateReference(e)}
          className="mt-4 flex flex-col gap-3 rounded-lg border border-[#2C2C34] bg-[#121212] p-4"
        >
          <div className="grid gap-3 sm:grid-cols-[160px_200px_minmax(0,1fr)_auto]">
            <div className="flex flex-col gap-1">
              <label htmlFor="new-ref-type" className="text-[11px] font-semibold text-[#A3A3AD]">
                Type d&apos;élément
              </label>
              <select
                id="new-ref-type"
                disabled={bibleLocked}
                value={refType === "AUTRE" ? "autre" : refType}
                onChange={(e) => {
                  const nextType: RefKind =
                    e.target.value === "DECOR"
                      ? "DECOR"
                      : e.target.value === "autre"
                        ? "AUTRE"
                        : "PERSO";
                  setRefType(nextType);
                  setCreateSheetMode("single");
                }}
                className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2.5 text-xs text-[#F2F2F2] disabled:opacity-50 md:h-9 md:min-h-0"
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
                disabled={bibleLocked}
                value={refName}
                onChange={(e) => setRefName(e.target.value)}
                placeholder="Ex. Gardien du Phare"
                className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-3 text-xs text-[#F2F2F2] disabled:opacity-50 md:h-9 md:min-h-0"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="new-ref-desc" className="text-[11px] font-semibold text-[#A3A3AD]">
                Description visuelle (en français)
              </label>
              <input
                id="new-ref-desc"
                type="text"
                disabled={bibleLocked}
                value={descriptionFr}
                onChange={(e) => setDescriptionFr(e.target.value)}
                placeholder="Ex. Ciré sombre usé par le sel, lanterne en laiton chaud..."
                className="min-h-[44px] rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-3 text-xs text-[#F2F2F2] disabled:opacity-50 md:h-9 md:min-h-0"
              />
            </div>
            <div className="flex flex-wrap items-end gap-2">
              <button
                type="submit"
                disabled={bibleLocked || isGenerating || isImporting}
                className="inline-flex min-h-[44px] min-w-[44px] w-full items-center justify-center gap-1.5 rounded-md bg-[#F59E0B] px-3.5 text-xs font-bold text-[#121212] hover:bg-[#FBBF24] disabled:opacity-50 sm:w-auto md:h-9 md:min-h-0 md:min-w-0"
              >
                {isGenerating ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <ImagePlus className="h-4 w-4" aria-hidden="true" />}
                <span>{isGenerating ? "Génération en cours…" : "Générer une référence"}</span>
              </button>
              <input
                ref={createImportInputRef}
                type="file"
                accept={IMAGE_UPLOAD_ACCEPT}
                aria-label="Choisir une image de référence à importer"
                className="hidden"
                onChange={(e) => void handleCreateImportPick(e)}
              />
              <button
                type="button"
                disabled={bibleLocked || isGenerating || isImporting}
                onClick={handleClickImportCreate}
                className="inline-flex min-h-[44px] min-w-[44px] w-full items-center justify-center gap-1.5 rounded-md border border-[#7A7A7A] bg-[#24242A] px-3.5 text-xs font-semibold text-[#F2F2F2] hover:bg-[#2C2C34] disabled:opacity-50 sm:w-auto md:h-9 md:min-h-0 md:min-w-0"
              >
                {isImporting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Upload className="h-4 w-4" aria-hidden="true" />}
                <span>{isImporting ? "Import en cours…" : "Importer une référence"}</span>
              </button>
            </div>
          </div>
          <ReferenceInspirationPicker
            idPrefix="create-ref-insp"
            inspirations={episodeInspirations}
            selectedIds={createInspirationIds}
            disabled={bibleLocked || isGenerating}
            onChange={setCreateInspirationIds}
          />
          <ReferenceExtraRefsPicker
            idPrefix="create-ref-extra"
            references={episodeReferences}
            selectedIds={createExtraRefIds}
            disabled={bibleLocked || isGenerating}
            onChange={setCreateExtraRefIds}
          />
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="new-ref-sheet-mode" className="text-[11px] font-semibold text-[#A3A3AD]">
              Format de fiche
            </label>
            <select
              id="new-ref-sheet-mode"
              disabled={bibleLocked || isGenerating || isImporting}
              value={createSheetMode}
              onChange={(e) => {
                const raw = e.target.value;
                if (refType === "DECOR") {
                  setCreateSheetMode(raw === "location_sheet" ? "location_sheet" : "single");
                } else {
                  setCreateSheetMode(raw === "turnaround_sheet" ? "turnaround_sheet" : "single");
                }
              }}
              className="min-h-[38px] rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2.5 text-xs text-[#F2F2F2] disabled:opacity-50"
            >
              <option value="single">Vue unique</option>
              {refType === "DECOR" ? (
                <option value="location_sheet">Planche multi-angles (3–4 vues, 16:9)</option>
              ) : (
                <option value="turnaround_sheet">Planche de rotation (multi-vues)</option>
              )}
            </select>
          </div>
        </form>
      )}

      {errorText && (
        <p role="alert" className="mt-3 text-xs font-semibold text-[#FB7185]">{errorText}</p>
      )}
      {statusText && (
        <p role="status" className="mt-3 text-xs font-semibold text-[#34D399]">{statusText}</p>
      )}

      {episodeReferences.length === 0 ? (
        <p className="mt-4 text-xs text-[#949494]">
          Aucune nouvelle référence générée pour cet épisode pour le moment.
        </p>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {episodeReferences.map((ref) => (
            <ReferenceCard
              key={ref.ref_id}
              reference={ref}
              allReferences={episodeReferences}
              projectId={projectId}
              episodeId={episodeDetail.episode_id}
              aspectRatio={aspectRatio}
              readOnly={readOnly}
              bibleLocked={bibleLocked}
              isHighlighted={highlightedRefId === ref.ref_id}
              busy={busyRefId === ref.ref_id}
              isCardGenerating={generatingRefId === ref.ref_id}
              isCardUploading={uploadingRefId === ref.ref_id}
              isDeleting={isDeleting}
              refreshNonce={refRefreshNonces[ref.ref_id] ?? 0}
              inspirations={episodeInspirations}
              onGenerateTrial={handleCardGenerateTrial}
              onUploadImage={handleCardUploadImage}
              onStepVersion={handleStepVersion}
              onValidateTrial={handleValidateTrial}
              onDeleteTrial={handleDeleteTrial}
              onRequestDelete={setDeleteTarget}
              onOpenLightbox={setLightboxState}
            />
          ))}
        </div>
      )}

      <ImageLightboxDialog
        open={Boolean(lightboxState)}
        onOpenChange={(open) => { if (!open) setLightboxState(null); }}
        title={lightboxState?.title ?? ""}
        subtitle={lightboxState?.subtitle}
        items={lightboxState?.items ?? []}
        initialIndex={lightboxState?.initialIndex ?? 0}
      />
      <DeleteReferenceDialog
        target={deleteTarget}
        busy={isDeleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </section>
  );
}
