import { AlertTriangle, Check, Loader2, X } from "lucide-react";
import type { ProposeMontagePlanAiResponse } from "../../contracts/companionSchemas";
import {
  compactMontagePlanWarnings,
  sanitizeMontagePlanText,
} from "../../lib/montagePlanLabels";

interface MontageAiDiffPreviewProps {
  proposal: ProposeMontagePlanAiResponse;
  applying: boolean;
  onApply: () => void;
  onIgnore: () => void;
}

export function MontageAiDiffPreview({
  proposal,
  applying,
  onApply,
  onIgnore,
}: MontageAiDiffPreviewProps) {
  return (
    <section
      aria-label="Aperçu des réglages proposés"
      className="flex flex-col gap-2.5 rounded-lg border border-[#38BDF8]/50 bg-[#121212] p-3 text-xs"
    >
      <p className="font-semibold text-[#F2F2F2]">
        {sanitizeMontagePlanText(proposal.summary_fr)}
      </p>

      {proposal.changes.length === 0 ? (
        <p className="text-[#A3A3AD]">Aucun ajustement supplémentaire détecté pour cette consigne.</p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {proposal.changes.map((ch, idx) => (
            <li
              key={`${ch.target_id}-${ch.field}-${idx}`}
              className="rounded border border-[#2C2C34] bg-[#1B1B20] px-2.5 py-1.5 text-[11px]"
            >
              <span className="font-bold text-[#F59E0B]">
                {sanitizeMontagePlanText(ch.target_label)}
              </span>
              <span className="text-[#A3A3AD]">
                {" · "}
                {sanitizeMontagePlanText(ch.field_label_fr)}
                {" : "}
              </span>
              <span className="text-[#A3A3AD]">{sanitizeMontagePlanText(ch.before_label_fr)}</span>
              <span className="mx-1 text-[#38BDF8]" aria-hidden="true">
                →
              </span>
              <span className="font-semibold text-[#34D399]">
                {sanitizeMontagePlanText(ch.after_label_fr)}
              </span>
            </li>
          ))}
        </ul>
      )}

      {proposal.warnings.length > 0 && (
        <div className="flex flex-col gap-1 rounded border border-[#F59E0B]/50 bg-[#241E12] p-2 text-[11px] text-[#F59E0B]">
          {compactMontagePlanWarnings(proposal.warnings).map((w) => (
            <p key={w} className="flex items-start gap-1.5">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{sanitizeMontagePlanText(w)}</span>
            </p>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button
          type="button"
          disabled={applying || proposal.changes.length === 0}
          onClick={onApply}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-[#34D399] px-3 py-1.5 text-xs font-bold text-[#121212] hover:opacity-90 disabled:opacity-45 md:h-8 md:min-h-0"
        >
          {applying ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{applying ? "Application..." : "Appliquer ces réglages"}</span>
        </button>

        <button
          type="button"
          disabled={applying}
          onClick={onIgnore}
          className="inline-flex min-h-[44px] items-center gap-1 rounded-md border border-[#7A7A7A] bg-[#1B1B20] px-3 py-1.5 text-xs font-semibold text-[#F2F2F2] hover:bg-[#24242A] disabled:opacity-45 md:h-8 md:min-h-0"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Ignorer</span>
        </button>
      </div>
    </section>
  );
}
