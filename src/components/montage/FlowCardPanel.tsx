import { ClipboardCopy, Image as ImageIcon, Layers } from "lucide-react";
import type {
  EpisodePlan,
  EpisodeReference,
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
  episodeInspirations: InspirationImageItem[];
  copiedPrompt: boolean;
  copiedKeyframe: boolean;
  busy: boolean;
  onCopyPrompt: () => void;
  onCopyKeyframe: () => void;
  onUpdateExtras: (extraRefs: string[], extraInsps: string[]) => Promise<void>;
}

export function FlowCardPanel({
  projectId,
  episodeId,
  plan,
  flowCard,
  episodeReferences,
  episodeInspirations,
  copiedPrompt,
  copiedKeyframe,
  busy,
  onCopyPrompt,
  onCopyKeyframe,
  onUpdateExtras,
}: FlowCardPanelProps) {
  const extraRefs = plan.flow_extra_reference_ids ?? [];
  const extraInsps = plan.flow_extra_inspiration_ids ?? [];
  const baseRefs = episodeReferences.filter((r) => !r.ref_id.includes("__"));
  const attachments = flowCard?.flow_attachments ?? [];
  const entrees = flowCard?.entrees_en_cours_de_plan ?? plan.entrees_en_cours_de_plan ?? [];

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
            {flowCard.prompt_en}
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
              <ol className="mt-1 flex flex-col gap-1 text-[#A3A3AD]">
                {attachments.map((att) => (
                  <li key={`${att.index}-${att.kind}-${att.id}`} className="flex items-center gap-1.5">
                    <span className="font-bold text-[#38BDF8]">Image {att.index}</span>
                    <span>— {formatReadableRefLabel(att.id || att.label, att.label)}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          <FlowExtraAttachmentsPicker
            baseRefs={baseRefs}
            episodeInspirations={episodeInspirations}
            extraRefs={extraRefs}
            extraInsps={extraInsps}
            busy={busy}
            onUpdateExtras={onUpdateExtras}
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
            <button
              type="button"
              disabled={!flowCard.keyframe_exists}
              onClick={onCopyKeyframe}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-3 text-xs font-semibold text-[#F2F2F2] hover:bg-[#24242A] disabled:opacity-40"
            >
              <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copiedKeyframe ? "Image copiée" : "Copier l'image clé"}</span>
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
