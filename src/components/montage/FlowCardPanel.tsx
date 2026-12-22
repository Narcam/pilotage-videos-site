import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCopy,
  Image as ImageIcon,
  Layers,
  RotateCcw,
} from "lucide-react";
import { useEffect, useState } from "react";
import type {
  EpisodePlan,
  EpisodeReference,
  EpisodeReferenceVariant,
  FlowAttachmentItem,
  FlowCardResponse,
  InspirationImageItem,
} from "../../contracts/companionSchemas";
import { resolveCompanionMediaUrl } from "../../lib/companionClient";
import {
  formatFlowSuggestedFilename,
  formatReadableRefLabel,
} from "../histoire/refFormatters";
import { FlowExtraAttachmentsPicker } from "./FlowExtraAttachmentsPicker";

interface FlowCardPanelProps {
  projectId: string;
  episodeId: string;
  plan: EpisodePlan;
  flowCard: FlowCardResponse | null;
  episodeReferences: EpisodeReference[];
  episodeVariants?: EpisodeReferenceVariant[];
  episodeInspirations: InspirationImageItem[];
  copiedPrompt: boolean;
  busy: boolean;
  readOnly?: boolean;
  onCopyPrompt: (textToCopy?: string) => void;
  onUpdateExtras: (extraRefs: string[], extraInsps: string[]) => Promise<void>;
  onToggleEndFrame?: (enabled: boolean) => Promise<void>;
}

const RAW_FLOW_CODES_REGEX =
  /\b(UNCHECKED_ENTITY|PREFER_LAST_FRAME_LINK|SINGLE_KEYFRAME_RECOMMENDED|HOLLOW_ADJECTIVES|CAMERA_ACTION_CONFLICT|ACTION_DENSITY_HIGH|use_next_clip_end_frame)\b/g;

function sanitizeFlowUserMessage(raw: string): string {
  return raw
    .replace(RAW_FLOW_CODES_REGEX, "")
    .replace(/\s+/g, " ")
    .replace(/\s+([.,;:!?])/g, "$1")
    .trim();
}

function getAttachmentRoleLabel(kind: string): string {
  switch (kind) {
    case "keyframe":
    case "start_frame":
      return "Image de départ";
    case "end_frame":
      return "Image de fin";
    case "entree_en_cours":
      return "Entrée en cours de plan";
    case "variante":
      return "Variante de personnage";
    case "reference_supplementaire":
    case "reference":
      return "Planche de référence";
    case "inspiration":
      return "Inspiration visuelle";
    default:
      return "Référence visuelle";
  }
}

async function convertBlobToPng(blob: Blob): Promise<Blob> {
  if (blob.type === "image/png" || typeof createImageBitmap !== "function") {
    return blob;
  }
  try {
    const bitmap = await createImageBitmap(blob);
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return blob;
    }
    ctx.drawImage(bitmap, 0, 0);
    return await new Promise<Blob>((resolve) => {
      canvas.toBlob((out) => resolve(out ?? blob), "image/png");
    });
  } catch {
    return blob;
  }
}

async function copyAttachmentImageToClipboard(mediaUrl: string | null): Promise<void> {
  if (!mediaUrl || typeof navigator === "undefined") {
    return;
  }
  try {
    if (
      navigator.clipboard?.write &&
      typeof ClipboardItem !== "undefined" &&
      typeof fetch === "function"
    ) {
      const res = await fetch(mediaUrl);
      const rawBlob = await res.blob();
      const pngBlob = await convertBlobToPng(rawBlob);
      await navigator.clipboard.write([
        new ClipboardItem({ [pngBlob.type || "image/png"]: pngBlob }),
      ]);
      return;
    }
  } catch {
    // Fallback to writeText below
  }
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(mediaUrl).catch(() => {});
  }
}

export function FlowCardPanel({
  projectId,
  episodeId,
  plan,
  flowCard,
  episodeReferences,
  episodeVariants = [],
  episodeInspirations,
  copiedPrompt,
  busy,
  readOnly = false,
  onCopyPrompt,
  onUpdateExtras,
  onToggleEndFrame,
}: FlowCardPanelProps) {
  const serverExtraRefs =
    flowCard?.extra_reference_ids ??
    flowCard?.flow_extra_reference_ids ??
    plan.flow_extra_reference_ids ??
    [];
  const serverExtraInsps =
    flowCard?.extra_inspiration_ids ??
    flowCard?.flow_extra_inspiration_ids ??
    plan.flow_extra_inspiration_ids ??
    [];

  const [localExtraRefs, setLocalExtraRefs] = useState<string[]>(serverExtraRefs);
  const [localExtraInsps, setLocalExtraInsps] = useState<string[]>(serverExtraInsps);
  const [copiedAttachmentKey, setCopiedAttachmentKey] = useState<string | null>(null);
  const [promptEditorOpen, setPromptEditorOpen] = useState(false);
  const [localPromptOverride, setLocalPromptOverride] = useState<string | null>(null);

  useEffect(() => {
    setLocalExtraRefs(serverExtraRefs);
  }, [plan.plan_id, serverExtraRefs.join("|")]);

  useEffect(() => {
    setLocalExtraInsps(serverExtraInsps);
  }, [plan.plan_id, serverExtraInsps.join("|")]);

  useEffect(() => {
    setLocalPromptOverride(null);
    setPromptEditorOpen(false);
  }, [plan.plan_id]);

  const baseRefs = episodeReferences.filter((r) => !r.ref_id.includes("__"));
  const attachments = flowCard?.flow_attachments ?? [];
  const entrees = flowCard?.entrees_en_cours_de_plan ?? plan.entrees_en_cours_de_plan ?? [];
  const serverPromptText = flowCard?.flow_prompt_en || flowCard?.prompt_en || "";
  const effectivePromptText = localPromptOverride ?? serverPromptText;
  const lintWarnings = flowCard?.lint_warnings ?? [];
  const recommendedMode = flowCard?.flow_mode ?? "frames_to_video";
  const isIngredientsMode = recommendedMode === "ingredients_to_video";
  const hasDedicatedEndFrame =
    flowCard?.end_frame_source === "clip_end_keyframe" ||
    Boolean(flowCard?.has_end_keyframe) ||
    Boolean(plan.has_end_keyframe);
  const endFrameAvailable = Boolean(flowCard?.end_frame_available);
  const endFrameChecked = Boolean(flowCard?.use_next_clip_end_frame);
  const endFrameReason = flowCard?.end_frame_guard_reason_fr
    ? sanitizeFlowUserMessage(flowCard.end_frame_guard_reason_fr)
    : null;

  const handleExtrasChange = async (nextRefs: string[], nextInsps: string[]) => {
    setLocalExtraRefs(nextRefs);
    setLocalExtraInsps(nextInsps);
    await onUpdateExtras(nextRefs, nextInsps);
  };

  const handleCopyAttachment = async (att: FlowAttachmentItem, resolvedUrl: string | null) => {
    const key = `${att.index}-${att.kind}-${att.id}`;
    await copyAttachmentImageToClipboard(resolvedUrl);
    setCopiedAttachmentKey(key);
    setTimeout(() => {
      setCopiedAttachmentKey((prev) => (prev === key ? null : prev));
    }, 2000);
  };

  return (
    <div className="flex flex-col gap-2.5 rounded-md border border-[#2C2C34] bg-[#121212] p-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-[#F59E0B]">Carte Google Flow</span>
        {flowCard && (
          <span className="rounded bg-[#24242A] px-2 py-0.5 text-[11px] font-semibold text-[#F2F2F2]">
            Durée : {flowCard.target_duration_sec} s · {flowCard.aspect_ratio}
          </span>
        )}
      </div>

      {flowCard?.needs_previous_last_frame && (
        <p className="rounded border border-[#34D399]/50 bg-[#13221D] px-2.5 py-1.5 text-[11px] font-semibold text-[#34D399]">
          Raccord conseillé : reprendre la dernière image du clip précédent.
        </p>
      )}

      {(flowCard?.needs_multi_ref_flow || entrees.length > 0) && (
        <div className="rounded border border-[#38BDF8]/50 bg-[#101C24] p-2 text-[11px]">
          <p className="flex items-center gap-1.5 font-bold text-[#38BDF8]">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Entrées en cours de plan ({entrees.length})</span>
          </p>
          {entrees.length > 0 && (
            <ul className="mt-1.5 flex flex-col gap-1">
              {entrees.map((ent, idx) => {
                const imgUrl = ent.media_url
                  ? resolveCompanionMediaUrl(ent.media_url, projectId, episodeId)
                  : null;
                const cleanLbl = formatReadableRefLabel(
                  ent.ref_id || ent.entite_id || ent.label || "Entrée",
                  ent.label,
                );
                return (
                  <li
                    key={`${ent.ref_id ?? ent.entite_id ?? idx}`}
                    className="flex items-center gap-2 text-[#F2F2F2]"
                  >
                    {imgUrl && (
                      <img src={imgUrl} alt={cleanLbl} className="h-7 w-7 rounded object-cover" />
                    )}
                    <span className="font-semibold">{cleanLbl}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {flowCard?.visage_locuteur_degage === false && (
        <p className="rounded border border-[#F59E0B]/50 bg-[#241E12] px-2.5 py-1.5 text-[11px] text-[#F59E0B]">
          Visage du locuteur partiellement obstrué sur ce plan.
        </p>
      )}

      {flowCard ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#2C2C34] bg-[#1B1B20] px-2.5 py-1.5 text-[11px]">
            <span className="font-semibold text-[#F2F2F2]">
              Mode conseillé :{" "}
              <span className={isIngredientsMode ? "text-[#38BDF8]" : "text-[#34D399]"}>
                {isIngredientsMode ? "Ingredients to Video" : "Frames to Video"}
              </span>
            </span>
            <span className="text-[#A3A3AD]">
              {isIngredientsMode
                ? "Plusieurs références actives sur ce plan"
                : "Image clé de départ recommandée"}
            </span>
          </div>

          {hasDedicatedEndFrame && (
            <p className="rounded border border-[#34D399]/50 bg-[#13221D] px-2.5 py-1.5 text-[11px] font-semibold text-[#34D399]">
              Image de fin dédiée active : elle est utilisée en priorité dans Frames to Video.
            </p>
          )}

          {!readOnly && onToggleEndFrame && (
            <div className="flex flex-col gap-1 rounded border border-[#2C2C34] bg-[#1B1B20] px-2.5 py-2 text-[11px]">
              <label className="flex cursor-pointer items-center gap-2 font-semibold text-[#F2F2F2]">
                <input
                  type="checkbox"
                  checked={!hasDedicatedEndFrame && endFrameChecked}
                  disabled={busy || !endFrameAvailable || hasDedicatedEndFrame}
                  onChange={(e) => void onToggleEndFrame(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-[#7A7A7A] bg-[#121212] accent-[#F59E0B] disabled:cursor-not-allowed disabled:opacity-50"
                />
                <span>Utiliser l&apos;image du plan suivant en image de fin</span>
              </label>
              {hasDedicatedEndFrame && (
                <p className="pl-5 text-[11px] text-[#A3A3AD]">
                  Désactivé tant qu&apos;une image de fin dédiée est définie sur ce clip. Supprimez l&apos;image de fin pour réactiver le raccord vers le plan suivant.
                </p>
              )}
              {!hasDedicatedEndFrame && !endFrameAvailable && endFrameReason && (
                <p className="pl-5 text-[11px] text-[#A3A3AD]">{endFrameReason}</p>
              )}
              {!hasDedicatedEndFrame && endFrameAvailable && endFrameChecked && (
                <p className="pl-5 text-[11px] text-[#34D399]">
                  Raccord activé vers le plan suivant ({flowCard.end_frame_clip_code || "plan suivant"}).
                </p>
              )}
            </div>
          )}

          {lintWarnings.length > 0 && (
            <div
              role="status"
              className="flex flex-col gap-1 rounded border border-[#F59E0B]/50 bg-[#241E12] px-2.5 py-2 text-[11px] text-[#FDE68A]"
            >
              <p className="flex items-center gap-1.5 font-bold text-[#F59E0B]">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Points d&apos;attention avant génération (non bloquant)</span>
              </p>
              <ul className="flex flex-col gap-1 pl-5 list-disc">
                {lintWarnings.map((warn, idx) => (
                  <li key={`${idx}-${warn.code}`}>{sanitizeFlowUserMessage(warn.message_fr)}</li>
                ))}
              </ul>
            </div>
          )}

          <p className="rounded border border-[#2C2C34] bg-[#0B0B0D] p-2 text-[11px] leading-relaxed text-[#F2F2F2]">
            {effectivePromptText}
          </p>
          <p className="break-all text-[11px] text-[#A3A3AD]">
            Nom de fichier conseillé :{" "}
            <span className="font-semibold text-[#F2F2F2]">
              {formatFlowSuggestedFilename(
                flowCard.suggested_filename,
                flowCard.clip_code || plan.clip_code,
              )}
            </span>
          </p>

          {attachments.length > 0 && (
            <div className="rounded border border-[#2C2C34] bg-[#1B1B20] p-2 text-[11px]">
              <p className="font-bold text-[#F2F2F2]">Pièces jointes Flow (ordre exact) :</p>
              <ol className="mt-1.5 flex flex-col gap-1.5 text-[#A3A3AD]">
                {attachments.map((att) => {
                  const key = `${att.index}-${att.kind}-${att.id}`;
                  const attUrl = att.media_url
                    ? resolveCompanionMediaUrl(att.media_url, projectId, episodeId)
                    : null;
                  const cleanAttLabel = formatReadableRefLabel(att.id || att.label, att.label);
                  const roleLabel = getAttachmentRoleLabel(att.kind);
                  const isCopied = copiedAttachmentKey === key;
                  return (
                    <li
                      key={key}
                      className="flex items-center justify-between gap-2 rounded border border-[#2C2C34] bg-[#121212] px-2 py-1.5"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        {attUrl && (
                          <img
                            src={attUrl}
                            alt={`Image ${att.index} — ${cleanAttLabel}`}
                            className="h-8 w-8 shrink-0 rounded border border-[#2C2C34] object-cover"
                          />
                        )}
                        <div className="min-w-0">
                          <span className="font-bold text-[#38BDF8]">Image {att.index}</span>{" "}
                          <span className="rounded bg-[#24242A] px-1.5 py-0.5 text-[10px] font-semibold text-[#F2F2F2]">
                            {roleLabel}
                          </span>{" "}
                          <span className="text-[#F2F2F2]">— {cleanAttLabel}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!attUrl}
                        onClick={() => void handleCopyAttachment(att, attUrl)}
                        className="inline-flex h-7 shrink-0 items-center gap-1 rounded border border-[#7A7A7A] bg-[#1B1B20] px-2 text-[11px] font-semibold text-[#F2F2F2] hover:bg-[#24242A] disabled:opacity-40"
                      >
                        {isCopied ? (
                          <CheckCircle2 className="h-3 w-3 text-[#34D399]" aria-hidden="true" />
                        ) : (
                          <ImageIcon className="h-3 w-3" aria-hidden="true" />
                        )}
                        <span>{isCopied ? "Copiée !" : "Copier l'image"}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}

          {!readOnly && (
            <FlowExtraAttachmentsPicker
              baseRefs={baseRefs}
              episodeVariants={episodeVariants}
              episodeInspirations={episodeInspirations}
              extraRefs={localExtraRefs}
              extraInsps={localExtraInsps}
              busy={busy}
              onUpdateExtras={handleExtrasChange}
            />
          )}

          {!readOnly && (
            <div className="rounded border border-[#2C2C34] bg-[#1B1B20]">
              <button
                type="button"
                aria-expanded={promptEditorOpen}
                onClick={() => setPromptEditorOpen((prev) => !prev)}
                className="flex min-h-[34px] w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left text-[11px] font-semibold text-[#F2F2F2] hover:bg-[#24242A]"
              >
                <span>Aperçu et ajustement du texte Flow</span>
                {promptEditorOpen ? (
                  <ChevronDown className="h-3.5 w-3.5 text-[#A3A3AD]" aria-hidden="true" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5 text-[#A3A3AD]" aria-hidden="true" />
                )}
              </button>
              {promptEditorOpen && (
                <div className="flex flex-col gap-2 border-t border-[#2C2C34] p-2.5">
                  <label htmlFor={`flow-prompt-edit-${plan.plan_id}`} className="sr-only">
                    Ajuster localement le texte Flow avant copie
                  </label>
                  <textarea
                    id={`flow-prompt-edit-${plan.plan_id}`}
                    rows={4}
                    value={effectivePromptText}
                    onChange={(e) => setLocalPromptOverride(e.target.value)}
                    className="w-full rounded border border-[#7A7A7A] bg-[#0B0B0D] p-2 text-[11px] leading-relaxed text-[#F2F2F2] focus:border-[#F59E0B] focus:outline-none"
                  />
                  {localPromptOverride !== null && (
                    <button
                      type="button"
                      onClick={() => setLocalPromptOverride(null)}
                      className="inline-flex h-7 w-fit items-center gap-1 rounded border border-[#7A7A7A] bg-[#121212] px-2 text-[11px] font-semibold text-[#F2F2F2] hover:bg-[#24242A]"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      <span>Réinitialiser le texte</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onCopyPrompt(effectivePromptText)}
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#F59E0B] px-3 text-xs font-bold text-[#121212] hover:opacity-90"
            >
              <ClipboardCopy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copiedPrompt ? "Copié" : "Copier la consigne Flow"}</span>
            </button>
          </div>
          <p className="text-[11px] leading-snug text-[#A3A3AD]">
            Dans Google Flow (Omni Flash 1.2) : réglez la résolution sur 360p pour tester le
            mouvement, puis cliquez « Mettre à l&apos;échelle en 1080p » sur la prise validée avant
            de la télécharger.
          </p>
        </>
      ) : (
        <p className="text-xs text-[#949494]">Préparation de la carte Google Flow…</p>
      )}
    </div>
  );
}
