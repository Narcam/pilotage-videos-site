import {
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
import type { EpisodePlan } from "../../contracts/companionSchemas";
import {
  appendCacheBustParam,
  resolveCompanionMediaUrl,
} from "../../lib/companionClient";
import { IMAGE_UPLOAD_ACCEPT, validateLocalImageFile } from "../../lib/imageUploadUtils";
import { MediaImagePreview } from "../MediaPreview";

function normalizeVersionToken(raw: string | number | null | undefined): string | null {
  if (raw == null) {
    return null;
  }
  const str = String(raw).trim();
  if (!str) {
    return null;
  }
  return /^\d+$/.test(str) ? `v${str}` : str;
}

interface EndKeyframePanelProps {
  projectId: string;
  episodeId: string;
  aspectRatio: string;
  plan: EpisodePlan;
  busyAction: string | null;
  onGenerateEndKeyframe: (promptFr: string) => Promise<void>;
  onUploadEndKeyframe: (file: File) => Promise<void>;
  onSelectEndKeyframe: (versionIndex: number) => Promise<void>;
  onValidateEndKeyframe: (versionId: string, validated: boolean) => Promise<void>;
  onDeleteEndKeyframeVersion: (versionId: string) => Promise<void>;
}

export function EndKeyframePanel({
  projectId,
  episodeId,
  aspectRatio,
  plan,
  busyAction,
  onGenerateEndKeyframe,
  onUploadEndKeyframe,
  onSelectEndKeyframe,
  onValidateEndKeyframe,
  onDeleteEndKeyframeVersion,
}: EndKeyframePanelProps) {
  const slot = plan.versions?.end_keyframe ?? plan.end_keyframe_versions;
  const versions = slot?.versions ?? [];
  const total = slot?.total_versions ?? versions.length;
  const hasEndKeyframe = Boolean(
    (plan.has_end_keyframe && (plan.end_keyframe_media_url || versions.length > 0)) ||
      versions.length > 0,
  );
  const activeIndex =
    total > 0
      ? Math.max(0, Math.min(slot?.active_index ?? plan.active_end_keyframe_index ?? 0, total - 1))
      : 0;

  const [expanded, setExpanded] = useState(hasEndKeyframe);
  const [promptFr, setPromptFr] = useState("");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setExpanded(hasEndKeyframe);
    setPromptFr("");
    setUploadError(null);
  }, [plan.plan_id]);

  useEffect(() => {
    if (hasEndKeyframe) {
      setExpanded(true);
    }
  }, [hasEndKeyframe]);

  const activeEntry = total > 0 ? versions[activeIndex] : undefined;
  const rawUrl = activeEntry?.media_url ?? plan.end_keyframe_media_url ?? plan.end_keyframe_rel_path;
  const resolvedUrl = rawUrl
    ? resolveCompanionMediaUrl(rawUrl, projectId, episodeId)
    : null;
  const cacheToken = activeEntry?.sha256 || slot?.sha256 || String(activeEntry?.version ?? "");
  const previewSrc =
    resolvedUrl && cacheToken ? appendCacheBustParam(resolvedUrl, cacheToken) : resolvedUrl;

  const displayedVersionId =
    normalizeVersionToken(activeEntry?.version_id ?? activeEntry?.version) ??
    normalizeVersionToken(plan.active_end_keyframe_version_id ?? slot?.active_version) ??
    (total > 0 ? `v${activeIndex + 1}` : null);
  const validatedVersionId = normalizeVersionToken(
    plan.validated_end_keyframe_version_id ?? slot?.validated_version_id,
  );
  const isValidated = Boolean(
    (plan.end_keyframe_validated ?? slot?.validated) &&
      displayedVersionId &&
      (!validatedVersionId || validatedVersionId === displayedVersionId),
  );

  const isGenerating = busyAction === "gen-end-kf";
  const isUploading = busyAction === "upload-end-kf";
  const isMutating =
    isGenerating ||
    isUploading ||
    busyAction === "select-end-kf" ||
    busyAction === "validate-end-kf" ||
    busyAction === "delete-end-kf";

  const handleFilePick = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    event.target.value = "";
    setUploadError(null);
    if (!file) {
      return;
    }
    const validationErr = validateLocalImageFile(file);
    if (validationErr) {
      setUploadError(validationErr);
      return;
    }
    void onUploadEndKeyframe(file);
  };

  return (
    <div
      aria-busy={isMutating}
      className="rounded-lg border border-[#2C2C34] bg-[#1B1B20]"
    >
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((prev) => !prev)}
        className="flex min-h-[38px] w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs font-bold text-[#F2F2F2] hover:bg-[#24242A]"
      >
        <span className="flex flex-wrap items-center gap-2">
          <span>Image de fin (optionnelle)</span>
          {hasEndKeyframe ? (
            <span className="rounded-full bg-[#13221D] px-2 py-0.5 text-[10px] font-bold text-[#34D399]">
              {isValidated ? "Validée" : `Essai ${activeIndex + 1} / ${total}`}
            </span>
          ) : (
            <span className="text-[11px] font-normal text-[#949494]">Aucune</span>
          )}
        </span>
        {expanded ? (
          <ChevronDown className="h-3.5 w-3.5 text-[#A3A3AD]" aria-hidden="true" />
        ) : (
          <ChevronRight className="h-3.5 w-3.5 text-[#A3A3AD]" aria-hidden="true" />
        )}
      </button>

      {expanded && (
        <div className="flex flex-col gap-2.5 border-t border-[#2C2C34] p-3">
          <input
            ref={uploadInputRef}
            type="file"
            accept={IMAGE_UPLOAD_ACCEPT}
            aria-label={`Choisir une image de fin pour ${plan.clip_code}`}
            className="hidden"
            onChange={handleFilePick}
          />

          {hasEndKeyframe && previewSrc && (
            <div className="flex flex-col gap-2">
              <div className="overflow-hidden rounded-md border border-[#2C2C34] bg-[#121212]">
                <MediaImagePreview
                  key={previewSrc}
                  src={previewSrc}
                  alt={`Image de fin du clip ${plan.clip_code}`}
                  aspectRatio={aspectRatio}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Essai précédent de l'image de fin"
                    disabled={total <= 1 || busyAction !== null}
                    onClick={() => void onSelectEndKeyframe((activeIndex - 1 + total) % total)}
                    className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#7A7A7A] bg-[#121212] text-[#F2F2F2] disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <span className="min-w-[74px] text-center text-[11px] font-bold tabular-nums text-[#F2F2F2]">
                    Essai {activeIndex + 1} / {total}
                  </span>
                  <button
                    type="button"
                    aria-label="Essai suivant de l'image de fin"
                    disabled={total <= 1 || busyAction !== null}
                    onClick={() => void onSelectEndKeyframe((activeIndex + 1) % total)}
                    className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#7A7A7A] bg-[#121212] text-[#F2F2F2] disabled:opacity-40"
                  >
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {displayedVersionId && (
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => void onValidateEndKeyframe(displayedVersionId, !isValidated)}
                      className={`inline-flex h-7 items-center gap-1 rounded px-2 text-[11px] font-bold disabled:opacity-50 ${
                        isValidated
                          ? "border border-[#34D399] bg-[#13221D] text-[#34D399]"
                          : "bg-[#38BDF8] text-[#121212] hover:opacity-90"
                      }`}
                    >
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {isValidated ? "Retirer la validation" : "Valider l'image de fin"}
                      </span>
                    </button>
                  )}
                  {displayedVersionId && (
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => void onDeleteEndKeyframeVersion(displayedVersionId)}
                      className="inline-flex h-7 items-center gap-1 rounded border border-[#FB7185]/60 bg-[#24171B] px-2 text-[11px] font-semibold text-[#FB7185] hover:bg-[#311B21] disabled:opacity-50"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                      <span>Supprimer cet essai</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-1">
            <label
              htmlFor={`end-kf-prompt-${plan.plan_id}`}
              className="text-[11px] font-semibold text-[#A3A3AD]"
            >
              Consigne pour l&apos;image de fin (optionnel)
            </label>
            <textarea
              id={`end-kf-prompt-${plan.plan_id}`}
              rows={2}
              value={promptFr}
              onChange={(e) => setPromptFr(e.target.value)}
              placeholder="Ex. Le personnage s'éloigne dans la brume, lanterne basse."
              className="rounded-md border border-[#7A7A7A] bg-[#121212] px-2.5 py-1.5 text-xs text-[#F2F2F2]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              aria-busy={isGenerating}
              disabled={busyAction !== null}
              onClick={() => void onGenerateEndKeyframe(promptFr.trim())}
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#F59E0B] px-3 text-xs font-bold text-[#121212] hover:opacity-90 disabled:opacity-50"
            >
              {isGenerating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{isGenerating ? "Génération en cours…" : "Générer l'image de fin"}</span>
            </button>
            <button
              type="button"
              aria-busy={isUploading}
              disabled={busyAction !== null}
              onClick={() => uploadInputRef.current?.click()}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#7A7A7A] bg-[#24242A] px-2.5 text-xs font-semibold text-[#F2F2F2] hover:bg-[#2C2C34] disabled:opacity-50"
            >
              {isUploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>Importer une image de fin</span>
            </button>
          </div>

          {uploadError && (
            <p role="alert" className="text-xs font-semibold text-[#FB7185]">
              {uploadError}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
