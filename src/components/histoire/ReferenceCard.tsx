import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Loader2,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type {
  EpisodeReference,
  InspirationImageItem,
  SheetMode,
} from "../../contracts/companionSchemas";
import { appendCacheBustParam, resolveCompanionMediaUrl } from "../../lib/companionClient";
import { IMAGE_UPLOAD_ACCEPT } from "../../lib/imageUploadUtils";
import { MediaImagePreview } from "../MediaPreview";
import type { LightboxImageItem } from "../ui/ImageLightboxDialog";
import type { DeleteReferenceTarget } from "./DeleteReferenceDialog";
import { ReferenceExtraRefsPicker } from "./ReferenceExtraRefsPicker";
import { ReferenceInspirationPicker } from "./ReferenceInspirationPicker";
import { formatReadableRefLabel, REF_KIND_LABEL, type RefKind } from "./refFormatters";

interface ReferenceCardProps {
  reference: EpisodeReference;
  allReferences?: EpisodeReference[];
  projectId: string;
  episodeId: string;
  aspectRatio: string;
  readOnly: boolean;
  bibleLocked: boolean;
  isHighlighted: boolean;
  busy: boolean;
  isCardGenerating: boolean;
  isCardUploading?: boolean;
  isDeleting: boolean;
  refreshNonce: number;
  inspirations: InspirationImageItem[];
  onGenerateTrial: (
    refId: string,
    refType: RefKind,
    descriptionFr: string,
    inspirationIds: string[],
    sheetMode?: SheetMode,
    extraReferenceIds?: string[],
  ) => Promise<void>;
  onUploadImage?: (refId: string, file: File) => Promise<void>;
  onStepVersion: (refId: string, activeIdx: number, total: number, delta: number) => Promise<void>;
  onValidateTrial: (refId: string, versionId: string | null, validated: boolean) => Promise<void>;
  onDeleteTrial: (refId: string, versionId: string) => Promise<void>;
  onRequestDelete: (target: DeleteReferenceTarget) => void;
  onOpenLightbox: (state: {
    title: string;
    subtitle: string;
    items: LightboxImageItem[];
    initialIndex: number;
  }) => void;
}

export function ReferenceCard({
  reference: ref,
  allReferences = [],
  projectId,
  episodeId,
  aspectRatio,
  readOnly,
  bibleLocked,
  isHighlighted,
  busy,
  isCardGenerating,
  isCardUploading = false,
  isDeleting,
  refreshNonce,
  inspirations,
  onGenerateTrial,
  onUploadImage,
  onStepVersion,
  onValidateTrial,
  onDeleteTrial,
  onRequestDelete,
  onOpenLightbox,
}: ReferenceCardProps) {
  const activeVer =
    ref.versions[Math.max(0, Math.min(ref.active_index, Math.max(0, ref.versions.length - 1)))];
  const initialDesc =
    ref.description_fr ||
    (typeof activeVer?.metadata?.description_fr === "string" ? activeVer.metadata.description_fr : "") ||
    "";

  const resolveSheetMode = (kind: RefKind, raw?: SheetMode): SheetMode => {
    if (kind === "DECOR") {
      return raw === "location_sheet" ? "location_sheet" : "single";
    }
    return raw === "turnaround_sheet" ? "turnaround_sheet" : "single";
  };

  const [cardDescription, setCardDescription] = useState(initialDesc);
  const [selectedInspirationIds, setSelectedInspirationIds] = useState<string[]>([]);
  const [selectedExtraRefIds, setSelectedExtraRefIds] = useState<string[]>([]);
  const [sheetMode, setSheetMode] = useState<SheetMode>(() =>
    resolveSheetMode(ref.ref_type, ref.sheet_mode),
  );
  const [editExpanded, setEditExpanded] = useState(false);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  const handleUploadPick = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    event.target.value = "";
    if (!file || !onUploadImage) {
      return;
    }
    void onUploadImage(ref.ref_id, file);
  };

  useEffect(() => {
    setEditExpanded(false);
  }, [ref.ref_id]);

  useEffect(() => {
    setCardDescription(initialDesc);
    setSelectedInspirationIds([]);
    setSelectedExtraRefIds([]);
    setSheetMode(resolveSheetMode(ref.ref_type, ref.sheet_mode));
  }, [ref.ref_id, ref.ref_type, ref.sheet_mode, initialDesc]);

  const rawUrl = activeVer?.media_url ?? ref.media_url ?? ref.rel_path;
  const resolvedUrl = resolveCompanionMediaUrl(rawUrl, projectId, episodeId);
  const isToGenerate = ref.status === "to_generate" || (!resolvedUrl && ref.total_versions === 0 && ref.versions.length === 0);
  const hasImage = !isToGenerate && Boolean(resolvedUrl || ref.media_url || ref.rel_path || ref.versions.length > 0);
  const rawTotal = Math.max(ref.total_versions, ref.versions.length);
  const total = rawTotal > 0 ? rawTotal : hasImage ? 1 : 0;
  const activeIdx = total > 0 ? Math.max(0, Math.min(ref.active_index, total - 1)) : 0;
  const cacheToken =
    refreshNonce > 0 ? `v${activeVer?.version ?? ref.active_version ?? 0}-i${activeIdx}-r${refreshNonce}` : "";
  const displayUrl = resolvedUrl && cacheToken ? appendCacheBustParam(resolvedUrl, cacheToken) : resolvedUrl;

  const hasPerTrialProvenance = activeVer?.is_bible_canonical !== undefined || activeVer?.source !== undefined;
  const isCurrentTrialBible = !isToGenerate && (hasPerTrialProvenance
    ? activeVer?.is_bible_canonical === true || activeVer?.source === "bible"
    : ref.active_is_bible_canonical === true || (ref.active_is_bible_canonical === undefined && ref.source === "bible"));
  const hasBibleCanonical =
    ref.has_bible_canonical === true ||
    ref.versions.some((v) => v.is_bible_canonical === true || v.source === "bible") ||
    isCurrentTrialBible;
  const displayedVersionId = activeVer
    ? (activeVer.version_id ?? `v${activeVer.version}`)
    : ref.active_version_id ?? (ref.active_version > 0 ? `v${ref.active_version}` : null);
  const isDisplayedVersionValidated = Boolean(
    !isToGenerate &&
      (isCurrentTrialBible ||
        (ref.validated &&
          displayedVersionId &&
          (!ref.validated_version_id || ref.validated_version_id === displayedVersionId))),
  );
  const isValidatedCard = !isToGenerate && (isCurrentTrialBible || isDisplayedVersionValidated);
  const showEditControls = !readOnly && (!isValidatedCard || editExpanded);
  const displayLabel = formatReadableRefLabel(ref.ref_id, ref.nom_lisible);

  const lightboxItems: LightboxImageItem[] =
    ref.versions.length > 0
      ? ref.versions.map((ver, idx) => ({
          src: resolveCompanionMediaUrl(ver.media_url ?? ver.rel_path, projectId, episodeId),
          alt: `Référence ${displayLabel} — ${ver.label || `Essai ${idx + 1}`}`,
          label: ver.label || `Essai ${idx + 1}`,
        }))
      : [{ src: resolvedUrl, alt: `Référence ${displayLabel}`, label: "Essai 1" }];

  return (
    <article
      data-ref-id={ref.ref_id}
      aria-busy={isCardGenerating}
      tabIndex={-1}
      className={`flex flex-col gap-3 rounded-lg border bg-[#121212] p-3.5 transition-shadow ${
        isHighlighted
          ? "border-[#F59E0B] ring-2 ring-[#F59E0B]"
          : isCurrentTrialBible
            ? "border-[#34D399]"
            : isToGenerate
              ? "border-[#F59E0B]/60"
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
        </div>
        {isToGenerate ? (
          <span className="inline-flex shrink-0 items-center rounded-full bg-[#F59E0B] px-2.5 py-0.5 text-[11px] font-bold text-[#121212]">
            À générer
          </span>
        ) : isCurrentTrialBible ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#34D399] px-2.5 py-0.5 text-[11px] font-bold text-[#121212]">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Validée dans la Bible</span>
          </span>
        ) : isDisplayedVersionValidated ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#34D399] px-2.5 py-0.5 text-[11px] font-bold text-[#121212]">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Validée pour la Bible</span>
          </span>
        ) : (
          <span className="inline-flex shrink-0 items-center rounded-full border border-[#7A7A7A] bg-[#24242A] px-2.5 py-0.5 text-[11px] font-semibold text-[#D4D4DC]">
            Essai à valider
          </span>
        )}
      </div>

      {!isToGenerate && (
        <button
          type="button"
          aria-label={`Agrandir l'image de ${displayLabel}`}
          onClick={() =>
            onOpenLightbox({
              title: displayLabel,
              subtitle: REF_KIND_LABEL[ref.ref_type],
              items: lightboxItems,
              initialIndex: activeIdx,
            })
          }
          className="block max-h-56 w-full overflow-hidden rounded-lg border border-transparent text-left transition-colors hover:border-[#F59E0B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
        >
          <MediaImagePreview
            key={displayUrl ?? `${ref.ref_id}-v${activeVer?.version ?? 0}-i${activeIdx}-r${refreshNonce}`}
            src={displayUrl}
            alt={`Référence ${displayLabel}`}
            aspectRatio={aspectRatio}
            fallbackTitle={displayLabel}
          />
        </button>
      )}

      {showEditControls && (
        <div className="flex flex-col gap-2">
          <label htmlFor={`card-desc-${ref.ref_id}`} className="text-[11px] font-semibold text-[#A3A3AD]">
            Description visuelle (français)
          </label>
          <textarea
            id={`card-desc-${ref.ref_id}`}
            rows={2}
            disabled={bibleLocked || busy}
            value={cardDescription}
            onChange={(e) => setCardDescription(e.target.value)}
            placeholder="Précisez la tenue, la silhouette ou les détails visuels..."
            className="w-full rounded-md border border-[#7A7A7A] bg-[#1B1B20] p-2 text-xs text-[#F2F2F2] disabled:opacity-50"
          />
          <ReferenceInspirationPicker
            idPrefix={`card-insp-${ref.ref_id}`}
            inspirations={inspirations}
            selectedIds={selectedInspirationIds}
            disabled={bibleLocked || busy}
            onChange={setSelectedInspirationIds}
          />
          <ReferenceExtraRefsPicker
            idPrefix={`card-extra-ref-${ref.ref_id}`}
            references={allReferences}
            excludeRefId={ref.ref_id}
            selectedIds={selectedExtraRefIds}
            disabled={bibleLocked || busy}
            onChange={setSelectedExtraRefIds}
          />
          <div className="flex flex-col gap-1">
            <label
              htmlFor={`card-sheet-mode-${ref.ref_id}`}
              className="text-[11px] font-semibold text-[#A3A3AD]"
            >
              Format de fiche
            </label>
            <select
              id={`card-sheet-mode-${ref.ref_id}`}
              disabled={bibleLocked || busy}
              value={sheetMode}
              onChange={(e) => {
                const raw = e.target.value;
                if (ref.ref_type === "DECOR") {
                  setSheetMode(raw === "location_sheet" ? "location_sheet" : "single");
                } else {
                  setSheetMode(raw === "turnaround_sheet" ? "turnaround_sheet" : "single");
                }
              }}
              className="min-h-[38px] rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2.5 text-xs text-[#F2F2F2] disabled:opacity-50"
            >
              <option value="single">Vue unique</option>
              {ref.ref_type === "DECOR" ? (
                <option value="location_sheet">Planche multi-angles (3–4 vues, 16:9)</option>
              ) : (
                <option value="turnaround_sheet">Planche de rotation (multi-vues)</option>
              )}
            </select>
          </div>
        </div>
      )}

      {!readOnly && onUploadImage && (
        <input
          ref={uploadInputRef}
          type="file"
          accept={IMAGE_UPLOAD_ACCEPT}
          aria-label={`Choisir une image à importer pour ${displayLabel}`}
          className="hidden"
          onChange={handleUploadPick}
        />
      )}

      {isToGenerate ? (
        !readOnly && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={bibleLocked || busy}
              onClick={() =>
                void onGenerateTrial(
                  ref.ref_id,
                  ref.ref_type,
                  cardDescription.trim(),
                  selectedInspirationIds,
                  sheetMode,
                  selectedExtraRefIds,
                )
              }
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-md bg-[#F59E0B] px-3 text-xs font-bold text-[#121212] hover:bg-[#FBBF24] disabled:opacity-50 md:h-9 md:min-h-0"
            >
              {isCardGenerating ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <ImagePlus className="h-4 w-4" aria-hidden="true" />}
              <span>{isCardGenerating ? "Génération en cours…" : "Générer une référence"}</span>
            </button>
            {onUploadImage && (
              <button
                type="button"
                aria-busy={isCardUploading}
                disabled={bibleLocked || busy}
                onClick={() => uploadInputRef.current?.click()}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md border border-[#7A7A7A] bg-[#24242A] px-2.5 text-xs font-semibold text-[#F2F2F2] hover:bg-[#2C2C34] disabled:opacity-50 md:h-9 md:min-h-0"
              >
                {isCardUploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>Importer une image</span>
              </button>
            )}
          </div>
        )
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1">
              {showEditControls && (
                <button
                  type="button"
                  aria-label={`Essai précédent pour ${displayLabel}`}
                  disabled={total <= 1 || busy}
                  onClick={() => void onStepVersion(ref.ref_id, activeIdx, total, -1)}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-[#7A7A7A] bg-[#24242A] text-[#F2F2F2] disabled:opacity-40 md:h-7 md:w-7 md:min-h-0 md:min-w-0"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
              <span className="min-w-[78px] text-center text-xs font-bold tabular-nums text-[#F2F2F2]">
                Essai {total > 0 ? activeIdx + 1 : 0} / {total}
              </span>
              {showEditControls && (
                <button
                  type="button"
                  aria-label={`Essai suivant pour ${displayLabel}`}
                  disabled={total <= 1 || busy}
                  onClick={() => void onStepVersion(ref.ref_id, activeIdx, total, 1)}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-[#7A7A7A] bg-[#24242A] text-[#F2F2F2] disabled:opacity-40 md:h-7 md:w-7 md:min-h-0 md:min-w-0"
                >
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
              {showEditControls && !isCurrentTrialBible && displayedVersionId && (
                <button
                  type="button"
                  disabled={bibleLocked || busy || isDeleting}
                  onClick={() => void onDeleteTrial(ref.ref_id, displayedVersionId)}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-md border border-[#7A7A7A] bg-[#24242A] px-2 text-[11px] font-semibold text-[#F2F2F2] hover:border-[#FB7185] hover:text-[#FB7185] disabled:opacity-40 md:h-7 md:min-h-0"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  <span>Supprimer cet essai</span>
                </button>
              )}
            </div>
            {!readOnly && isValidatedCard && (
              <button
                type="button"
                aria-expanded={editExpanded}
                onClick={() => setEditExpanded((prev) => !prev)}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-2.5 text-xs font-semibold text-[#F2F2F2] hover:bg-[#24242A] md:h-7 md:min-h-0"
              >
                <span>Modifier / Nouvel essai</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[#A3A3AD] transition-transform ${editExpanded ? "rotate-180" : ""}`}
                  aria-hidden="true"
                />
              </button>
            )}
            {showEditControls && (
              <div className="flex flex-wrap items-center gap-1.5">
                {onUploadImage && (
                  <button
                    type="button"
                    aria-busy={isCardUploading}
                    disabled={bibleLocked || busy}
                    onClick={() => uploadInputRef.current?.click()}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md border border-[#7A7A7A] bg-[#24242A] px-2.5 text-xs font-semibold text-[#F2F2F2] hover:bg-[#2C2C34] disabled:opacity-50 md:h-7 md:min-h-0 md:min-w-0"
                  >
                    {isCardUploading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>Importer une image</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={bibleLocked || busy}
                  onClick={() =>
                    void onGenerateTrial(
                      ref.ref_id,
                      ref.ref_type,
                      cardDescription.trim(),
                      selectedInspirationIds,
                      sheetMode,
                      selectedExtraRefIds,
                    )
                  }
                  className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md border border-[#7A7A7A] bg-[#24242A] px-2.5 text-xs font-semibold text-[#F2F2F2] hover:bg-[#2C2C34] disabled:opacity-50 md:h-7 md:min-h-0 md:min-w-0"
                >
                  {isCardGenerating && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                  <span>{isCardGenerating ? "Génération en cours…" : "Nouvel essai"}</span>
                </button>
              </div>
            )}
          </div>

          {showEditControls && !isCurrentTrialBible && (
            <div className="flex flex-col gap-2">
              <button
                type="button"
                disabled={bibleLocked || busy || !hasImage}
                onClick={() =>
                  void onValidateTrial(
                    ref.ref_id,
                    displayedVersionId,
                    !isDisplayedVersionValidated,
                  )
                }
                className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-md px-3 text-xs font-bold disabled:opacity-50 md:h-8 md:min-h-0 md:min-w-0 ${
                  isDisplayedVersionValidated
                    ? "border border-[#34D399] bg-[#13221D] text-[#34D399]"
                    : "bg-[#38BDF8] text-[#121212] hover:opacity-90"
                }`}
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>
                  {isDisplayedVersionValidated
                    ? "Retirer la validation Bible"
                    : "Valider cet essai pour la Bible"}
                </span>
              </button>
              <button
                type="button"
                aria-label={`Supprimer la fiche ${displayLabel}`}
                disabled={bibleLocked || busy || isDeleting}
                onClick={() =>
                  onRequestDelete({
                    refId: ref.ref_id,
                    displayLabel,
                    activeIndex: activeIdx,
                    totalVersions: total,
                    trialOnly: hasBibleCanonical,
                  })
                }
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-md border border-[#FB7185]/60 bg-[#24171B] px-3 text-xs font-semibold text-[#FB7185] hover:bg-[#311B21] disabled:opacity-50 md:h-8 md:min-h-0 md:min-w-0"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Supprimer la fiche</span>
              </button>
            </div>
          )}
        </>
      )}
    </article>
  );
}
