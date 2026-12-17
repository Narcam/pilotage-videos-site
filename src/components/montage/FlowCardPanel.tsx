import { CheckCircle2, ClipboardCopy, Image as ImageIcon, Layers } from "lucide-react";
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
  onCopyPrompt: () => void;
  onUpdateExtras: (extraRefs: string[], extraInsps: string[]) => Promise<void>;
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
  onCopyPrompt,
  onUpdateExtras,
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

  useEffect(() => {
    setLocalExtraRefs(serverExtraRefs);
  }, [plan.plan_id, serverExtraRefs.join("|")]);

  useEffect(() => {
    setLocalExtraInsps(serverExtraInsps);
  }, [plan.plan_id, serverExtraInsps.join("|")]);

  const baseRefs = episodeReferences.filter((r) => !r.ref_id.includes("__"));
  const attachments = flowCard?.flow_attachments ?? [];
  const entrees = flowCard?.entrees_en_cours_de_plan ?? plan.entrees_en_cours_de_plan ?? [];
  const promptText = flowCard?.flow_prompt_en || flowCard?.prompt_en || "";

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
          <p className="rounded border border-[#2C2C34] bg-[#0B0B0D] p-2 text-[11px] leading-relaxed text-[#F2F2F2]">
            {promptText}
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

          <FlowExtraAttachmentsPicker
            baseRefs={baseRefs}
            episodeVariants={episodeVariants}
            episodeInspirations={episodeInspirations}
            extraRefs={localExtraRefs}
            extraInsps={localExtraInsps}
            busy={busy}
            onUpdateExtras={handleExtrasChange}
          />

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onCopyPrompt}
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
