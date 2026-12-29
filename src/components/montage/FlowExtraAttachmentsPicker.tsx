import type {
  EpisodeReference,
  EpisodeReferenceVariant,
  InspirationImageItem,
} from "../../contracts/companionSchemas";
import { formatReadableRefLabel } from "../histoire/refFormatters";

interface FlowExtraAttachmentsPickerProps {
  baseRefs: EpisodeReference[];
  episodeVariants?: EpisodeReferenceVariant[];
  episodeInspirations: InspirationImageItem[];
  extraRefs: string[];
  extraInsps: string[];
  busy: boolean;
  onUpdateExtras: (extraRefs: string[], extraInsps: string[]) => Promise<void>;
}

function toggleListItem(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

export function FlowExtraAttachmentsPicker({
  baseRefs,
  episodeVariants = [],
  episodeInspirations,
  extraRefs,
  extraInsps,
  busy,
  onUpdateExtras,
}: FlowExtraAttachmentsPickerProps) {
  if (
    baseRefs.length === 0 &&
    episodeVariants.length === 0 &&
    episodeInspirations.length === 0
  ) {
    return null;
  }

  return (
    <div className="flex flex-col gap-1.5 rounded border border-[#2C2C34] bg-[#1B1B20] p-2 text-[11px]">
      <span className="font-bold text-[#F2F2F2]">
        Images supplémentaires pour Flow (optionnel)
      </span>
      {baseRefs.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {baseRefs.map((ref) => {
            const isChecked = extraRefs.includes(ref.ref_id);
            return (
              <label
                key={ref.ref_id}
                className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#2C2C34] bg-[#121212] px-2 py-0.5 text-[#F2F2F2]"
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  disabled={busy}
                  onChange={() =>
                    void onUpdateExtras(toggleListItem(extraRefs, ref.ref_id), extraInsps)
                  }
                  className="h-3.5 w-3.5 accent-[#38BDF8]"
                />
                <span>{formatReadableRefLabel(ref.ref_id, ref.nom_lisible)}</span>
              </label>
            );
          })}
        </div>
      )}
      {episodeVariants.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {episodeVariants.map((variant) => {
            const isChecked = extraRefs.includes(variant.ref_id);
            return (
              <label
                key={variant.ref_id}
                className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#38BDF8]/40 bg-[#121212] px-2 py-0.5 text-[#F2F2F2]"
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  disabled={busy}
                  onChange={() =>
                    void onUpdateExtras(toggleListItem(extraRefs, variant.ref_id), extraInsps)
                  }
                  className="h-3.5 w-3.5 accent-[#38BDF8]"
                />
                <span>{variant.label || formatReadableRefLabel(variant.ref_id)}</span>
              </label>
            );
          })}
        </div>
      )}
      {episodeInspirations.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {episodeInspirations.map((insp) => {
            const isChecked = extraInsps.includes(insp.id);
            const note = insp.note_fr?.trim();
            const fullTitle = note ? `${insp.filename} — ${note}` : insp.filename;
            return (
              <label
                key={insp.id}
                title={fullTitle}
                className="inline-flex max-w-full cursor-pointer items-center gap-1 rounded border border-[#2C2C34] bg-[#121212] px-2 py-0.5 text-[#F2F2F2]"
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  disabled={busy}
                  onChange={() =>
                    void onUpdateExtras(extraRefs, toggleListItem(extraInsps, insp.id))
                  }
                  className="h-3.5 w-3.5 accent-[#A78BFA]"
                />
                <span className="max-w-[160px] truncate font-medium">{insp.filename}</span>
                {note && (
                  <span className="max-w-[140px] truncate text-[10px] text-[#A3A3AD]">
                    ({note})
                  </span>
                )}
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}
